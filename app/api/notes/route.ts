import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

async function getDB() {
  const { env } = await getCloudflareContext();
  return env.DB as import("@cloudflare/workers-types").D1Database;
}

async function authenticate(request: NextRequest): Promise<boolean> {
  const token = request.headers.get("Authorization")?.slice("Bearer ".length);
  if (!token) return false;
  const { env } = await getCloudflareContext();
  return token === env.AUTH_TOKEN;
}

export async function GET(request: NextRequest) {
  if (!(await authenticate(request))) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Token 无效，请检查后重试", status: 401 } },
      { status: 401 },
    );
  }

  const db = await getDB();
  const { searchParams } = new URL(request.url);
  const since = searchParams.get("since");
  const deleted = searchParams.get("deleted") || "0";

  let query =
    "SELECT id, title, substr(canonical_markdown, 1, 100) as excerpt, updatedAt, createdAt, deleted FROM notes WHERE deleted = ?1";
  const bindings: unknown[] = [parseInt(deleted)];
  if (since) {
    query += " AND updatedAt > ?2";
    bindings.push(since);
  }
  query += " ORDER BY updatedAt DESC LIMIT 100";

  const { results } = await db.prepare(query).bind(...bindings).all();
  return NextResponse.json({ notes: results });
}

export async function POST(request: NextRequest) {
  if (!(await authenticate(request))) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Token 无效", status: 401 } },
      { status: 401 },
    );
  }

  const db = await getDB();
  const body = await request.json();
  await db
    .prepare(
      "INSERT INTO notes (id, title, canonical_markdown, updatedAt, createdAt, deleted) VALUES (?1, ?2, ?3, ?4, ?5, 0)",
    )
    .bind(body.id, body.title, body.canonical_markdown, body.updatedAt, body.createdAt)
    .run();

  return NextResponse.json(body, { status: 201 });
}
