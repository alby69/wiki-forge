import type { CommandContext, MessageBus } from '../bus/messageBus';
import { createLogger, type StructuredLogger } from './logger';
import { turnGuard } from '../privacy/turnGuard';

interface CommandEvent {
  readonly command: string;
  readonly correlationId?: string;
  readonly error?: unknown;
}

function auditFields(event: CommandEvent, status: 'handled' | 'failed', context: Partial<CommandContext>): Record<string, unknown> {
  const actor = context.principal?.actor;
  const projectId = context.projectId;
  const untrusted = projectId && actor ? turnGuard.isUntrusted(projectId, actor) : undefined;
  const confirmedEffects = projectId && actor ? turnGuard.hasConfirmedEffects(projectId, actor) : undefined;
  return {
    command: event.command,
    status,
    correlationId: event.correlationId ?? null,
    ...(actor ? { actor } : {}),
    ...(untrusted !== undefined ? { untrusted } : {}),
    ...(confirmedEffects !== undefined ? { confirmedEffects } : {}),
    ...(status === 'failed' ? { error: String(event.error ?? '') } : {}),
  };
}

export function installCommandAudit(
  bus: MessageBus,
  logger: StructuredLogger = createLogger('command-audit'),
): () => void {
  const unsubscribeHandled = bus.on<CommandEvent>('command:handled', (event, context) => {
    logger.info('command.audit', auditFields(event, 'handled', context));
  });
  const unsubscribeFailed = bus.on<CommandEvent>('command:failed', (event, context) => {
    logger.error('command.audit', auditFields(event, 'failed', context));
  });
  return () => {
    unsubscribeHandled();
    unsubscribeFailed();
  };
}
