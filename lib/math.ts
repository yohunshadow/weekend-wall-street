import type { Depth, MarketAsset, ReferenceMode } from "./types";

export function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/,/g, "").trim();
  if (!cleaned || cleaned === "UNCH" || cleaned === "N/A" || cleaned === "--") return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

export function referencePrice(
  asset: Pick<MarketAsset, "lastClose" | "postMarket" | "referenceSymbol">,
  mode: ReferenceMode,
): number | null {
  if (mode === "post") {
    if (asset.postMarket != null) return asset.postMarket;
    if (asset.referenceSymbol === "XAU=") return asset.lastClose;
  }
  return asset.lastClose;
}

export function spreadPct(onchain: number | null, reference: number | null): number | null {
  if (onchain == null || reference == null || reference === 0) return null;
  return ((onchain - reference) / reference) * 100;
}

export function executionDepth(liquidityUsd: number | null, impactPct: number | null): Depth {
  let rank = 0;
  if (liquidityUsd != null) {
    if (liquidityUsd >= 1_000_000) rank = 2;
    else if (liquidityUsd >= 250_000) rank = 1;
  }
  if (impactPct != null) {
    if (impactPct >= 1) rank = 0;
    else if (impactPct >= 0.35) rank = Math.min(rank, 1);
  }
  if (rank === 2) return "Deep";
  if (rank === 1) return "Moderate";
  return "Thin";
}

export function formatUsd(value: number | null, digits = 2): string {
  if (value == null || !Number.isFinite(value)) return "—";
  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function formatPct(value: number | null, digits = 3): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(digits)}%`;
}

export function formatCompact(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return formatUsd(abs);
}

export function formatToken(value: number | null): string {
  if (value == null || !Number.isFinite(value)) return "—";
  const digits = value >= 1000 ? 4 : value >= 1 ? 6 : 8;
  return value.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function toneClass(value: number | null): string {
  if (value == null || Math.abs(value) < 0.0005) return "text-ink";
  return value > 0 ? "text-emerald" : "text-crimson";
}
