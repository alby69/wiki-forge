import type {
  CollaborationActivityDto,
  CollaborationPresenceDto,
  ReviewNotificationDto,
} from '@shared/api/types';
import { ApiStorage } from '@frontend/storage/ApiStorage';
import { appStore } from '@frontend/store/appStore';
import { notifications } from '@frontend/services/notificationService';
import { escapeHtml } from '@frontend/core/utils/html';
import { t } from '@frontend/core/i18n/strings';

type CollabTab = 'presence' | 'notifications' | 'activity' | 'queue';

interface ReviewQueueItem {
  id: string;
  title?: string;
  sourceFile?: string;
  recommendedAction?: string;
  status?: string;
  assignedTo?: string;
}

const CLIENT_ID_KEY = 'wiki-forge:collab-client-id';

function clientId(): string {
  try {
    const existing = sessionStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const created = `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem(CLIENT_ID_KEY, created);
    return created;
  } catch {
    return `tab-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/**
 * Phase 98b — collaboration surface for the UI.
 *
 * Presence, persisted review notifications and the `command:handled` activity
 * feed are read through typed `ApiStorage` methods. The panel never calls
 * `fetch` directly and keeps polling lightweight (only while open).
 */
export class CollaborationPanel {
  private overlay: HTMLElement;
  private storage: ApiStorage;
  private notePathProvider: () => string | undefined;
  private activeTab: CollabTab = 'presence';
  private presence: CollaborationPresenceDto[] = [];
  private notificationItems: ReviewNotificationDto[] = [];
  private unread = 0;
  private activity: CollaborationActivityDto[] = [];
  private queue: ReviewQueueItem[] = [];
  private loading = false;
  private heartbeat?: number;

  constructor(storage: ApiStorage, notePathProvider: () => string | undefined = () => undefined) {
    this.storage = storage;
    this.notePathProvider = notePathProvider;
    this.overlay = document.createElement('div');
    this.overlay.id = 'collab-panel-root';
    this.overlay.className = 'wf-modal-overlay';
    this.overlay.style.display = 'none';
    this.overlay.addEventListener('mousedown', event => {
      if (event.target === this.overlay) this.close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && this.isOpen()) this.close();
    });
    document.body.appendChild(this.overlay);
  }

  public isOpen(): boolean {
    return this.overlay.style.display !== 'none';
  }

  public open(tab: CollabTab = 'presence'): void {
    this.activeTab = tab;
    this.overlay.style.display = 'flex';
    this.renderShell();
    void this.refresh();
    this.startHeartbeat();
  }

  public close(): void {
    this.overlay.style.display = 'none';
    this.stopHeartbeat();
  }

  private startHeartbeat(): void {
    this.stopHeartbeat();
    const beat = (): void => {
      void this.storage
        .touchPresence(clientId(), this.notePathProvider())
        .catch(() => undefined);
    };
    beat();
    this.heartbeat = window.setInterval(beat, 20_000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeat !== undefined) {
      window.clearInterval(this.heartbeat);
      this.heartbeat = undefined;
    }
  }

  private selfActor(): string {
    return appStore.getState().auth.identity?.actor ?? '';
  }

  private async refresh(): Promise<void> {
    this.loading = true;
    this.renderContent();
    try {
      const [presence, notif, activity, queue] = await Promise.all([
        this.storage.listPresence().catch(() => []),
        this.storage.listReviewNotifications(50),
        this.storage.listActivity(50).catch(() => []),
        this.storage
          .getAllReviews()
          .catch(() => [] as ReviewQueueItem[]),
      ]);
      this.presence = presence;
      this.notificationItems = notif.notifications;
      this.unread = notif.unread;
      this.activity = activity;
      this.queue = queue;
    } finally {
      this.loading = false;
      this.renderContent();
    }
  }

  private renderShell(): void {
    const state = appStore.getState();
    const self = state.auth.identity?.actor ?? '';
    this.overlay.innerHTML = `
      <div style="background: #0f172a; border: 1px solid #334155; border-radius: 12px; width: 900px; max-width: 94vw; height: 80vh; display: flex; flex-direction: column; overflow: hidden; color: #f8fafc; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.8);">
        <div style="padding: 14px 20px; border-bottom: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; gap: 12px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 20px;" aria-hidden="true">👥</span>
            <div>
              <h2 style="margin: 0; font-size: 16px; color: #38bdf8;">${escapeHtml(t('collaboration'))}</h2>
              <div style="font-size: 11px; color: #94a3b8;">${escapeHtml(self || 'anonymous')} · ${escapeHtml(state.activeProjectId)}</div>
            </div>
          </div>
          <button id="collab-close-btn" aria-label="${escapeHtml(t('close'))}" style="background: none; border: none; color: #94a3b8; font-size: 20px; cursor: pointer;">✕</button>
        </div>
        <div role="tablist" aria-label="${escapeHtml(t('collaboration'))}" style="display: flex; gap: 4px; padding: 8px 14px; border-bottom: 1px solid #1e293b; background: #020617;">
          ${this.tabButton('presence', `👥 ${t('presence')} (${this.presence.length})`)}
          ${this.tabButton('notifications', `🔔 ${t('notifications')}${this.unread > 0 ? ` (${this.unread})` : ''}`)}
          ${this.tabButton('activity', `📈 ${t('activity')}`)}
          ${this.tabButton('queue', `📥 ${t('reviewQueue')} (${this.queue.length})`)}
        </div>
        <div id="collab-content" role="tabpanel" style="flex: 1; overflow-y: auto; padding: 18px 20px;"></div>
      </div>`;

    this.overlay.querySelector('#collab-close-btn')?.addEventListener('click', () => this.close());
    this.overlay.querySelectorAll<HTMLButtonElement>('[data-collab-tab]').forEach(button => {
      button.addEventListener('click', () => {
        const next = button.getAttribute('data-collab-tab') as CollabTab;
        if (next) {
          this.activeTab = next;
          this.renderShell();
          this.renderContent();
        }
      });
    });
    this.renderContent();
  }

  private tabButton(tab: CollabTab, label: string): string {
    const selected = this.activeTab === tab;
    return `<button id="collab-tab-${tab}" role="tab" aria-selected="${selected}" data-collab-tab="${tab}" style="background: ${selected ? '#1e293b' : 'transparent'}; color: ${selected ? '#38bdf8' : '#94a3b8'}; border: 1px solid ${selected ? '#334155' : 'transparent'}; border-radius: 6px; padding: 6px 10px; font-size: 12px; font-weight: 600; cursor: pointer;">${escapeHtml(label)}</button>`;
  }

  private renderContent(): void {
    const host = this.overlay.querySelector('#collab-content');
    if (!host) return;
    if (this.loading) {
      host.innerHTML = `<div style="color: #94a3b8; font-size: 13px;">${escapeHtml(t('loading'))}…</div>`;
      return;
    }
    if (this.activeTab === 'presence') host.innerHTML = this.renderPresence();
    else if (this.activeTab === 'notifications') host.innerHTML = this.renderNotifications();
    else if (this.activeTab === 'activity') host.innerHTML = this.renderActivity();
    else host.innerHTML = this.renderQueue();
    this.bindContentActions(host as HTMLElement);
  }

  private empty(label: string): string {
    return `<div style="color: #94a3b8; font-size: 13px; font-style: italic; padding: 18px 0;">${escapeHtml(label)}</div>`;
  }

  private renderPresence(): string {
    if (this.presence.length === 0) return this.empty(t('nobodyOnline'));
    const self = this.selfActor();
    return `<div style="display: flex; flex-direction: column; gap: 8px;">${this.presence
      .map(entry => `<div style="background: #111c31; border: 1px solid #1e293b; border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 10px;">
        <div>
          <div style="font-size: 13px; font-weight: 700; color: #e2e8f0;">${escapeHtml(entry.actor)}${entry.actor === self ? ' · tu' : ''}</div>
          <div style="font-size: 11px; color: #94a3b8;">${entry.notePath ? escapeHtml(entry.notePath) : '—'}</div>
        </div>
        <div style="font-size: 11px; color: #64748b; white-space: nowrap;">${escapeHtml(entry.lastSeen.slice(11, 19))}</div>
      </div>`)
      .join('')}</div>`;
  }

  private renderNotifications(): string {
    if (this.notificationItems.length === 0) return this.empty(t('noNotifications'));
    const rows = this.notificationItems
      .map(item => `<div style="background: ${item.read ? '#111c31' : '#172554'}; border: 1px solid ${item.read ? '#1e293b' : '#1d4ed8'}; border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 12px;">
        <div>
          <div style="font-size: 13px; font-weight: 700; color: #e2e8f0;">${escapeHtml(item.title || item.reviewId)}</div>
          <div style="font-size: 11px; color: #94a3b8;">${escapeHtml(item.type)}${item.assignedTo ? ` · ${escapeHtml(item.assignedTo)}` : ''}</div>
        </div>
        <div style="font-size: 11px; color: #64748b; white-space: nowrap;">${escapeHtml(item.timestamp.slice(0, 19).replace('T', ' '))}</div>
      </div>`)
      .join('');
    const ack = this.unread > 0
      ? `<button id="collab-ack-btn" class="wf-btn wf-btn--sm">${escapeHtml(t('markAllRead'))}</button>`
      : '';
    return `<div style="display: flex; flex-direction: column; gap: 10px;">
      <div style="display: flex; justify-content: flex-end;">${ack}</div>
      ${rows}
    </div>`;
  }

  private renderActivity(): string {
    if (this.activity.length === 0) return this.empty(t('noActivity'));
    return `<div style="display: flex; flex-direction: column; gap: 6px;">${this.activity
      .map(event => `<div style="display: flex; justify-content: space-between; gap: 10px; border-bottom: 1px solid #1e293b; padding: 7px 2px;">
        <div style="font-size: 12px; color: #cbd5e1;"><code style="color: #7dd3fc;">${escapeHtml(event.command)}</code>${event.actor ? ` · ${escapeHtml(event.actor)}` : ''}</div>
        <div style="font-size: 11px; color: #64748b; white-space: nowrap;">${escapeHtml(event.at.slice(11, 19))}</div>
      </div>`)
      .join('')}</div>`;
  }

  private renderQueue(): string {
    if (this.queue.length === 0) return this.empty(t('noReviewItems'));
    const self = this.selfActor();
    return `<div style="display: flex; flex-direction: column; gap: 8px;">${this.queue
      .map(item => `<div style="background: #111c31; border: 1px solid #1e293b; border-radius: 8px; padding: 10px 12px; display: flex; justify-content: space-between; gap: 12px; align-items: center;">
        <div>
          <div style="font-size: 13px; font-weight: 700; color: #e2e8f0;">${escapeHtml(item.title || item.id)}</div>
          <div style="font-size: 11px; color: #94a3b8;">${escapeHtml(item.recommendedAction || '')} · ${escapeHtml(item.assignedTo || t('unassigned'))}</div>
        </div>
        ${self && item.assignedTo !== self
          ? `<button class="wf-btn wf-btn--sm" data-assign-review="${escapeHtml(item.id)}">${escapeHtml(t('assignToMe'))}</button>`
          : ''}
      </div>`)
      .join('')}</div>`;
  }

  private bindContentActions(host: HTMLElement): void {
    host.querySelector('#collab-ack-btn')?.addEventListener('click', async () => {
      const ids = this.notificationItems.filter(item => !item.read).map(item => item.id);
      const acknowledged = await this.storage.ackReviewNotifications(ids);
      if (acknowledged > 0) notifications.success(t('notificationsMarkedRead'));
      await this.refresh();
    });
    host.querySelectorAll<HTMLButtonElement>('[data-assign-review]').forEach(button => {
      button.addEventListener('click', async () => {
        const id = button.getAttribute('data-assign-review');
        const self = this.selfActor();
        if (!id || !self) return;
        const ok = await this.storage.assignReview(id, self);
        if (ok) notifications.success(t('reviewAssigned'));
        else notifications.error(t('operationFailed', { error: 'assign' }));
        await this.refresh();
      });
    });
  }
}
