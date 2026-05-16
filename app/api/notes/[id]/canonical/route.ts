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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await authenticate(request))) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Token 无效", status: 401 } },
      { status: 401 },
    );
  }
  const db = await getDB();
  const { id } = await params;
  const body = await request.json();
  const { success } = await db
    .prepare(
      "UPDATE notes SET title = ?1, canonical_markdown = ?2, updatedAt = ?3 WHERE id = ?4 AND deleted = 0",
    )
    .bind(body.title, body.canonical_markdown, body.updatedAt, id)
    .run();

  if (!success) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Note does not exist", status: 404 } },
      { status: 404 },
    );
  }
  return new NextResponse(null, { status: 204 });
}
