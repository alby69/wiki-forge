export function computeP95(values: number[]): number;
export function checkThresholds(results: any, thresholds?: any): { ok: boolean; failures: string[] };
export const DEFAULT_THRESHOLDS: Record<number, Record<string, number>>;
