import { WikiNote } from '@frontend/core/types/wiki';
import { escapeHtml } from '@frontend/core/utils/html';
import { computeNoteTrustTier, isNoteStale, renderTrustTierDot } from './TrustBadge';
import { notifications } from '@frontend/services/notificationService';
import { t } from '@frontend/core/i18n/strings';
import { bindResizer } from '@frontend/core/ui/resizer';
import { canUseOperation } from '@frontend/core/auth';
import { TREE_CHILD_PAGE_SIZE, paginateTreeItems } from '@frontend/core/utils/treePagination';

interface TreeNode {
  name: string;
  path: string;
  isFolder: boolean;
  note?: WikiNote;
  children: Map<string, TreeNode>;
}

interface TagNode {
  name: string;
  tag: string;
  count: number;
  children: Map<string, TagNode>;
}

const TAG_PALETTE = [
  '#63b3ed', '#68d391', '#f6ad55', '#fc8181', '#b794f4',
  '#76e4f7', '#f687b3', '#f6e05e', '#9ae6b4', '#cbd5e0',
];

export interface FileActionCallbacks {
  onCreateFolder?: (parentFolder: string, name: string) => Promise<void>;
  onCreateFile?: (parentFolder: string, fileName: string) => Promise<void>;
  /** Opens the graphical new-document dialog (name, path and template). */
  onNewDocument?: () => void;
  onRename?: (path: string, newName: string) => Promise<void>;
  onRenameDocument?: (path: string, newTitle: string) => Promise<void>;
  onMove?: (sourcePath: string, targetFolder: string) => Promise<void>;
  onDelete?: (path: string) => Promise<void>;
  onUpload?: (folderPath: string, files: FileList) => Promise<void>;
  getFolders?: () => Promise<string[]>;
  /** Opens the Review Studio for a note, optionally on a specific tab. */
  onContextMenu?: (noteId: string, filePath: string, event: MouseEvent) => void;
}

export class Sidebar {
  private container: HTMLElement;
  private notes: WikiNote[] = [];
  private activeId: string | null = null;
  private selectedItemPath: string | null = null;
  private query = '';
  private selectedOkfFilter: 'all' | 'human-reviewed' | 'machine-confirmed' | 'unverified' | 'stale' = 'all';
  private selectedTags = new Set<string>();
  private expanded = new Set<string>(['wiki']);
  /** Per-folder render window (Phase 102): folder path -> rendered children. */
  private folderLimits = new Map<string, number>();
  private tagCloudCollapsed = false;
  private tagCloudHeight: number;
  private onSelectNoteCb?: (noteId: string) => void;
  private onFilterTagsCb?: (tags: string[]) => void;
  private actionCb?: FileActionCallbacks;

  constructor(
    container: HTMLElement,
    onSelectNote?: (noteId: string) => void,
    onFilterTags?: (tags: string[]) => void,
    actionCb?: FileActionCallbacks
  ) {
    this.container = container;
    this.onSelectNoteCb = onSelectNote;
    this.onFilterTagsCb = onFilterTags;
    this.actionCb = actionCb;
    const storedHeight = parseInt(localStorage.getItem('wiki-forge:tagcloud-height') ?? '', 10);
    this.tagCloudHeight = Number.isFinite(storedHeight) && storedHeight > 0 ? storedHeight : 160;
    const storedCollapsed = localStorage.getItem('wiki-forge:tagcloud-collapsed');
    this.tagCloudCollapsed = storedCollapsed === 'true';
    void this.render();
  }

  public setNotes(notes: WikiNote[]): void {
    this.notes = notes;
    void this.render();
  }

  /** Tag cloud section: collapsible header + horizzontally scrollable chips.
   *  Height is resizable with the handle on top; state persists in localStorage. */
  private renderTagCloudSection(tagsHTML: string, clearHTML: string): string {
    const header = `
      <div style="font-size: 11px; font-weight: 700; color: #a0aec0; margin-bottom: 6px; text-transform: uppercase; display: flex; align-items: center; justify-content: space-between; gap: 6px; cursor: pointer;" id="tag-cloud-header" title="Clicca per collassare/espandere">
        <span id="tag-cloud-toggle">${this.tagCloudCollapsed ? '▸' : '▾'} Tag cloud ${clearHTML}</span>
        <span style="font-size: 10px; color: #718096; font-weight: 400; text-transform: none;" title="Trascina per ridimensionare" id="tag-cloud-height-hint">↕</span>
      </div>`;

    if (this.tagCloudCollapsed) {
      return `
        <div style="border-top: 1px solid #2d3748; flex-shrink: 0; padding: 4px 12px 8px 12px;">
          ${header}
        </div>`;
    }

    return `
      <div id="tag-cloud-section" style="border-top: 1px solid #2d3748; flex-shrink: 0; height: ${this.tagCloudHeight}px; display: flex; flex-direction: column;">
        <div class="tagcloud-resize-handle" title="Trascina per ridimensionare" style="height: 6px; cursor: ns-resize; flex-shrink: 0; background: transparent;"></div>
        <div style="flex: 1; overflow-y: auto; padding: 0 12px 8px 12px; min-height: 0;">
          ${header}
          <div style="line-height: 1.5;">${tagsHTML || '<span style="font-size: 11px; color: #718096;">No tags</span>'}</div>
        </div>
      </div>`;
  }

  public setActiveNote(noteId: string): void {
    this.activeId = noteId;
    void this.render();
  }

  /** Folder (or file) currently selected in the tree, used as the new-file path. */
  public getSelectedPath(): string | null {
    return this.selectedItemPath;
  }

  /** Notes visible under the current search query + selected-tag filter.
   *  A selected tag may be an exact tag (e.g. `topic/ai`) or a namespace
   *  prefix (e.g. `topic`); in the latter case any note whose tag starts with
   *  `topic/` matches. */
  private getVisibleNotes(): WikiNote[] {
    const q = this.query.trim().toLowerCase();
    return this.notes.filter(note => {
      if (this.selectedTags.size > 0) {
        const hasTag = note.tags.some(t =>
          Array.from(this.selectedTags).some(sel => t === sel || t.startsWith(`${sel}/`))
        );
        if (!hasTag) return false;
      }
      if (q) {
        const hay = `${note.title} ${note.path} ${note.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (this.selectedOkfFilter !== 'all') {
        const tier = computeNoteTrustTier(note);
        const stale = isNoteStale(note);
        if (this.selectedOkfFilter === 'stale') {
          if (!stale) return false;
        } else if (tier !== this.selectedOkfFilter) {
          return false;
        }
      }
      return true;
    });
  }

  /** Build a frequency + namespace tree over all tags in the vault. */
  private getTagTree(): TagNode[] {
    const counts = new Map<string, number>();
    for (const note of this.notes) {
      for (const tag of note.tags) { if (String(tag).match(/^[0-9]+$/)) continue;
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }

    const roots = new Map<string, TagNode>();
    for (const [tag, count] of counts) {
      const parts = tag.split('/');
      const rootName = parts[0];
      if (!roots.has(rootName)) {
        roots.set(rootName, { name: rootName, tag: rootName, count: 0, children: new Map() });
      }
      const root = roots.get(rootName)!;
      root.count += count;
      let cursor = root;
      for (let i = 1; i < parts.length; i++) {
        const seg = parts[i];
        const childTag = `${cursor.tag}/${seg}`;
        if (!cursor.children.has(seg)) {
          cursor.children.set(seg, { name: seg, tag: childTag, count: 0, children: new Map() });
        }
        cursor = cursor.children.get(seg)!;
      }
      cursor.count = count; // leaf carries its own frequency
    }
    return Array.from(roots.values()).sort((a, b) => b.count - a.count);
  }

  /** Index of a tag's root namespace — stable color for the same root. */
  private rootIndex(tag: string): number {
    const root = tag.split('/')[0];
    const roots = Array.from(
      new Set(this.notes.flatMap(n => n.tags).map(t => t.split('/')[0]))
    ).sort();
    return Math.max(0, roots.indexOf(root));
  }

  /** Highest per-tag frequency, used to scale the cloud font sizes. */
  private maxTagCount(): number {
    let max = 1;
    const seen = new Map<string, number>();
    for (const note of this.notes) {
      for (const tag of note.tags) { if (String(tag).match(/^[0-9]+$/)) continue;
        const c = (seen.get(tag) ?? 0) + 1;
        seen.set(tag, c);
        if (c > max) max = c;
      }
    }
    return max;
  }

  private renderTagNode(node: TagNode, depth: number, palette: string[]): string {
    const color = palette[this.rootIndex(node.tag) % palette.length];
    const isLeaf = node.children.size === 0;
    const size = isLeaf
      ? 12 + Math.round((Math.log(node.count + 1) / Math.log(this.maxTagCount() + 1)) * 9)
      : 12;
    const active = this.selectedTags.has(node.tag);
    const bg = active ? color : `color-mix(in srgb, ${color} 18%, transparent)`;
    const fg = active ? '#fff' : color;

    if (isLeaf) {
      return `<span class="tag-chip" data-tag="${escapeHtml(node.tag)}" title="${escapeHtml(
        node.tag
      )} — ${node.count} note${node.count === 1 ? '' : 's'}" style="background: ${bg}; color: ${fg}; padding: 2px 7px; border-radius: 4px; font-size: ${size}px; margin: 0 4px 5px 0; display: inline-block; cursor: pointer; user-select: none; border: 1px solid ${active ? color : 'transparent'};">#${escapeHtml(
        node.tag
      )}</span>`;
    }

    const childrenHTML = Array.from(node.children.values())
      .sort((a, b) => b.count - a.count)
      .map(child => this.renderTagNode(child, depth + 1, palette))
      .join('');

    return `
      <div style="margin: 0 0 6px ${depth === 0 ? 0 : 10}px;">
        <div class="tag-chip tag-root" data-tag="${escapeHtml(node.tag)}" title="${escapeHtml(
      node.tag
    )} — ${node.count} note${node.count === 1 ? '' : 's'}" style="color: ${color}; font-weight: 700; font-size: ${size}px; margin: 0 4px 4px 0; display: inline-block; cursor: pointer; user-select: none;">▾ ${escapeHtml(
      node.name
    )}</div>
        <div style="padding-left: 12px;">${childrenHTML}</div>
      </div>`;
  }

  private async buildTree(notes: WikiNote[]): Promise<TreeNode> {
    const root: TreeNode = {
      name: '',
      path: '',
      isFolder: true,
      children: new Map(),
    };

    // Add folders from notes
    for (const note of notes) {
      const segments = (note.path || `wiki/${note.id}.md`).split('/');
      let cursor = root;
      segments.forEach((seg, idx) => {
        const isFile = idx === segments.length - 1;
        if (!cursor.children.has(seg)) {
          cursor.children.set(seg, {
            name: seg,
            path: segments.slice(0, idx + 1).join('/'),
            isFolder: !isFile,
            children: new Map(),
          });
        }
        const node = cursor.children.get(seg)!;
        if (isFile) {
          node.note = note;
          node.isFolder = false;
        }
        cursor = node;
      });
    }

    // Add empty folders from API
    if (this.actionCb?.getFolders) {
      try {
        const folders = await this.actionCb.getFolders();
        for (const folderPath of folders) {
          if (folderPath === 'wiki' || folderPath === '.') continue;
          // Folders from the API are relative to the wiki dir, while note paths
          // (and the tree root) are relative to the project root. Nest them
          // under 'wiki' so they don't appear as empty top-level duplicates.
          const segments = `wiki/${folderPath}`.split('/');
          let cursor = root;
          segments.forEach((seg, idx) => {
            if (!cursor.children.has(seg)) {
              cursor.children.set(seg, {
                name: seg,
                path: segments.slice(0, idx + 1).join('/'),
                isFolder: true,
                children: new Map(),
              });
            }
            cursor = cursor.children.get(seg)!;
          });
        }
      } catch (_e) {
        // Ignore folder fetch errors
      }
    }

    return root;
  }

  private folderHasMatch(node: TreeNode, q: string): boolean {
    if (!node.isFolder) {
      return (node.note?.title.toLowerCase().includes(q) ?? false) ||
        node.path.toLowerCase().includes(q);
    }
    for (const child of node.children.values()) {
      if (this.folderHasMatch(child, q)) return true;
    }
    return false;
  }

  private renderNode(node: TreeNode, depth: number): string {
    const q = this.query.trim().toLowerCase();
    let html = '';

    if (node.isFolder) {
      if (q && !this.folderHasMatch(node, q)) return '';
      const isExpanded = q ? true : this.expanded.has(node.path);
      const chevron = isExpanded ? '▾' : '▸';
      const pad = 8 + depth * 14;
      const selected = this.selectedItemPath === node.path;
      html += `
        <div class="tree-folder${selected ? ' tree-item-selected' : ''}" data-folder="${escapeHtml(node.path)}" draggable="true"
             style="padding: 4px 8px 4px ${pad}px; font-size: 13px; color: ${selected ? '#63b3ed' : '#cbd5e1'}; cursor: pointer; border-radius: 4px; display: flex; align-items: center; gap: 4px; user-select: none; ${selected ? 'background: #2a4365;' : ''}">
          <span class="tree-chevron" style="width: 10px; display: inline-block; color: #718096;">${chevron}</span>
          <span>📁 ${escapeHtml(node.name)}</span>
        </div>`;
      if (isExpanded) {
        html += this.renderChildWindow(node.path, Array.from(node.children.values()), depth + 1);
      }
    } else {
      if (q && !((node.note?.title.toLowerCase().includes(q) ?? false) || node.path.toLowerCase().includes(q))) {
        return '';
      }
      const active = node.note && node.note.id === this.activeId;
      const selected = this.selectedItemPath === node.path;
      const pad = 8 + depth * 14;
      const trustDot = node.note ? renderTrustTierDot(node.note) : '';
      html += `
        <div class="tree-file${active ? ' tree-file-active' : ''}${selected ? ' tree-item-selected' : ''}" data-note-id="${escapeHtml(node.note!.id)}" data-path="${escapeHtml(node.path)}" draggable="true"
             title="${escapeHtml(node.path)}"
             style="padding: 4px 8px 4px ${pad + 14}px; font-size: 13px; color: ${active ? '#fff' : selected ? '#63b3ed' : '#cbd5e1'}; cursor: pointer; border-radius: 4px; display: flex; align-items: center; justify-content: space-between; gap: 4px; ${active ? 'background: #2b6cb0; font-weight: 600;' : selected ? 'background: #2a4365;' : ''}">
          <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">📄 ${escapeHtml(node.note!.title)}</span>
          ${trustDot}
        </div>`;
    }
    return html;
  }

  /**
   * Render a bounded window of a folder's children. Phase 102: large folders
   * expose a "show more" row instead of materialising the whole subtree.
   * While a search is active we paginate the *matching* children so a result
   * beyond the first page is never hidden by non-matching siblings.
   */
  private renderChildWindow(folderPath: string, children: TreeNode[], depth: number): string {
    const q = this.query.trim().toLowerCase();
    const candidates = q ? children.filter(child => this.folderHasMatch(child, q)) : children;
    const page = paginateTreeItems(candidates, this.folderLimits.get(folderPath) ?? TREE_CHILD_PAGE_SIZE);
    let html = page.items.map(child => this.renderNode(child, depth)).join('');
    if (page.hasMore) {
      const pad = 8 + depth * 14;
      html += `
        <div class="tree-show-more" data-show-more="${escapeHtml(folderPath)}" role="button" tabindex="0"
             style="padding: 4px 8px 4px ${pad}px; font-size: 12px; color: #63b3ed; cursor: pointer; border-radius: 4px; user-select: none;">
          ▾ Mostra altri ${page.hidden} elementi
        </div>`;
    }
    return html;
  }

  public async render(): Promise<void> {
    const root = await this.buildTree(this.getVisibleNotes());
    const treeHTML = this.renderChildWindow('', Array.from(root.children.values()), 0);

    const tagTree = this.getTagTree();
    const tagsHTML = tagTree
      .map(root => this.renderTagNode(root, 0, TAG_PALETTE))
      .join('');
    const clearHTML =
      this.selectedTags.size > 0
        ? `<span class="tag-clear" style="color: #fc8181; font-size: 11px; cursor: pointer; margin-left: 4px; text-transform: none;">clear</span>`
        : '';
    const writeToolbar = canUseOperation('wiki.note.save')
      ? `<button id="btn-new-folder" title="New Folder" aria-label="New Folder">📁+</button>
         <button id="btn-new-file" title="New File" aria-label="New File">📄+</button>
         <button id="btn-upload-file" title="Upload File" aria-label="Upload File">📤</button>
         <button id="btn-rename-item" title="Rename Selected" aria-label="Rename Selected">✏️</button>
         <button id="btn-delete-item" title="Delete Selected" aria-label="Delete Selected">🗑️</button>`
      : '';

this.container.innerHTML = `
      <div style="width: 100%; background: var(--wf-glass-deep); backdrop-filter: var(--wf-glass-blur); height: 100%; border-right: 1px solid #2d3748; display: flex; flex-direction: column; color: #e2e8f0;">
        <!-- File Operations Toolbar -->
        <div class="sidebar-toolbar" id="sidebar-toolbar">
          ${writeToolbar}
          <input type="file" id="sidebar-file-input" multiple style="display: none;" />
        </div>

        <!-- Search Input -->
        <div style="padding: 8px 10px; border-bottom: 1px solid #2d3748; flex-shrink: 0;">
          <input type="text" id="vault-search-input" value="${escapeHtml(this.query)}" placeholder="Search files... (Ctrl+K)" style="width: 100%; background: #1a1b1e; border: 1px solid #2d3748; color: #fff; padding: 6px 10px; border-radius: 4px; font-size: 12px; box-sizing: border-box; outline: none;" />
        </div>

        <!-- OKF Lifecycle Filter -->
        <div style="padding: 4px 10px 8px 10px; border-bottom: 1px solid #2d3748; flex-shrink: 0; display: flex; align-items: center; gap: 6px;">
          <label for="okf-status-filter" style="font-size: 11px; color: #a0aec0; font-weight: 600; white-space: nowrap;">Filtra OKF:</label>
          <select id="okf-status-filter" style="width: 100%; background: #1a1b1e; border: 1px solid #2d3748; color: #cbd5e0; padding: 4px 6px; border-radius: 4px; font-size: 11px; cursor: pointer; outline: none;">
            <option value="all" ${this.selectedOkfFilter === 'all' ? 'selected' : ''}>Tutti gli stati OKF</option>
            <option value="human-reviewed" ${this.selectedOkfFilter === 'human-reviewed' ? 'selected' : ''}>🟢 Human-Reviewed</option>
            <option value="machine-confirmed" ${this.selectedOkfFilter === 'machine-confirmed' ? 'selected' : ''}>🟡 Machine-Confirmed</option>
            <option value="unverified" ${this.selectedOkfFilter === 'unverified' ? 'selected' : ''}>⚪ Unverified</option>
            <option value="stale" ${this.selectedOkfFilter === 'stale' ? 'selected' : ''}>⏰ Note Stale (Scadute)</option>
          </select>
        </div>

        <!-- File Tree Explorer Dropzone -->
        <div id="file-tree-container" style="flex: 1; overflow-y: auto; padding: 8px 4px; position: relative; min-height: 0;">
          ${treeHTML || '<div style="font-size: 12px; color: #718096; padding: 8px;">No notes match the current filter.</div>'}
        </div>

        <!-- Tag Cloud -->
        ${this.renderTagCloudSection(tagsHTML, clearHTML)}
      </div>
    `;

    this.bindEvents();
  }

  private async refresh(): Promise<void> {
    await this.render();
  }

  private bindEvents(): void {
    const search = this.container.querySelector<HTMLInputElement>('#vault-search-input');
    search?.addEventListener('input', () => {
      this.query = search.value;
      void this.refresh();
    });

    const okfSelect = this.container.querySelector<HTMLSelectElement>('#okf-status-filter');
    okfSelect?.addEventListener('change', () => {
      this.selectedOkfFilter = okfSelect.value as any;
      void this.refresh();
    });

    const fileInput = this.container.querySelector<HTMLInputElement>('#sidebar-file-input');

    this.container.querySelector('#btn-new-folder')?.addEventListener('click', async () => {
      const parent = this.selectedItemPath && !this.selectedItemPath.endsWith('.md') ? this.selectedItemPath : 'wiki';
      const name = await notifications.prompt({ title: t('newFolder'), label: t('folderNamePrompt', { parent }) });
      if (name && this.actionCb?.onCreateFolder) {
        await this.actionCb.onCreateFolder(parent, name.trim());
      }
    });

    this.container.querySelector('#btn-new-file')?.addEventListener('click', async () => {
      if (this.actionCb?.onNewDocument) {
        this.actionCb.onNewDocument();
        return;
      }
      const parent = this.selectedItemPath && !this.selectedItemPath.endsWith('.md') ? this.selectedItemPath : 'wiki';
      const name = await notifications.prompt({ title: t('newFile'), label: t('fileNamePrompt', { parent }) });
      if (name && this.actionCb?.onCreateFile) {
        await this.actionCb.onCreateFile(parent, name.trim());
      }
    });

    this.container.querySelector('#btn-upload-file')?.addEventListener('click', () => {
      fileInput?.click();
    });

    fileInput?.addEventListener('change', async () => {
      if (fileInput.files && fileInput.files.length > 0 && this.actionCb?.onUpload) {
        const folder = this.selectedItemPath && !this.selectedItemPath.endsWith('.md') ? this.selectedItemPath : 'wiki';
        await this.actionCb.onUpload(folder, fileInput.files);
      }
    });

    this.container.querySelector('#btn-rename-item')?.addEventListener('click', async () => {
      if (!this.selectedItemPath) {
        notifications.translated('selectItemFirst', 'warning');
        return;
      }

      const isMarkdownFile = /\.md$/i.test(this.selectedItemPath);
      if (isMarkdownFile && this.actionCb?.onRenameDocument) {
        const note = this.notes.find(
          n =>
            n.path === this.selectedItemPath ||
            n.path === `wiki/${this.selectedItemPath}` ||
            `wiki/${n.path}` === this.selectedItemPath
        );
        const fallbackTitle = (this.selectedItemPath.split('/').pop() ?? '')
          .replace(/\.md$/i, '')
          .replace(/[-_]/g, ' ');
        const currentTitle = note?.title || fallbackTitle;
        const newTitle = await notifications.prompt({
          title: t('renameDocument'),
          label: t('renamePrompt', { name: currentTitle }),
          defaultValue: currentTitle,
        });
        if (newTitle && newTitle.trim() && newTitle.trim() !== currentTitle) {
          await this.actionCb.onRenameDocument(this.selectedItemPath, newTitle.trim());
        }
        return;
      }

      const currentName = this.selectedItemPath.split('/').pop() || '';
      const newName = await notifications.prompt({
        title: t('rename'),
        label: t('renamePrompt', { name: currentName }),
        defaultValue: currentName,
      });
      if (newName && newName !== currentName && this.actionCb?.onRename) {
        await this.actionCb.onRename(this.selectedItemPath, newName.trim());
      }
    });

    this.container.querySelector('#btn-delete-item')?.addEventListener('click', async () => {
      if (!this.selectedItemPath) {
        notifications.translated('selectItemFirst', 'warning');
        return;
      }
      const confirmed = await notifications.confirm({
        title: t('delete'),
        message: t('confirmDeleteItem', { name: this.selectedItemPath }),
        danger: true,
      });
      if (confirmed) {
        if (this.actionCb?.onDelete) {
          await this.actionCb.onDelete(this.selectedItemPath);
          this.selectedItemPath = null;
        }
      }
    });

    this.container.querySelectorAll('.tree-folder').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const folderPath = item.getAttribute('data-folder');
        if (folderPath) {
          this.selectedItemPath = folderPath;
          if (this.expanded.has(folderPath)) this.expanded.delete(folderPath);
          else this.expanded.add(folderPath);
          void this.refresh();
        }
      });
    });

    this.container.querySelectorAll('.tree-file').forEach(item => {
      item.addEventListener('click', (e) => {
        e.stopPropagation();
        const noteId = item.getAttribute('data-note-id');
        const filePath = item.getAttribute('data-path');
        if (filePath) this.selectedItemPath = filePath;
        if (noteId && this.onSelectNoteCb) this.onSelectNoteCb(noteId);
        void this.refresh();
      });

      item.addEventListener('contextmenu', (e) => {
        const event = e as MouseEvent;
        const noteId = item.getAttribute('data-note-id');
        const filePath = item.getAttribute('data-path');
        if (!noteId || !this.actionCb?.onContextMenu) return;
        event.preventDefault();
        event.stopPropagation();
        if (filePath) this.selectedItemPath = filePath;
        this.actionCb.onContextMenu(noteId, filePath || '', event);
      });
    });

    // Phase 102 — grow the render window for a folder instead of materialising
    // every child at once.
    this.container.querySelectorAll<HTMLElement>('.tree-show-more').forEach(item => {
      const showMore = (e: Event) => {
        e.stopPropagation();
        const folderPath = item.getAttribute('data-show-more') ?? '';
        const current = this.folderLimits.get(folderPath) ?? TREE_CHILD_PAGE_SIZE;
        this.folderLimits.set(folderPath, current + TREE_CHILD_PAGE_SIZE);
        void this.refresh();
      };
      item.addEventListener('click', showMore);
      item.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          showMore(e);
        }
      });
    });

    // Drag-and-drop file moving support within tree
    let draggedPath: string | null = null;

    this.container.querySelectorAll('[draggable="true"]').forEach(el => {
      el.addEventListener('dragstart', (e: Event) => {
        const dragEvent = e as DragEvent;
        const target = el as HTMLElement;
        draggedPath = target.getAttribute('data-path') || target.getAttribute('data-folder');
        if (dragEvent.dataTransfer) {
          dragEvent.dataTransfer.setData('text/plain', draggedPath || '');
        }
      });
    });

    this.container.querySelectorAll('.tree-folder').forEach(folderEl => {
      folderEl.addEventListener('dragover', (e: Event) => {
        e.preventDefault();
        (folderEl as HTMLElement).style.background = '#2b6cb0';
      });

      folderEl.addEventListener('dragleave', () => {
        (folderEl as HTMLElement).style.background = '';
      });

      folderEl.addEventListener('drop', async (e: Event) => {
        e.preventDefault();
        (folderEl as HTMLElement).style.background = '';
        const targetFolder = folderEl.getAttribute('data-folder');
        const dragEvent = e as DragEvent;

        // 1. Native OS File drop
        if (dragEvent.dataTransfer && dragEvent.dataTransfer.files && dragEvent.dataTransfer.files.length > 0) {
          if (targetFolder && this.actionCb?.onUpload) {
            await this.actionCb.onUpload(targetFolder, dragEvent.dataTransfer.files);
          }
          return;
        }

        // 2. Tree item drag move
        const sourcePath = dragEvent.dataTransfer?.getData('text/plain') || draggedPath;
        if (sourcePath && targetFolder && sourcePath !== targetFolder && this.actionCb?.onMove) {
          await this.actionCb.onMove(sourcePath, targetFolder);
        }
      });
    });

    this.container.querySelectorAll('.tag-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const tag = chip.getAttribute('data-tag');
        if (!tag) return;
        if (this.selectedTags.has(tag)) this.selectedTags.delete(tag);
        else this.selectedTags.add(tag);
        this.onFilterTagsCb?.(Array.from(this.selectedTags));
        void this.refresh();
      });
    });

    this.container.querySelector('.tag-clear')?.addEventListener('click', () => {
      this.selectedTags.clear();
      this.onFilterTagsCb?.([]);
      void this.refresh();
    });

    this.container.querySelector('#tag-cloud-header')?.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('.tag-clear')) return;
      this.tagCloudCollapsed = !this.tagCloudCollapsed;
      localStorage.setItem('wiki-forge:tagcloud-collapsed', String(this.tagCloudCollapsed));
      void this.refresh();
    });

    this.container.querySelectorAll<HTMLElement>('.tagcloud-resize-handle').forEach(handle => {
      let startHeight = this.tagCloudHeight;
      bindResizer(handle, {
        axis: 'y',
        onStart: () => { startHeight = this.tagCloudHeight; },
        onResize: (event, session) => {
          const maxH = Math.max(80, this.container.clientHeight * 0.6);
          const height = Math.min(Math.max(startHeight + (session.startY - event.clientY), 80), maxH);
          this.tagCloudHeight = height;
          const section = handle.parentElement as HTMLElement | null;
          if (section) section.style.height = `${height}px`;
        },
        onEnd: () => {
          try {
            localStorage.setItem('wiki-forge:tagcloud-height', String(this.tagCloudHeight));
          } catch {
            /* storage unavailable */
          }
        },
      });
    });
  }
}
