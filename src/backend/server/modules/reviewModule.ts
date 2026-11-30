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
  }

  private async reviewFile(projectId: string): Promise<string> {
    const projectRoot = await this.resolveRoot(projectId);
    return path.resolve(projectRoot, '.llm-wiki', 'reviews.json');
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
    const projectRoot = await this.resolveRoot(projectId);
    const notificationFile = path.resolve(projectRoot, '.wiki-forge', 'review-notifications.jsonl');
    await fs.mkdir(path.dirname(notificationFile), { recursive: true });
    await fs.appendFile(notificationFile, `${JSON.stringify({
      timestamp: new Date().toISOString(),
      type,
      projectId,
      reviewId: review.id,
      assignedTo: review.assignedTo,
      title: review.title,
    })}\n`, 'utf-8');
    this.bus?.publish(type, { projectId, review });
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
