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

function keyFor(projectId: string, actor: string): string {
  return `${projectId}::${actor}`;
}

class TurnGuard {
  private readonly turns = new Map<string, TurnState>();

  begin(projectId: string, actor: string): void {
    this.turns.set(keyFor(projectId, actor), { untrusted: false, reasons: [], confirmedEffects: false });
  }

  observeContent(projectId: string, actor: string, content: string): void {
    const report = detectHiddenInstructions(content);
    if (!report.risky) return;
    const key = keyFor(projectId, actor);
    const state = this.turns.get(key) ?? { untrusted: false, reasons: [], confirmedEffects: false };
    state.untrusted = true;
    state.reasons = [...new Set([...state.reasons, ...report.reasons])];
    this.turns.set(key, state);
  }

  confirmEffects(projectId: string, actor: string): void {
    const key = keyFor(projectId, actor);
    const state = this.turns.get(key);
    if (!state) return;
    state.confirmedEffects = true;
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
    if (!state?.untrusted || state.confirmedEffects) return;
    throw new Error(
      `Effetti richiesti dopo contenuto non attendibile (${state.reasons.join('; ')}): ` +
      `conferma esplicitamente l'esecuzione di /${command} in questo turno.`,
    );
  }
}

export const turnGuard = new TurnGuard();
