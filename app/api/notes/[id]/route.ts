import { NextRequest, NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";

async function getDB() {
  const { env } = await getCloudflareContext();
  return env.DB as import("@cloudflare/workers-types").D1Database;
}

function authenticate(request: NextRequest): boolean {
  return !!request.headers.get("Authorization")?.startsWith("Bearer ");
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!authenticate(request)) {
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
  if (!authenticate(request)) {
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
