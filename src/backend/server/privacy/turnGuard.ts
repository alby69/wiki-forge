import { detectHiddenInstructions } from '@shared/domain/contentSecurity';

export const EFFECT_CHAT_COMMANDS = new Set([
  'compile',
  'audit',
  'reindex',
  'note',
  'promote-note',
  'audio-overview',
  'thesis-chapter',
  'deep-research',
  'apply',
  'applica',
]);

interface TurnState {
  untrusted: boolean;
  reasons: string[];
  confirmedEffects: boolean;
}

/** A single, append-only record of a turn-security decision, for the audit trail. */
export interface TurnAuditEntry {
  timestamp: string;
  event: 'turn-begun' | 'untrusted-observed' | 'effect-confirmed' | 'effect-allowed' | 'effect-denied';
  projectId: string;
  actor: string;
  command?: string;
  reasons?: string[];
}

function keyFor(projectId: string, actor: string): string {
  return `${projectId}::${actor}`;
}

class TurnGuard {
  private readonly turns = new Map<string, TurnState>();
  private readonly auditLog: TurnAuditEntry[] = [];

  /** Snapshot of the in-memory turn-decision audit log. */
  getTurnAuditLog(): TurnAuditEntry[] {
    return this.auditLog.map((entry) => ({ ...entry, ...(entry.reasons ? { reasons: [...entry.reasons] } : {}) }));
  }

  /** Clear the audit log (tests / new session). */
  clearTurnAuditLog(): void {
    this.auditLog.length = 0;
  }

  private record(entry: Omit<TurnAuditEntry, 'timestamp'>): void {
    this.auditLog.push({ ...entry, timestamp: new Date().toISOString() });
  }

  begin(projectId: string, actor: string): void {
    this.turns.set(keyFor(projectId, actor), { untrusted: false, reasons: [], confirmedEffects: false });
    this.record({ event: 'turn-begun', projectId, actor });
  }

  observeContent(projectId: string, actor: string, content: string): void {
    const report = detectHiddenInstructions(content);
    if (!report.risky) return;
    const key = keyFor(projectId, actor);
    const state = this.turns.get(key) ?? { untrusted: false, reasons: [], confirmedEffects: false };
    const wasUntrusted = state.untrusted;
    state.untrusted = true;
    state.reasons = [...new Set([...state.reasons, ...report.reasons])];
    this.turns.set(key, state);
    if (!wasUntrusted) {
      this.record({ event: 'untrusted-observed', projectId, actor, reasons: [...report.reasons] });
    }
  }

  confirmEffects(projectId: string, actor: string): void {
    const key = keyFor(projectId, actor);
    const state = this.turns.get(key);
    if (!state) return;
    state.confirmedEffects = true;
    this.record({ event: 'effect-confirmed', projectId, actor });
  }

  isUntrusted(projectId: string, actor: string): boolean {
    return this.turns.get(keyFor(projectId, actor))?.untrusted === true;
  }

  hasConfirmedEffects(projectId: string, actor: string): boolean {
    return this.turns.get(keyFor(projectId, actor))?.confirmedEffects === true;
  }

  assertEffectAllowed(command: string, projectId: string, actor: string): void {
    if (!EFFECT_CHAT_COMMANDS.has(command.toLowerCase())) return;
    const state = this.turns.get(keyFor(projectId, actor));
    if (!state?.untrusted || state.confirmedEffects) {
      this.record({ event: 'effect-allowed', projectId, actor, command });
      return;
    }
    this.record({ event: 'effect-denied', projectId, actor, command, reasons: [...state.reasons] });
    throw new Error(
      `Effetti richiesti dopo contenuto non attendibile (${state.reasons.join('; ')}): ` +
      `conferma esplicitamente l'esecuzione di /${command} in questo turno.`,
    );
  }
}

export const turnGuard = new TurnGuard();
