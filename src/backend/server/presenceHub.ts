import type * as http from 'node:http';

export interface PresenceEntry {
  clientId: string;
  actor: string;
  notePath?: string;
  projectId: string;
  lastSeen: string;
  expiresAt: string;
}

export interface CooperativeLock {
  resource: string;
  owner: string;
  token: string;
  acquiredAt: string;
  expiresAt: string;
}

export class PresenceHub {
  private readonly clients = new Map<string, PresenceEntry>();
  private readonly locks = new Map<string, CooperativeLock>();
  private readonly sseClients = new Map<http.ServerResponse, string>();
  private heartbeat?: NodeJS.Timeout;
  private readonly ttlMs: number;

  constructor(ttlMs = 30_000) {
    this.ttlMs = ttlMs;
  }

  private now(): number {
    return Date.now();
  }

  private expiry(): string {
    return new Date(this.now() + this.ttlMs).toISOString();
  }

  touch(clientId: string, actor: string, projectId: string, notePath?: string): PresenceEntry {
    const entry: PresenceEntry = {
      clientId,
      actor,
      notePath,
      projectId,
      lastSeen: new Date().toISOString(),
      expiresAt: this.expiry(),
    };
    this.clients.set(clientId, entry);
    this.prune();
    return entry;
  }

  remove(clientId: string): boolean {
    return this.clients.delete(clientId);
  }

  list(projectId?: string): PresenceEntry[] {
    this.prune();
    const all = [...this.clients.values()];
    return projectId ? all.filter((e) => e.projectId === projectId) : all;
  }

  prune(): void {
    const now = this.now();
    for (const [id, entry] of this.clients) {
      if (Date.parse(entry.expiresAt) <= now) this.clients.delete(id);
    }
    for (const [resource, lock] of this.locks) {
      if (Date.parse(lock.expiresAt) <= now) this.locks.delete(resource);
    }
  }

  acquireLock(resource: string, owner: string): CooperativeLock | null {
    this.prune();
    const existing = this.locks.get(resource);
    const now = this.now();
    if (existing && Date.parse(existing.expiresAt) > now && existing.owner !== owner) {
      return null;
    }
    const lock: CooperativeLock = {
      resource,
      owner,
      token: `${owner}-${now}-${Math.random().toString(36).slice(2, 8)}`,
      acquiredAt: new Date(now).toISOString(),
      expiresAt: new Date(now + this.ttlMs).toISOString(),
    };
    this.locks.set(resource, lock);
    return lock;
  }

  renewLock(resource: string, token: string): boolean {
    const lock = this.locks.get(resource);
    if (!lock || lock.token !== token) return false;
    lock.expiresAt = new Date(this.now() + this.ttlMs).toISOString();
    return true;
  }

  releaseLock(resource: string, token: string): boolean {
    const lock = this.locks.get(resource);
    if (!lock || lock.token !== token) return false;
    this.locks.delete(resource);
    return true;
  }

  getLock(resource: string): CooperativeLock | undefined {
    this.prune();
    return this.locks.get(resource);
  }

  addClient(res: http.ServerResponse, projectId: string): () => void {
    this.sseClients.set(res, projectId);
    if (!this.heartbeat) {
      this.heartbeat = setInterval(() => {
        for (const client of this.sseClients.keys()) {
          try { client.write(': keepalive\n\n'); } catch { this.sseClients.delete(client); }
        }
        if (this.sseClients.size === 0) this.stopHeartbeat();
      }, 15000);
      this.heartbeat.unref?.();
    }
    this.broadcast(projectId);
    return () => {
      this.sseClients.delete(res);
      if (this.sseClients.size === 0) this.stopHeartbeat();
    };
  }

  broadcast(projectId?: string): void {
    const payload = `data: ${JSON.stringify({ type: 'presence', entries: this.list(projectId) })}\n\n`;
    for (const [client, pid] of this.sseClients) {
      if (projectId && pid !== projectId) continue;
      try { client.write(payload); } catch { this.sseClients.delete(client); }
    }
  }

  private stopHeartbeat(): void {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = undefined;
  }
}
