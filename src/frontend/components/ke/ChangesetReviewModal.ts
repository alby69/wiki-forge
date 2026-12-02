import { getActiveProjectId } from '../../storage/ApiStorage';
import { apiBus } from '@frontend/core/apiBus';
import { ApiClientError } from '@frontend/api/client';
import { notifications } from '@frontend/services/notificationService';
import { t } from '@frontend/core/i18n/strings';
import { canUseOperation } from '@frontend/core/auth';
import { conflictBlocks, resolveConflicts, type ConflictChoice } from '@shared/domain/conflictBlocks';

export interface ChangesetData {
  id: string;
  timestamp: string;
  author: string;
  status: 'pending' | 'applied' | 'rejected';
  description: string;
  edits: Array<{
    file: string;
    action: 'create' | 'modify' | 'delete';
    original_content?: string;
    proposed_content?: string;
  }>;
}

interface ChangesetConflict {
  file: string;
  conflicts: number;
  merged: string;
  currentSha256: string;
  proposedSha256: string;
  mergedSha256: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class ChangesetReviewModal {
  private overlay: HTMLElement;
  private projectIdProvider: () => string;
  private changesets: ChangesetData[] = [];
  private selectedChangeset: ChangesetData | null = null;
  private conflicts: ChangesetConflict[] = [];
  private onAppliedCb?: () => void;

  constructor(onApplied?: () => void, projectIdProvider: () => string = getActiveProjectId) {
    this.onAppliedCb = onApplied;
    this.projectIdProvider = projectIdProvider;
    this.overlay = document.createElement('div');
    this.overlay.id = 'changeset-review-modal-root';
    this.overlay.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
      background: rgba(0,0,0,0.85); display: none; align-items: center; justify-content: center;
      z-index: 2070; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    `;

    this.renderBase();
    document.body.appendChild(this.overlay);
  }

  private renderBase(): void {
    this.overlay.innerHTML = `
      <div style="background: #0f172a; border: 1px solid #334155; border-radius: 12px; width: 90vw; max-width: 1100px; height: 85vh; display: flex; flex-direction: column; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.8);">
        <!-- Header -->
        <div style="height: 52px; background: #020617; border-bottom: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; padding: 0 20px;">
          <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 20px;">📋</span>
            <span style="font-weight: 700; font-size: 16px; color: #f8fafc;">Changeset Review Queue</span>
            <span style="font-size: 11px; background: #1e1b4b; color: #c7d2fe; padding: 2px 8px; border-radius: 4px; font-weight: 600;">Plan-Review-Apply Safety</span>
          </div>
          <button id="cs-modal-close" style="background: none; border: none; color: #94a3b8; font-size: 20px; cursor: pointer;">✕</button>
        </div>

        <!-- Body -->
        <div style="flex: 1; display: flex; overflow: hidden;">
          <!-- Left list -->
          <div style="width: 320px; background: #020617; border-right: 1px solid #1e293b; display: flex; flex-direction: column; padding: 12px; gap: 8px; overflow-y: auto;">
            <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; letter-spacing: 0.5px;">Pending Changesets</div>
            <div id="cs-list-container" style="display: flex; flex-direction: column; gap: 8px;"></div>
          </div>

          <!-- Right Diff Details -->
          <div id="cs-details-container" style="flex: 1; padding: 20px; overflow-y: auto; background: #0f172a; display: flex; flex-direction: column; gap: 16px;">
            <div style="color: #64748b; font-style: italic;">Select a changeset from the left queue to inspect diffs and approve changes.</div>
          </div>
        </div>
      </div>
    `;

    const closeBtn = this.overlay.querySelector('#cs-modal-close');
    closeBtn?.addEventListener('click', () => this.close());
  }

  public async open(): Promise<void> {
    this.overlay.style.display = 'flex';
    await this.fetchChangesets();
    this.renderList();
    if (this.changesets.length > 0) {
      this.selectChangeset(this.changesets[0]);
    }
  }

  public close(): void {
    this.overlay.style.display = 'none';
  }

  /** The bus adds X-Project-Id when the selected project is passed explicitly. */
  private getProjectId(): string {
    return this.projectIdProvider().trim() || 'default';
  }

  private async fetchChangesets(): Promise<void> {
    try {
      const data = await apiBus.dispatch(
        'changesets.list',
        { query: { status: 'pending' } },
        this.getProjectId(),
      );
      this.changesets = (data.changesets || []) as unknown as ChangesetData[];
    } catch (_e) {
      // Ignore
    }
  }

  private renderList(): void {
    const listEl = this.overlay.querySelector('#cs-list-container');
    if (!listEl) return;

    if (this.changesets.length === 0) {
      listEl.innerHTML = `<div style="font-size: 12px; color: #64748b;">No pending changesets in queue.</div>`;
      return;
    }

    listEl.innerHTML = this.changesets
      .map(
        cs => `
      <div class="cs-item" data-id="${cs.id}" style="
        background: ${this.selectedChangeset?.id === cs.id ? '#1e293b' : '#020617'};
        border: 1px solid ${this.selectedChangeset?.id === cs.id ? '#6366f1' : '#1e293b'};
        padding: 10px 12px; border-radius: 6px; cursor: pointer; display: flex; flex-direction: column; gap: 4px;
      ">
        <div style="font-weight: 700; font-size: 13px; color: #f8fafc;">${cs.description || cs.id}</div>
        <div style="font-size: 11px; color: #94a3b8;">${cs.edits.length} edit(s) • ${cs.author}</div>
        <div style="font-size: 10px; color: #64748b;">${cs.timestamp}</div>
      </div>
    `
      )
      .join('');

    const items = listEl.querySelectorAll('.cs-item');
    items.forEach(item => {
      item.addEventListener('click', () => {
        const id = item.getAttribute('data-id');
        const found = this.changesets.find(c => c.id === id);
        if (found) {
          this.selectChangeset(found);
          this.renderList();
        }
      });
    });
  }

  private async selectChangeset(cs: ChangesetData): Promise<void> {
    this.selectedChangeset = cs;
    const detailsEl = this.overlay.querySelector('#cs-details-container');
    if (!detailsEl) return;

    const detail = await apiBus.dispatch(
      'changesets.get',
      { params: { id: cs.id } },
      this.getProjectId(),
    ).catch(() => null);
    this.conflicts = (detail?.conflicts || []) as unknown as ChangesetConflict[];

    const editsHtml = cs.edits
      .map(
        e => `
      <div style="background: #020617; border: 1px solid #1e293b; border-radius: 6px; padding: 12px; display: flex; flex-direction: column; gap: 8px;">
        <div style="font-weight: 700; font-size: 13px; color: #818cf8;">${e.action.toUpperCase()}: ${e.file}</div>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; font-family: monospace; font-size: 11px;">
          <div style="background: #1e1b4b; border: 1px solid #312e81; padding: 8px; border-radius: 4px; color: #fca5a5; max-height: 200px; overflow-y: auto; white-space: pre-wrap;">
            <strong>Original Content:</strong>\n${escapeHtml(e.original_content || '(empty)')}
          </div>
          <div style="background: #064e3b; border: 1px solid #065f46; padding: 8px; border-radius: 4px; color: #6ee7b7; max-height: 200px; overflow-y: auto; white-space: pre-wrap;">
            <strong>Proposed Content:</strong>\n${escapeHtml(e.proposed_content || '(empty)')}
          </div>
        </div>
      </div>
    `
      )
      .join('');

    const conflictsHtml = this.conflicts
      .map(conflict => {
        const blocks = conflictBlocks(conflict.merged);
        const blockControls = blocks.map(block => `
          <div style="display: flex; align-items: center; gap: 8px; font-size: 11px; color: #fde68a;" data-conflict-block="${block.id}">
            <span style="min-width: 64px;">Blocco #${block.id}</span>
            <select data-block-choice="${escapeHtml(conflict.file)}" data-block-id="${block.id}" style="background: #020617; color: #f8fafc; border: 1px solid #b45309; border-radius: 4px; padding: 4px 6px; font-size: 11px;">
              <option value="">Mantieni marker</option>
              <option value="ours">Usa la mia versione</option>
              <option value="theirs">Usa la loro versione</option>
              <option value="both">Unisci entrambe</option>
            </select>
            <span style="font-family: monospace; color: #fca5a5; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(block.ours).slice(0, 80) || '(vuoto)'}</span>
            <span style="color: #64748b;">/</span>
            <span style="font-family: monospace; color: #6ee7b7; max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${escapeHtml(block.theirs).slice(0, 80) || '(vuoto)'}</span>
          </div>
        `).join('');
        return `
      <div style="background: #451a03; border: 1px solid #f59e0b; border-radius: 6px; padding: 12px; display: flex; flex-direction: column; gap: 8px;">
        <div style="font-weight: 700; font-size: 13px; color: #fcd34d;">⚠ ${conflict.conflicts} conflitto/i in ${escapeHtml(conflict.file)}</div>
        <div style="font-size: 11px; color: #fde68a; font-family: monospace;">SHA256merge: ${conflict.mergedSha256}</div>
        ${blocks.length > 0 ? `
        <div style="display: flex; flex-direction: column; gap: 6px; background: #2a1503; border: 1px dashed #b45309; border-radius: 4px; padding: 8px;">
          <div style="font-size: 11px; font-weight: 700; color: #fbbf24;">Risoluzione a blocchi</div>
          ${blockControls}
          <div style="display: flex; justify-content: flex-end;">
            <button data-apply-blocks="${escapeHtml(conflict.file)}" style="background: #b45309; color: #fff; border: none; padding: 5px 10px; border-radius: 4px; font-size: 11px; font-weight: 600; cursor: pointer;">Applica scelte ai blocchi</button>
          </div>
        </div>` : ''}
        <textarea data-resolution="${escapeHtml(conflict.file)}" rows="10" aria-label="Risoluzione conflitto ${escapeHtml(conflict.file)}" style="width: 100%; box-sizing: border-box; background: #020617; color: #f8fafc; border: 1px solid #f59e0b; border-radius: 4px; font-family: monospace; font-size: 11px; padding: 8px;">${escapeHtml(conflict.merged)}</textarea>
        <div data-block-summary style="font-size: 11px; color: #fbbf24;"></div>
      </div>
    `;
      })
      .join('');

    detailsEl.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #1e293b; padding-bottom: 12px;">
        <div>
          <h3 style="margin: 0; font-size: 16px; color: #f8fafc;">${escapeHtml(cs.description)}</h3>
          <div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">ID: ${cs.id} • Proposed by ${escapeHtml(cs.author)} at ${cs.timestamp}</div>
        </div>
        <div style="display: flex; gap: 10px;">
          ${canUseOperation('changesets.apply') ? `<button id="cs-approve-btn" style="background: #059669; color: #ffffff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">
            ✓ Accept & Apply
          </button>` : ''}
          ${canUseOperation('changesets.reject') ? `<button id="cs-reject-btn" style="background: #dc2626; color: #ffffff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">
            ✕ Reject
          </button>` : ''}
          ${canUseOperation('git.roundtrip') ? `<button id="cs-git-btn" style="background: #4338ca; color: #ffffff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">
            ⎇ Apply + Git round-trip
          </button>` : ''}
        </div>
      </div>

      ${conflictsHtml ? `<div style="display: flex; flex-direction: column; gap: 12px;">${conflictsHtml}</div>` : ''}

      <div style="display: flex; flex-direction: column; gap: 12px;">
        ${editsHtml}
      </div>
    `;

    const approveBtn = detailsEl.querySelector('#cs-approve-btn');
    approveBtn?.addEventListener('click', () => this.applyChangeset(cs.id));

    const rejectBtn = detailsEl.querySelector('#cs-reject-btn');
    rejectBtn?.addEventListener('click', () => this.rejectChangeset(cs.id));

    const gitBtn = detailsEl.querySelector('#cs-git-btn');
    gitBtn?.addEventListener('click', () => this.applyChangeset(cs.id, true));

    detailsEl.querySelectorAll<HTMLButtonElement>('[data-apply-blocks]').forEach(button => {
      button.addEventListener('click', () => {
        const file = button.getAttribute('data-apply-blocks');
        if (!file) return;
        const textarea = detailsEl.querySelector<HTMLTextAreaElement>(`textarea[data-resolution="${CSS.escape(file)}"]`);
        if (!textarea) return;
        const choices: Record<number, ConflictChoice> = {};
        detailsEl.querySelectorAll<HTMLSelectElement>(`select[data-block-choice="${CSS.escape(file)}"]`).forEach((select) => {
          const id = Number(select.getAttribute('data-block-id'));
          const value = select.value;
          if (Number.isFinite(id) && (value === 'ours' || value === 'theirs' || value === 'both')) {
            choices[id] = value;
          }
        });
        const result = resolveConflicts(textarea.value, choices);
        textarea.value = result.text;
        const summary = textarea.parentElement?.querySelector('[data-block-summary]') as HTMLElement | null;
        if (summary) {
          summary.textContent = result.unresolved > 0
            ? `Restano ${result.unresolved} blocchi da risolvere.`
            : 'Tutti i blocchi selezionati sono stati applicati; verifica il risultato e applica.';
        }
      });
    });
  }

  private async applyChangeset(csId: string, gitRoundtrip = false): Promise<void> {
    try {
      const resolutions: Record<string, string> = {};
      this.overlay.querySelectorAll<HTMLTextAreaElement>('textarea[data-resolution]').forEach((area) => {
        const file = area.getAttribute('data-resolution');
        if (file) resolutions[file] = area.value;
      });
      await apiBus.dispatch(
        'changesets.apply',
        { params: { id: csId }, body: { ...(Object.keys(resolutions).length ? { resolutions } : {}) } },
        this.getProjectId(),
      );
      if (gitRoundtrip) {
        await apiBus.dispatch('git.roundtrip', { body: { id: csId } }, this.getProjectId());
      }
      notifications.translated('changesetApplied', 'success');
      if (this.onAppliedCb) this.onAppliedCb();
      await this.open();
    } catch (err) {
      // A non-2xx response was previously ignored; only transport errors notify.
      if (err instanceof ApiClientError) return;
      const detail = err instanceof Error ? err.message : String(err);
      notifications.translated('operationFailed', 'error', { error: detail });
    }
  }

  private async rejectChangeset(csId: string): Promise<void> {
    try {
      await apiBus.dispatch(
        'changesets.reject',
        { params: { id: csId }, body: { reason: 'rejected from review queue' } },
        this.getProjectId(),
      );
      notifications.translated('changesetRejected', 'success');
      await this.open();
    } catch (err) {
      if (err instanceof ApiClientError) return;
      const detail = err instanceof Error ? err.message : String(err);
      notifications.translated('operationFailed', 'error', { error: detail });
    }
  }
}
