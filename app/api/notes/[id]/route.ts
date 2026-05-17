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

export async function GET(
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
  const note = await db
    .prepare("SELECT id, title, canonical_markdown, updatedAt, createdAt FROM notes WHERE id = ?1 AND deleted = 0")
    .bind(id)
    .first();
  if (!note) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "笔记不存在", status: 404 } },
      { status: 404 },
    );
  }
  return NextResponse.json(note);
}

export async function PATCH(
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
  await db
    .prepare("UPDATE notes SET deleted = ?1, updatedAt = ?2 WHERE id = ?3")
    .bind(body.deleted, new Date().toISOString(), id)
    .run();
  return new NextResponse(null, { status: 204 });
}

export async function DELETE(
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
  await db.prepare("DELETE FROM notes WHERE id = ?1").bind(id).run();
  return new NextResponse(null, { status: 204 });
}
