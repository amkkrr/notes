import { DurableObject } from "cloudflare:workers";
import { D1Database } from "@cloudflare/workers-types";
import * as Y from "yjs";

interface Env {
  DB: D1Database;
  AUTH_TOKEN: string;
}

export class NoteRoom extends DurableObject {
  private ydoc: Y.Doc;
  private connections: Set<WebSocket> = new Set();
  private flushTimeout: ReturnType<typeof setTimeout> | null = null;
  private noteId: string;
  private env: Env;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.env = env;
    this.ydoc = new Y.Doc();
    this.noteId = ctx.id.toString();
  }

  async fetch(request: Request): Promise<Response> {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.accept();
    this.connections.add(server);

    // Send current state to new client
    const syncMsg = Y.encodeStateAsUpdate(this.ydoc);
    server.send(syncMsg);

    server.addEventListener("message", (event) => {
      if (event.data instanceof ArrayBuffer) {
        const update = new Uint8Array(event.data);
        Y.applyUpdate(this.ydoc, update);
        // Broadcast to other clients
        for (const conn of this.connections) {
          if (conn !== server && conn.readyState === WebSocket.OPEN) {
            conn.send(event.data);
          }
        }
        this.scheduleFlush();
      }
    });

    server.addEventListener("close", () => {
      this.connections.delete(server);
      if (this.connections.size === 0) {
        this.flushToD1();
      }
    });

    return new Response(null, { status: 101, webSocket: client });
  }

  private scheduleFlush(): void {
    if (this.flushTimeout) clearTimeout(this.flushTimeout);
    this.flushTimeout = setTimeout(() => this.flushToD1(), 2000);
  }

  private deriveTitle(text: string): string {
    const firstLine = text.split("\n")[0]?.trim() || "";
    return firstLine.replace(/^#\s+/, "").slice(0, 100) || "无标题笔记";
  }

  private async flushToD1(): Promise<void> {
    try {
      const text = this.ydoc.getText("content").toString();
      const title = this.deriveTitle(text);
      const now = new Date().toISOString();

      await this.env.DB.prepare(
        `UPDATE notes SET title = ?, canonical_markdown = ?, updatedAt = ? WHERE id = ?`
      ).bind(title, text, now, this.noteId).run();
    } catch (err) {
      console.error("flushToD1 failed:", err);
    }
  }
}
