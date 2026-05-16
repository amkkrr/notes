import { DurableObject } from 'cloudflare:workers';
import * as Y from 'yjs';

interface Env {
  DB: DurableObjectNamespace;
  AUTH_TOKEN: string;
}

export class NoteRoom extends DurableObject {
  private ydoc: Y.Doc;
  private connections: Set<WebSocket> = new Set();
  private flushTimeout: ReturnType<typeof setTimeout> | null = null;
  private env: Env;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.env = env;
    this.ydoc = new Y.Doc();
  }

  async fetch(request: Request): Promise<Response> {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    server.accept();
    this.connections.add(server);

    // Send current state to new client
    const encoder = new TextEncoder();
    const syncMsg = Y.encodeStateAsUpdate(this.ydoc);
    server.send(encoder.encode(syncMsg));

    server.addEventListener('message', (event) => {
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

    server.addEventListener('close', () => {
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

  private async flushToD1(): Promise<void> {
    // D1 flush is handled by client-side canonical write per spec §4.4
    // Server-side flush is a fallback — implementation depends on D1 binding
  }
}
