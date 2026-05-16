import { D1Database } from '@cloudflare/workers-types';

interface Env {
  DB: D1Database;
  NOTE_ROOM: DurableObjectNamespace;
  AUTH_TOKEN: string;
}

function authenticate(request: Request, env: Env): Response | null {
  const auth = request.headers.get('Authorization');
  if (!auth || auth !== `Bearer ${env.AUTH_TOKEN}`) {
    return new Response(JSON.stringify({
      error: { code: 'UNAUTHORIZED', message: 'Token 无效，请检查后重试', status: 401 },
    }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        },
      });
    }

    // WebSocket sync endpoint
    if (pathname.startsWith('/api/sync/')) {
      const noteId = pathname.replace('/api/sync/', '');
      const token = url.searchParams.get('token');
      if (token !== env.AUTH_TOKEN) {
        return new Response('Unauthorized', { status: 401 });
      }
      const doId = env.NOTE_ROOM.idFromString(noteId);
      const stub = env.NOTE_ROOM.get(doId);
      return stub.fetch(request);
    }

    // Auth check for REST API
    const authError = authenticate(request, env);
    if (authError) return authError;

    // Route: /api/notes/search?q=
    if (pathname === '/api/notes/search' && request.method === 'GET') {
      const q = url.searchParams.get('q') || '';
      const { results } = await env.DB.prepare(
        `SELECT id, title, substr(canonical_markdown, 1, 100) as excerpt, updatedAt, createdAt, deleted
         FROM notes WHERE deleted = 0 AND (title LIKE ?1 OR canonical_markdown LIKE ?1)
         ORDER BY updatedAt DESC LIMIT 50`,
      ).bind(`%${q}%`).all();
      return Response.json({ notes: results });
    }

    // Route: /api/notes
    if (pathname === '/api/notes') {
      if (request.method === 'GET') {
        const since = url.searchParams.get('since');
        const deleted = url.searchParams.get('deleted') || '0';
        let query = `SELECT id, title, substr(canonical_markdown, 1, 100) as excerpt, updatedAt, createdAt, deleted
                     FROM notes WHERE deleted = ?1`;
        const bindings: (string | number)[] = [parseInt(deleted)];
        if (since) {
          query += ` AND updatedAt > ?2`;
          bindings.push(since);
        }
        query += ` ORDER BY updatedAt DESC LIMIT 100`;
        const { results } = await env.DB.prepare(query).bind(...bindings).all();
        return Response.json({ notes: results });
      }

      if (request.method === 'POST') {
        const body = await request.json() as {
          id: string; title: string; canonical_markdown: string; createdAt: string; updatedAt: string;
        };
        await env.DB.prepare(
          `INSERT INTO notes (id, title, canonical_markdown, updatedAt, createdAt, deleted)
           VALUES (?1, ?2, ?3, ?4, ?5, 0)`,
        ).bind(body.id, body.title, body.canonical_markdown, body.updatedAt, body.createdAt).run();
        return Response.json(body, { status: 201 });
      }
    }

    // Route: /api/notes/:id/canonical
    const canonicalMatch = pathname.match(/^\/api\/notes\/([^/]+)\/canonical$/);
    if (canonicalMatch && request.method === 'PUT') {
      const id = canonicalMatch[1];
      const body = await request.json() as { title: string; canonical_markdown: string; updatedAt: string };
      const { success } = await env.DB.prepare(
        `UPDATE notes SET title = ?1, canonical_markdown = ?2, updatedAt = ?3 WHERE id = ?4 AND deleted = 0`,
      ).bind(body.title, body.canonical_markdown, body.updatedAt, id).run();
      if (!success) {
        return Response.json({
          error: { code: 'NOT_FOUND', message: 'Note does not exist', status: 404 },
        }, { status: 404 });
      }
      return new Response(null, { status: 204 });
    }

    // Route: /api/notes/:id (PATCH)
    const noteMatch = pathname.match(/^\/api\/notes\/([^/]+)$/);
    if (noteMatch && request.method === 'PATCH') {
      const id = noteMatch[1];
      const body = await request.json() as { deleted: 0 | 1 };
      await env.DB.prepare(
        `UPDATE notes SET deleted = ?1, updatedAt = ?2 WHERE id = ?3`,
      ).bind(body.deleted, new Date().toISOString(), id).run();
      return new Response(null, { status: 204 });
    }

    // Route: /api/notes/:id (DELETE — permanent)
    if (noteMatch && request.method === 'DELETE') {
      const id = noteMatch[1];
      await env.DB.prepare(`DELETE FROM notes WHERE id = ?1`).bind(id).run();
      return new Response(null, { status: 204 });
    }

    return Response.json({
      error: { code: 'NOT_FOUND', message: 'Route not found', status: 404 },
    }, { status: 404 });
  },
};
