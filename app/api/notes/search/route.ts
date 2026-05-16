import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

async function getDB() {
  const { env } = await getCloudflareContext();
  return env.DB as import("@cloudflare/workers-types").D1Database;
}

function authenticate(request: NextRequest): boolean {
  return !!request.headers.get("Authorization")?.startsWith("Bearer ");
}

export async function GET(request: NextRequest) {
  if (!authenticate(request)) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Token 无效", status: 401 } },
      { status: 401 },
    );
  }
  const db = await getDB();
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";

  const { results } = await db
    .prepare(
      "SELECT id, title, substr(canonical_markdown, 1, 100) as excerpt, updatedAt, createdAt, deleted FROM notes WHERE deleted = 0 AND (title LIKE ?1 OR canonical_markdown LIKE ?1) ORDER BY updatedAt DESC LIMIT 50",
    )
    .bind(`%${q}%`)
    .all();

  return NextResponse.json({ notes: results });
}
