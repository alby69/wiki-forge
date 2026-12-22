export declare function sha256(content: string): string;

export declare function tokenize(value: string): string[];

export declare function listMarkdownFiles(rootDir: string): Promise<string[]>;

export interface VaultCheckIssue {
  note: string;
  line?: number;
  sourceId?: string;
  anchor?: string;
  detail: string;
  other?: string;
  resource?: string;
  declared_sha256?: string;
  current_sha256?: string;
  claim?: string;
  sharedTerms?: string[];
  left?: string;
  right?: string;
}

export interface VaultCheckReport {
  vault: string;
  mode: string;
  llmKeyPresent: boolean;
  note_count: number;
  anchors_valid: number;
  anchors_broken: VaultCheckIssue[];
  anchors_missing: VaultCheckIssue[];
  changed_sources: VaultCheckIssue[];
  conflicts: VaultCheckIssue[];
  claims_without_proof: VaultCheckIssue[];
  bytes_modified: number;
  issue_count: number;
  ok: boolean;
}

export declare function checkVault(
  vaultDir: string,
  options?: Record<string, unknown>,
): Promise<VaultCheckReport>;

export declare function formatVaultReport(report: VaultCheckReport): string;
