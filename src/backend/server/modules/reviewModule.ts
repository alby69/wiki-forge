/**
 * Legacy review queue module.
 *
 * Owns `.llm-wiki/reviews.json` for the active project. The HTTP adapter only
 * forwards the JSON body and the project id; this module never imports `http`
 * or `AgentServer`, so it can also be invoked by the scheduler or a test.
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { error, json, type ApiResult } from '../api/http';
import { atomicWriteFile } from '../safeFs';
import { humanActorFromId } from '../auth/actor';
import type { DomainModule, MessageBus } from '../bus/messageBus';

export interface ReviewItem {
  id: string;
  title?: string;
  sourceFile?: string;
  recommendedAction?: string;
  reason?: string;
  status?: string;
  createdAt?: string;
  assignedTo?: string;
  [key: string]: unknown;
}

export interface AddReviewPayload {
  title?: string;
  sourceFile?: string;
  recommendedAction?: string;
  reason?: string;
}

export interface ReviewActionPayload {
  id?: string;
  action?: string;
  assignee?: string;
}

export interface ReviewNotification {
  id: string;
  timestamp: string;
  type: string;
  projectId: string;
  reviewId: string;
  title?: string;
  assignedTo?: string;
  read: boolean;
}

export type ResolveProjectRoot = (projectId: string) => Promise<string>;

export class ReviewModule implements DomainModule {
  readonly name = 'reviews';
  private bus?: MessageBus;

  /** Injected by the gateway: project resolution stays in ProjectService. */
  constructor(private readonly resolveRoot: ResolveProjectRoot) {}

  register(bus: MessageBus): void {
    this.bus = bus;
    bus.register('reviews.list', (_payload, context) => this.list(context.projectId));
    bus.register<AddReviewPayload>('reviews.add', (payload, context) => this.add(payload, context.projectId));
    bus.register<ReviewActionPayload>('reviews.action', (payload, context) => this.action(payload, context.projectId));
    bus.register<{ limit?: number | string }>('reviews.notifications', (payload, context) =>
      this.listNotifications(context.projectId, Number(payload?.limit)));
    bus.register<{ ids?: string[] }>('reviews.notifications.ack', (payload, context) =>
      this.ackNotifications(context.projectId, payload?.ids ?? []));
  }

  private async reviewFile(projectId: string): Promise<string> {
    const projectRoot = await this.resolveRoot(projectId);
    return path.resolve(projectRoot, '.llm-wiki', 'reviews.json');
  }

  private async notificationFile(projectId: string): Promise<string> {
    const projectRoot = await this.resolveRoot(projectId);
    return path.resolve(projectRoot, '.wiki-forge', 'review-notifications.jsonl');
  }

  private async notificationAckFile(projectId: string): Promise<string> {
    const projectRoot = await this.resolveRoot(projectId);
    return path.resolve(projectRoot, '.wiki-forge', 'review-notifications.acks.json');
  }

  private async readReviews(file: string): Promise<ReviewItem[]> {
    try {
      const raw = await fs.readFile(file, 'utf-8');
      return JSON.parse(raw) as ReviewItem[];
    } catch {
      // Missing or malformed file: the previous handler treated it as empty.
      return [];
    }
  }

  private async writeReviews(file: string, reviews: ReviewItem[]): Promise<void> {
    await atomicWriteFile(file, JSON.stringify(reviews, null, 2), 'utf-8');
  }

  async list(projectId: string): Promise<ApiResult> {
    try {
      const reviews = await this.readReviews(await this.reviewFile(projectId));
      return json({ success: true, reviews });
    } catch (err) {
      return error(String(err), 500);
    }
  }

  async add(payload: AddReviewPayload, projectId: string): Promise<ApiResult> {
    try {
      const file = await this.reviewFile(projectId);
      const reviews = await this.readReviews(file);
      const newItem: ReviewItem = {
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: payload.title,
        sourceFile: payload.sourceFile,
        recommendedAction: payload.recommendedAction || 'Create Page',
        reason: payload.reason || 'Flagged for human review',
        status: 'pending',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      reviews.push(newItem);
      await this.writeReviews(file, reviews);
      return json({ success: true, review: newItem });
    } catch (err) {
      return error(String(err), 500);
    }
  }

  private async notify(projectId: string, type: string, review: ReviewItem): Promise<void> {
    const notificationFile = await this.notificationFile(projectId);
    await fs.mkdir(path.dirname(notificationFile), { recursive: true });
    const entry = {
      id: `ntf-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      timestamp: new Date().toISOString(),
      type,
      projectId,
      reviewId: review.id,
      assignedTo: review.assignedTo,
      title: review.title,
    };
    await fs.appendFile(notificationFile, `${JSON.stringify(entry)}\n`, 'utf-8');
    this.bus?.publish(type, { projectId, review });
  }

  private notificationId(entry: Record<string, unknown>): string {
    if (typeof entry.id === 'string' && entry.id) return entry.id;
    // Notifications written before Phase 98b have no explicit id: derive a
    // stable key so read state survives process restarts.
    return `legacy-${String(entry.timestamp ?? '')}-${String(entry.reviewId ?? '')}-${String(entry.type ?? '')}`;
  }

  private async readNotifications(file: string): Promise<Array<Record<string, unknown>>> {
    try {
      const raw = await fs.readFile(file, 'utf-8');
      return raw
        .split(/\r?\n/)
        .filter((line) => line.trim().length > 0)
        .flatMap((line) => {
          try {
            const parsed = JSON.parse(line) as unknown;
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
              ? [parsed as Record<string, unknown>]
              : [];
          } catch {
            return [];
          }
        });
    } catch {
      return [];
    }
  }

  private async readAcks(file: string): Promise<Set<string>> {
    try {
      const parsed = JSON.parse(await fs.readFile(file, 'utf-8')) as { ids?: unknown };
      return new Set(
        Array.isArray(parsed.ids)
          ? parsed.ids.filter((id): id is string => typeof id === 'string')
          : [],
      );
    } catch {
      return new Set();
    }
  }

  async listNotifications(projectId: string, limit = 50): Promise<ApiResult> {
    try {
      const entries = await this.readNotifications(await this.notificationFile(projectId));
      const acks = await this.readAcks(await this.notificationAckFile(projectId));
      const all: ReviewNotification[] = entries.map((entry) => {
        const id = this.notificationId(entry);
        return {
          id,
          timestamp: String(entry.timestamp ?? ''),
          type: String(entry.type ?? ''),
          projectId: String(entry.projectId ?? projectId),
          reviewId: String(entry.reviewId ?? ''),
          title: typeof entry.title === 'string' ? entry.title : undefined,
          assignedTo: typeof entry.assignedTo === 'string' ? entry.assignedTo : undefined,
          read: acks.has(id),
        };
      });
      const unread = all.filter((entry) => !entry.read).length;
      const safeLimit = Math.max(1, Math.min(Number.isFinite(limit) ? Number(limit) : 50, 500));
      return json({ success: true, notifications: all.slice(-safeLimit).reverse(), unread });
    } catch (err) {
      return error(String(err), 500);
    }
  }

  async ackNotifications(projectId: string, ids: string[]): Promise<ApiResult> {
    try {
      const known = new Set(
        (await this.readNotifications(await this.notificationFile(projectId)))
          .map((entry) => this.notificationId(entry)),
      );
      const ackFile = await this.notificationAckFile(projectId);
      const acks = await this.readAcks(ackFile);
      let acknowledged = 0;
      for (const id of ids) {
        if (typeof id === 'string' && known.has(id) && !acks.has(id)) {
          acks.add(id);
          acknowledged += 1;
        }
      }
      await fs.mkdir(path.dirname(ackFile), { recursive: true });
      await atomicWriteFile(
        ackFile,
        JSON.stringify({ ids: [...acks], updatedAt: new Date().toISOString() }, null, 2),
        'utf-8',
      );
      return json({ success: true, acknowledged });
    } catch (err) {
      return error(String(err), 500);
    }
  }

  async action(payload: ReviewActionPayload, projectId: string): Promise<ApiResult> {
    try {
      const file = await this.reviewFile(projectId);
      const reviews = await this.readReviews(file);
      if (payload.action === 'assign') {
        const index = reviews.findIndex((review) => review.id === payload.id);
        if (index < 0) return error(`Review '${payload.id}' not found`, 404);
        const assignedTo = humanActorFromId(payload.assignee, 'local');
        const updated: ReviewItem = {
          ...reviews[index],
          assignedTo,
          status: reviews[index].status || 'pending',
        };
        reviews[index] = updated;
        await this.writeReviews(file, reviews);
        await this.notify(projectId, 'review.assigned', updated);
        return json({ success: true, review: updated });
      }
      const target = reviews.find((review) => review.id === payload.id);
      const remaining = reviews.filter((review) => review.id !== payload.id);
      await this.writeReviews(file, remaining);
      if (target) await this.notify(projectId, `review.${payload.action || 'action'}`, target);
      return json({ success: true });
    } catch (err) {
      return error(String(err), 500);
    }
  }
}

export function createReviewModule(resolveRoot: ResolveProjectRoot): ReviewModule {
  return new ReviewModule(resolveRoot);
}
