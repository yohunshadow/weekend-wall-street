export type AlertSide = "premium" | "discount" | "either";

export type AlertRule = {
  thresholdPct: number;
  side: AlertSide;
  armed: true;
};

const KEY = "wws.alerts.v1";
const MINT = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function loadAlerts(): Record<string, AlertRule> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    return sanitize(JSON.parse(raw) as unknown);
  } catch {
    return {};
  }
}

export function saveAlerts(rules: Record<string, AlertRule>): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(sanitize(rules)));
}

export function alertTriggered(rule: AlertRule | undefined, spread: number | null): boolean {
  if (!rule || spread == null || !Number.isFinite(spread)) return false;
  if (rule.side === "premium") return spread >= rule.thresholdPct;
  if (rule.side === "discount") return spread <= -rule.thresholdPct;
  return Math.abs(spread) >= rule.thresholdPct;
}

function sanitize(parsed: unknown): Record<string, AlertRule> {
  if (!parsed || typeof parsed !== "object") return {};
  const out: Record<string, AlertRule> = {};
  for (const [mint, rule] of Object.entries(parsed as Record<string, unknown>)) {
    if (!MINT.test(mint) || !rule || typeof rule !== "object") continue;
    const row = rule as Record<string, unknown>;
    const threshold = Number(row.thresholdPct);
    const side = row.side;
    if (!Number.isFinite(threshold) || threshold < 0.01 || threshold > 50) continue;
    if (side !== "premium" && side !== "discount" && side !== "either") continue;
    out[mint] = { thresholdPct: Math.round(threshold * 1000) / 1000, side, armed: true };
  }
  return out;
}
