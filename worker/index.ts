import { D1Database } from "@cloudflare/workers-types";

interface Env {
  DB: D1Database;
  NOTE_ROOM: DurableObjectNamespace;
  AUTH_TOKEN: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Only handle WebSocket sync endpoint
    if (url.pathname.startsWith("/api/sync/")) {
      const noteId = url.pathname.replace("/api/sync/", "");
      const token = url.searchParams.get("token");

      if (token !== env.AUTH_TOKEN) {
        return new Response("Unauthorized", { status: 401 });
      }

      const doId = env.NOTE_ROOM.idFromString(noteId);
      const stub = env.NOTE_ROOM.get(doId);
      return stub.fetch(request);
    }

    // Health check
    if (url.pathname === "/api/health") {
      return new Response("OK", { status: 200 });
    }

    return new Response("Not Found", { status: 404 });
  },
};
