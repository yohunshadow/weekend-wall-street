"use client";

import { AnalyticsNote, CoinGeckoLink } from "@/components/attribution";
import { Blotter } from "@/components/blotter";
import { DivergenceChart } from "@/components/chart";
import { alertTriggered, saveAlerts, type AlertRule, type AlertSide } from "@/lib/alerts";
import { formatCompact, formatPct, formatUsd, referencePrice, spreadPct } from "@/lib/math";
import type { Candle, MarketAsset, ReferenceMode, RwaView } from "@/lib/types";
import { useEffect, useRef, useState } from "react";

export function Inspector({
  asset,
  mode,
  rules,
  onRules,
  onClose,
}: {
  asset: MarketAsset | null;
  mode: ReferenceMode;
  rules: Record<string, AlertRule>;
  onRules: (rules: Record<string, AlertRule>) => void;
  onClose: () => void;
}) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [chartState, setChartState] = useState<"loading" | "ready">("loading");
  const [rwa, setRwa] = useState<RwaView | null>(null);
  const rule = asset ? rules[asset.mint] : undefined;
  const [threshold, setThreshold] = useState(rule?.thresholdPct ?? 1);
  const [side, setSide] = useState<AlertSide>(rule?.side ?? "either");

  const panel = useRef<HTMLElement>(null);
  const openMint = asset?.mint ?? null;
  const openPool = asset?.poolAddress ?? null;
  const openRwa = asset?.rwaId ?? null;

  useEffect(() => {
    if (!openMint) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [openMint, onClose]);

  useEffect(() => {
    if (!asset) return;
    setThreshold(rules[asset.mint]?.thresholdPct ?? 1);
    setSide(rules[asset.mint]?.side ?? "either");
    // The form resets only when the mint changes. Typing must not be overwritten by a tape refresh.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openMint]);

  useEffect(() => {
    if (!openMint || !openPool || !openRwa) return;
    setChartState("loading");
    setCandles([]);
    setRwa(null);
    const controller = new AbortController();
    const params = new URLSearchParams({ pool: openPool, token: openMint });
    fetch(`/api/ohlcv?${params.toString()}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        const body = (await response.json()) as { candles?: Candle[]; error?: string };
        if (!response.ok) throw new Error(body.error || "chart");
        if (!controller.signal.aborted) setCandles(body.candles ?? []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCandles([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setChartState("ready");
      });
    const rwaParams = new URLSearchParams({ id: openRwa, mint: openMint });
    fetch(`/api/rwa?${rwaParams.toString()}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok || controller.signal.aborted) return;
        setRwa((await response.json()) as RwaView);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [openMint, openPool, openRwa]);

  if (!asset) return null;
  const ref = referencePrice(asset, mode);
  const spread = spreadPct(asset.onchainPrice, ref);
  const referenceLabel = asset.referenceSymbol === "XAU="
    ? "Spot XAU="
    : mode === "post" && asset.postMarket != null
      ? `${asset.referenceSymbol} post-market`
      : `${asset.referenceSymbol} close`;
  const live = alertTriggered(rule, spread);

  function persist(next: Record<string, AlertRule>) {
    saveAlerts(next);
    onRules(next);
  }

  return (
    <>
      <button type="button" className="veil fixed inset-0 z-40 bg-black/60" aria-label="Close inspector" onClick={onClose} />
      <aside ref={panel} className="drawer fixed inset-y-0 right-0 z-50 w-full max-w-[760px] overflow-y-auto border-l border-rule bg-white px-5 py-6 md:px-8">
        <div data-stagger className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{asset.issuer}, {asset.unitLabel}</p>
            <h2 className="mt-2 font-serif text-5xl tracking-tight">{asset.symbol}</h2>
            <p className="mt-1 text-muted">{asset.name}</p>
          </div>
          <button type="button" data-hit="secondary" onClick={onClose} className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
            Close
          </button>
        </div>
        <div data-stagger className="mt-6 grid grid-cols-3 gap-3 border-y border-rule py-4">
          <Stat label="Onchain" value={formatUsd(asset.onchainPrice)} />
          <Stat label={referenceLabel} value={formatUsd(ref)} />
          <Stat label="Spread" value={formatPct(spread)} />
        </div>
        <p className="mt-3 text-sm text-muted">
          {asset.poolName}. Liquidity {formatCompact(asset.liquidityUsd)}. Volume {formatCompact(asset.volume24hUsd)}.
        </p>
        <h3 data-stagger className="mt-8 font-serif text-3xl">Weekend divergence</h3>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Continuous Solana hourly prints against a dashed cash reference. The gap is the weekend premium or discount.
        </p>
        <div data-stagger className="mt-4">
          <DivergenceChart candles={candles} reference={ref} referenceLabel={referenceLabel} loading={chartState === "loading"} />
        </div>
        <div className="mt-3">
          <CoinGeckoLink />
          <AnalyticsNote className="mt-2" />
        </div>
        <Blotter asset={asset} mode={mode} />
        <section className="mt-8 border-t border-rule pt-6">
          <h3 className="font-serif text-3xl">Spread alert</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Armed locally in this browser and checked on every tape refresh. {live ? "This threshold is live now." : "Quiet for the moment."}
          </p>
          <div className="mt-4 grid grid-cols-[1fr_auto] gap-3">
            <label>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Threshold %</span>
              <input
                inputMode="decimal"
                value={threshold}
                onChange={(event) => setThreshold(Number(event.target.value))}
                className="mt-2 w-full border border-rule bg-transparent px-3 py-3 font-mono tabular-nums outline-none"
              />
            </label>
            <label>
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Side</span>
              <select
                value={side}
                onChange={(event) => setSide(event.target.value as AlertSide)}
                className="mt-2 h-[46px] border border-rule bg-white px-3 font-mono text-sm outline-none"
              >
                <option value="either">Either</option>
                <option value="premium">Premium</option>
                <option value="discount">Discount</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex gap-3">
            <button
              type="button"
              onClick={() => {
                if (!Number.isFinite(threshold) || threshold < 0.01 || threshold > 50) return;
                persist({ ...rules, [asset.mint]: { thresholdPct: threshold, side, armed: true } });
              }}
              data-hit="primary"
              className="min-h-11 bg-accent px-4 font-sans text-sm text-white"
            >
              Arm alert
            </button>
            {rule ? (
              <button
                type="button"
                onClick={() => {
                  const next = { ...rules };
                  delete next[asset.mint];
                  persist(next);
                }}
                data-hit="secondary"
                className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted"
              >
                Disarm
              </button>
            ) : null}
          </div>
        </section>
        <section className="mt-8 border-t border-rule pt-6">
          <h3 className="font-serif text-3xl">Tokenized market</h3>
          {rwa?.available ? (
            <div className="mt-3 font-mono text-[12px] leading-6 text-ink">
              <p>{rwa.name}, {rwa.symbol}, {rwa.assetType}</p>
              <p>Aggregated price {formatUsd(rwa.tokenizedPrice)}. 24h volume {formatCompact(rwa.tokenizedVolume24h)}.</p>
              <p>24h change {formatPct(rwa.tokenizedChange24h, 2)}. {rwa.listingCount ?? 0} listings.</p>
              <p>{rwa.solanaMintListed ? "This Solana mint is on the CoinGecko RWA token list." : "Solana mint not matched inside the RWA token list."}</p>
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-muted">CoinGecko RWA detail is loading or briefly unavailable.</p>
          )}
          <p className="mt-3 text-[13px] leading-relaxed text-muted">{rwa?.note}</p>
        </section>
        <p className="mt-8 font-mono text-[10px] uppercase leading-relaxed tracking-[0.12em] text-muted">
          Mint {asset.mint}
          <br />
          Pool {asset.poolAddress}
        </p>
        <a href={`https://solscan.io/token/${asset.mint}`} target="_blank" rel="noreferrer" className="mt-3 inline-block font-mono text-[11px] uppercase tracking-[0.14em] text-accent underline underline-offset-4">
          Open mint on Solscan
        </a>
      </aside>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-1 font-mono text-sm tabular-nums text-ink">{value}</p>
    </div>
  );
}
