export interface ActivityEvent {
  id: string;
  command: string;
  correlationId: string;
  actor?: string;
  projectId?: string;
  at: string;
}

export class ActivityFeed {
  private readonly events: ActivityEvent[] = [];
  private readonly maxEvents: number;

  constructor(maxEvents = 500) {
    this.maxEvents = maxEvents;
  }

  record(event: Omit<ActivityEvent, 'id' | 'at'> & { at?: string }): ActivityEvent {
    const entry: ActivityEvent = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      command: event.command,
      correlationId: event.correlationId,
      actor: event.actor,
      projectId: event.projectId,
      at: event.at ?? new Date().toISOString(),
    };
    this.events.push(entry);
    if (this.events.length > this.maxEvents) this.events.splice(0, this.events.length - this.maxEvents);
    return entry;
  }

  list(limit = 50, projectId?: string): ActivityEvent[] {
    const scoped = projectId
      ? this.events.filter((event) => event.projectId === undefined || event.projectId === projectId)
      : this.events;
    const n = Math.max(1, Math.min(limit, scoped.length));
    return scoped.slice(-n).reverse();
  }

  clear(): void {
    this.events.length = 0;
  }

  size(): number {
    return this.events.length;
  }
}
