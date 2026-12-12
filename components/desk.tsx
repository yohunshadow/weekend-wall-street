"use client";

import { alertTriggered, loadAlerts, saveAlerts, type AlertRule } from "@/lib/alerts";
import { AnalyticsNote, CoinGeckoLink } from "@/components/attribution";
import { DivergenceChart } from "@/components/chart";
import { Blotter } from "@/components/blotter";
import { Sheet, SurveyRig } from "@/components/field";
import { Tape } from "@/components/tape";
import { WalletMenu } from "@/components/wallet-menu";
import { describeSession, formatCountdown } from "@/lib/clock";
import { easeDraft, prefersReducedMotion } from "@/components/motion";
import { formatCompact, formatPct, formatUsd, referencePrice, spreadPct } from "@/lib/math";
import type { Candle, Category, FeedTier, MarketAsset, MarketsResponse, ReferenceMode, RwaView } from "@/lib/types";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Toast = { id: string; text: string };

const WORDS = ["Wall", "Street", "closes.", "Solana", "keeps", "pricing."];

export function Desk() {
  const [data, setData] = useState<MarketsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<ReferenceMode>("close");
  const [category, setCategory] = useState<"all" | Category>("all");
  const [mint, setMint] = useState<string | null>(null);
  const [rules, setRules] = useState<Record<string, AlertRule> | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const seen = useRef<Record<string, boolean>>({});
  const plate2 = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/markets", { cache: "no-store" });
      const body = (await response.json()) as MarketsResponse & { error?: string };
      if (!response.ok) throw new Error(body.error || "The tape is unavailable.");
      setData(body);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The tape is unavailable.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setRules(loadAlerts());
    void load();
    const id = window.setInterval(() => {
      if (!document.hidden) void load();
    }, 45_000);
    const clock = window.setInterval(() => setNow(new Date()), 1000);
    setNow(new Date());
    return () => {
      window.clearInterval(id);
      window.clearInterval(clock);
    };
  }, [load]);

  useEffect(() => {
    if (!data || mint) return;
    const lead = widest(data.assets, mode);
    if (lead) setMint(lead.mint);
  }, [data, mint, mode]);

  useEffect(() => {
    if (!data || !rules) return;
    const fresh: Toast[] = [];
    for (const asset of data.assets) {
      const spread = spreadPct(asset.onchainPrice, referencePrice(asset, mode));
      const rule = rules[asset.mint];
      const live = alertTriggered(rule, spread);
      if (live && !seen.current[asset.mint] && rule) {
        fresh.push({
          id: `${asset.mint}-${asset.symbol}`,
          text: `${asset.symbol} crossed ${rule.side} ${formatPct(rule.thresholdPct, 2)}. Now ${formatPct(spread)}.`,
        });
      }
      seen.current[asset.mint] = live;
    }
    if (fresh.length) setToasts((current) => [...fresh, ...current].slice(0, 3));
  }, [data, rules, mode]);

  useEffect(() => {
    if (!toasts.length) return;
    const id = window.setTimeout(() => setToasts((current) => current.slice(0, -1)), 7000);
    return () => window.clearTimeout(id);
  }, [toasts]);

  useEffect(() => {
    window.dispatchEvent(new Event("wws-expose"));
  }, [mint, mode]);

  useEffect(() => {
    const nodes = [plate2.current, foot.current].filter(Boolean);
    if (prefersReducedMotion()) {
      nodes.forEach((node) => node?.classList.add("in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("in");
        });
      },
      { threshold: 0.15 },
    );
    nodes.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const assets = data?.assets ?? [];
  const selected = assets.find((asset) => asset.mint === mint) ?? assets[0] ?? null;
  const spots = useMemo(() => (data ? buildSpots(data.assets, mode) : []), [data, mode]);
  const session = now ? describeSession(now) : null;
  const remain = session && now ? formatCountdown(session.target - now.getTime()) : "—";

  const open = (next: string) => {
    setMint(next);
    if (window.innerWidth < 768) {
      document.getElementById("plate-1")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    }
  };

  return (
    <>
      <SurveyRig />
      <div className="relative z-[1]">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-4 border-b bg-paper px-4 md:px-8" style={{ borderColor: "#3d6898" }}>
          <a href="#plate-1" className="flex items-center gap-3 font-serif text-xl leading-none text-ink">
            <Mark />
            Weekend Wall Street
          </a>
          <div className="ml-auto flex items-center gap-4 md:gap-6">
            <p className="num hidden text-sm text-ink-2 sm:block">
              {session ? `${session.weekday} ${session.day} ${session.month} ${session.time} ${session.tz}` : "New York"}
            </p>
            <p className="num flex items-center gap-2 text-sm text-accent">
              <span className="inline-block h-1.5 w-1.5 bg-accent" aria-hidden="true" />
              {session?.countdownLabel === "CLOSES IN" ? "Closes" : "Opens"} {remain}
            </p>
            <WalletMenu />
          </div>
        </header>

        <main className="mx-auto max-w-[1440px] px-4 pb-16 md:px-8">
          <section className="grid items-end gap-8 py-10 lg:grid-cols-12 lg:py-14">
            <h1 className="display lg:col-span-8">
              {WORDS.map((word, index) => (
                <span key={word} className="word" style={{ animationDelay: `${index * 45}ms` }}>
                  {word}
                  {index < WORDS.length - 1 ? " " : ""}
                </span>
              ))}
            </h1>
            <div className="lg:col-span-4">
              <p className="text-base leading-relaxed text-ink-2">
                Fifteen Solana RWA tokens, surveyed against Friday’s Wall Street close. Pool prints stay live after the cash session. GLDx is a share. PAXG and XAUt0 are ounces.
              </p>
              <div className="mt-5 grid grid-cols-3 border border-rule">
                {spots.length
                  ? spots.map((spot) => (
                      <button
                        key={spot.label}
                        type="button"
                        data-hover
                        onClick={() => open(spot.mint)}
                        className="border-r border-rule px-3 py-3 text-left last:border-r-0"
                      >
                        <p className="text-xs leading-snug text-muted">{spot.label}</p>
                        <p className="mt-2 font-serif text-2xl text-ink">{spot.symbol}</p>
                        <p className={`num mt-1 text-sm ${spot.kind === "pool" ? "text-accent" : spot.positive ? "text-emerald" : "text-crimson"}`}>{spot.value}</p>
                      </button>
                    ))
                  : [0, 1, 2].map((index) => (
                      <div key={index} className="border-r border-rule px-3 py-4 text-sm text-muted last:border-r-0">
                        {loading ? "Reading" : "—"}
                      </div>
                    ))}
              </div>
            </div>
          </section>

          {data?.notice ? <p className="mb-4 text-sm text-muted">{data.notice}</p> : null}
          {error ? <p className="mb-4 text-sm text-crimson">{error}</p> : null}

          <Sheet id="plate-1">
            <div className="plate-split">
              <PlateChart asset={selected} mode={mode} onMode={setMode} loading={loading && !data} />
              <aside className="station">
                <Station asset={selected} mode={mode} rules={rules ?? {}} onRules={setRules} />
              </aside>
            </div>
          </Sheet>

          <div ref={plate2} className="rise-in mt-12">
            <Tape
              assets={assets}
              mode={mode}
              onMode={setMode}
              category={category}
              onCategory={setCategory}
              selected={selected?.mint ?? null}
              onOpen={open}
              rules={rules ?? {}}
              loading={loading}
            />
          </div>
        </main>

        <footer ref={foot} className="rise-in mx-auto max-w-[1440px] px-4 pb-16 md:px-8">
          <div className="sheet">
            <div className="sheet-body grid gap-6 md:grid-cols-3">
              <div>
                <p className="font-serif text-3xl">Title block</p>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-ink-2">
                  Not a broker and not an offer. Routes are self-custodied Solana transactions. You sign every execution.
                </p>
              </div>
              <div className="space-y-1 text-sm leading-6 text-ink-2">
                <p>15 liquid Solana RWAs</p>
                <p>xStocks, Backpack, Paxos, Tether Gold</p>
                <p>Onchain feed: {onchainLabel(data?.onchainTier)}</p>
                <p>Reference: {data?.referenceTier === "cnbc" ? "CNBC" : "Verified snapshot"}</p>
                <p>GLDx tracks SPDR GLD shares. PAXG and XAUt0 track troy-ounce spot gold, XAU=.</p>
              </div>
              <div>
                <CoinGeckoLink />
                <AnalyticsNote className="mt-3" />
              </div>
            </div>
          </div>
        </footer>
      </div>
      <div className="pointer-events-none fixed bottom-6 left-1/2 z-[90] flex w-[min(440px,calc(100%-2rem))] -translate-x-1/2 flex-col gap-2">
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto border border-ink bg-paper-2 px-4 py-3 text-sm leading-relaxed text-ink">
            {toast.text}
          </div>
        ))}
      </div>
    </>
  );
}

function Mark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="1.25" y="1.25" width="13.5" height="13.5" fill="none" stroke="#eef2f5" strokeWidth="1.5" />
      <path d="M1 8h14M8 1v14" stroke="#ffd23f" strokeWidth="1" />
    </svg>
  );
}

function PlateChart({
  asset,
  mode,
  onMode,
  loading,
}: {
  asset: MarketAsset | null;
  mode: ReferenceMode;
  onMode: (mode: ReferenceMode) => void;
  loading: boolean;
}) {
  const [candles, setCandles] = useState<Candle[]>([]);
  const [chartState, setChartState] = useState<"loading" | "ready">("loading");
  const pool = asset?.poolAddress ?? null;
  const token = asset?.mint ?? null;

  useEffect(() => {
    if (!pool || !token) return;
    setChartState("loading");
    setCandles([]);
    const controller = new AbortController();
    const params = new URLSearchParams({ pool, token });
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
    return () => controller.abort();
  }, [pool, token]);

  const ref = asset ? referencePrice(asset, mode) : null;
  const spread = asset ? spreadPct(asset.onchainPrice, ref) : null;
  const referenceLabel = !asset
    ? "Friday close"
    : asset.referenceSymbol === "XAU="
      ? "Spot XAU="
      : mode === "post" && asset.postMarket != null
        ? `${asset.referenceSymbol} post-market`
        : `${asset.referenceSymbol} Friday close`;

  return (
    <div className="plate-left">
      <DivergenceChart
        candles={candles}
        reference={ref}
        referenceLabel={referenceLabel}
        loading={loading || (!!asset && chartState === "loading")}
        mode={mode}
        onMode={onMode}
      />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3 border-t border-rule-soft pt-3">
        <p className="font-serif text-2xl text-ink">Plate 1</p>
        <p className="max-w-xl text-sm text-ink-2">
          {asset
            ? `${asset.symbol} prints ${formatUsd(asset.onchainPrice)} against ${referenceLabel} ${formatUsd(ref)}, spread ${formatPct(spread)}.`
            : "Select a station from the register."}
        </p>
        <p className="flex items-center gap-3 text-xs text-muted">
          <span className="inline-block h-2 w-4 bg-emerald" /> Premium
          <span className="inline-block h-2 w-4 bg-crimson" /> Discount
          <span className="inline-block h-px w-4 border-t border-dashed border-accent" /> Friday close
        </p>
      </div>
      <SurveyStrip candles={candles} reference={ref} print={asset?.onchainPrice ?? null} />
    </div>
  );
}

function SurveyStrip({ candles, reference, print }: { candles: Candle[]; reference: number | null; print: number | null }) {
  const stats = useMemo(() => readSession(candles, reference, print), [candles, reference, print]);
  const recent = candles.slice(-6).reverse();
  if (!candles.length || !stats) return null;

  return (
    <div className="survey-fill">
      <div className="survey-block">
        <p className="text-sm text-ink">Session range</p>
        <div className="mt-2 flex items-baseline justify-between gap-3 text-xs text-muted">
          <span className="num">Low {formatUsd(stats.low)}</span>
          <span className="num text-ink">{formatPct(stats.spanPct, 2)} span</span>
          <span className="num">High {formatUsd(stats.high)}</span>
        </div>
        <div className="relative mt-3 h-6">
          <div className="absolute left-0 right-0 top-1/2 h-px -translate-y-1/2 bg-rule" />
          {stats.closeAt != null ? (
            <span className="absolute top-0 h-6 w-px bg-accent" style={{ left: `${stats.closeAt}%` }} title="Friday close" />
          ) : null}
          {stats.printAt != null ? (
            <span className="absolute top-1.5 h-3 w-px bg-ink" style={{ left: `${stats.printAt}%` }} title="Solana print" />
          ) : null}
        </div>
        <p className="mt-1 text-[11px] text-muted">Yellow tick is Friday close. Chalk tick is the live Solana print.</p>
        <div className="mt-4 grid grid-cols-2 border border-rule-soft sm:grid-cols-4">
          <Stat label="Peak premium" value={formatPct(stats.peak)} tone={stats.peak != null && stats.peak >= 0 ? "text-emerald" : "text-ink"} />
          <Stat label="Deepest discount" value={formatPct(stats.deep)} tone={stats.deep != null && stats.deep < 0 ? "text-crimson" : "text-ink"} />
          <Stat label="Avg spread" value={formatPct(stats.avg)} tone={stats.avg != null && stats.avg >= 0 ? "text-emerald" : "text-crimson"} />
          <Stat label="Session split" value={stats.above == null ? "—" : `${stats.above} / ${stats.hours} hrs above`} tone="text-ink" />
        </div>
      </div>
      <div className="survey-block">
        <p className="text-sm text-ink">Recent hourly prints</p>
        <div className="mt-2">
          <div className="grid grid-cols-[1.3fr_1fr_1fr_0.8fr_0.8fr] gap-2 border-b border-rule-soft py-2 text-[11px] text-muted">
            <span>Time</span>
            <span>Solana</span>
            <span>vs close</span>
            <span>Spread</span>
            <span>Vol</span>
          </div>
          {recent.map((candle) => {
            const delta = stats.basis == null ? null : candle.c - stats.basis;
            const pct = spreadPct(candle.c, stats.basis);
            return (
              <div
                key={candle.t}
                data-hover
                className="grid cursor-default grid-cols-[1.3fr_1fr_1fr_0.8fr_0.8fr] gap-2 border-b border-rule-soft py-2 text-[12px] hover:bg-paper-2"
                onPointerEnter={() => window.dispatchEvent(new CustomEvent("wws-pin", { detail: candle.t }))}
                onPointerLeave={() => window.dispatchEvent(new Event("wws-pin-end"))}
              >
                <span className="num text-ink-2">{hourStamp(candle.t)}</span>
                <span className="num">{formatUsd(candle.c)}</span>
                <span className="num">{delta == null ? "—" : `${delta >= 0 ? "+" : "−"}${formatUsd(Math.abs(delta))}`}</span>
                <span className={`num ${pct == null ? "text-ink" : pct >= 0 ? "text-emerald" : "text-crimson"}`}>{formatPct(pct)}</span>
                <span className="num text-ink-2">{formatCompact(candle.v)}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="border-r border-rule-soft px-3 py-2 last:border-r-0">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`num mt-1 text-sm ${tone}`}>{value}</p>
    </div>
  );
}

function hourStamp(unix: number): string {
  return new Date(unix * 1000).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
  });
}

function readSession(candles: Candle[], reference: number | null, print: number | null) {
  if (!candles.length) return null;
  const low = Math.min(...candles.map((candle) => candle.l));
  const high = Math.max(...candles.map((candle) => candle.h));
  if (!Number.isFinite(low) || !Number.isFinite(high) || high <= low) return null;
  const mid = candles[Math.floor(candles.length / 2)]?.c ?? candles[0].c;
  const mismatch = reference != null && mid > 0 && (reference / mid > 5 || reference / mid < 0.2);
  const basis = mismatch ? null : reference;
  const spreads = candles.map((candle) => spreadPct(candle.c, basis)).filter((value): value is number => value != null);
  const peak = spreads.length ? Math.max(...spreads) : null;
  const deep = spreads.length ? Math.min(...spreads) : null;
  const avg = spreads.length ? spreads.reduce((sum, value) => sum + value, 0) / spreads.length : null;
  const above = spreads.length ? spreads.filter((value) => value > 0).length : null;
  const spanPct = basis != null && basis !== 0 ? ((high - low) / basis) * 100 : ((high - low) / low) * 100;
  const scale = (value: number) => Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100));
  return {
    low,
    high,
    peak,
    deep,
    avg,
    above,
    hours: candles.length,
    spanPct,
    closeAt: basis == null ? null : scale(basis),
    printAt: print == null ? null : scale(print),
    basis,
  };
}

function Station({
  asset,
  mode,
  rules,
  onRules,
}: {
  asset: MarketAsset | null;
  mode: ReferenceMode;
  rules: Record<string, AlertRule>;
  onRules: (rules: Record<string, AlertRule>) => void;
}) {
  const [rwa, setRwa] = useState<RwaView | null>(null);
  const mint = asset?.mint ?? null;
  const rwaId = asset?.rwaId ?? null;

  useEffect(() => {
    if (!mint || !rwaId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ id: rwaId, mint });
    fetch(`/api/rwa?${params.toString()}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok || controller.signal.aborted) return;
        setRwa((await response.json()) as RwaView);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [mint, rwaId]);

  if (!asset) {
    return <p className="text-sm text-muted">Station idle.</p>;
  }

  const ref = referencePrice(asset, mode);
  const spread = spreadPct(asset.onchainPrice, ref);
  const rule = rules[asset.mint];

  return (
    <>
      <div className="cell">
        <p className="text-sm text-muted">{categoryLabel(asset.category)}, {asset.issuer}</p>
        <h2 className="mt-1 font-serif text-5xl leading-none text-ink">{asset.symbol}</h2>
        <p className="mt-2 text-ink-2">{asset.name}</p>
        <p className={`num mt-3 text-2xl ${spread == null ? "text-ink" : "text-accent"}`}>{formatPct(spread)}</p>
        <button
          type="button"
          className="link-rule mt-2 text-sm text-ink-2"
          onClick={() => {
            const next = { ...rules };
            if (rule) delete next[asset.mint];
            else next[asset.mint] = { thresholdPct: 1, side: "either", armed: true };
            saveAlerts(next);
            onRules(next);
          }}
        >
          {rule ? "Disarm 1% alert" : "Arm 1% alert"}
        </button>
      </div>
      <div className="cell grid grid-cols-2 gap-x-4 gap-y-3">
        <Reading label="Solana" value={asset.onchainPrice} kind="usd" />
        <Reading label="Wall Street" value={ref} kind="usd" />
        <Reading label="Liquidity" value={asset.liquidityUsd} kind="compact" />
        <Reading label="24h volume" value={asset.volume24hUsd} kind="compact" />
        {rwa?.available ? (
          <p className="col-span-2 text-sm text-muted">
            CoinGecko RWA {formatUsd(rwa.tokenizedPrice)}, {rwa.listingCount ?? 0} listings.
          </p>
        ) : null}
      </div>
      <div className="cell">
        <Blotter asset={asset} mode={mode} />
      </div>
    </>
  );
}

function Reading({ label, value, kind }: { label: string; value: number | null; kind: "usd" | "compact" }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <Figure value={value} kind={kind} />
    </div>
  );
}

function Figure({ value, kind }: { value: number | null; kind: "usd" | "compact" }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const from = useRef<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const format = kind === "usd" ? (n: number) => formatUsd(n) : (n: number) => formatCompact(n);
    if (value == null) {
      el.textContent = "—";
      return;
    }
    const start = from.current ?? value;
    if (prefersReducedMotion()) {
      el.textContent = format(value);
      from.current = value;
      return;
    }
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 380);
      el.textContent = format(start + (value - start) * easeDraft(p));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, kind]);

  return <p ref={ref} className="num mt-1 text-lg text-ink">{kind === "usd" ? formatUsd(value) : formatCompact(value)}</p>;
}

function widest(assets: MarketAsset[], mode: ReferenceMode): MarketAsset | null {
  let best: { asset: MarketAsset; spread: number } | null = null;
  for (const asset of assets) {
    const spread = spreadPct(asset.onchainPrice, referencePrice(asset, mode));
    if (spread == null) continue;
    if (!best || spread > best.spread) best = { asset, spread };
  }
  return best?.asset ?? assets[0] ?? null;
}

function buildSpots(assets: MarketAsset[], mode: ReferenceMode) {
  const scored = assets
    .map((asset) => ({ asset, spread: spreadPct(asset.onchainPrice, referencePrice(asset, mode)) }))
    .filter((row): row is { asset: MarketAsset; spread: number } => row.spread != null);
  const spots: { label: string; symbol: string; value: string; mint: string; positive: boolean; kind: "spread" | "pool" }[] = [];
  if (scored.length) {
    const top = scored.reduce((best, row) => (row.spread > best.spread ? row : best));
    spots.push({
      label: "Highest On-Chain Premium",
      symbol: top.asset.symbol,
      value: formatPct(top.spread),
      mint: top.asset.mint,
      positive: top.spread >= 0,
      kind: "spread",
    });
  }
  const gold = scored.filter((row) => row.asset.category === "gold");
  if (gold.length) {
    const soft = gold.reduce((best, row) => (row.spread < best.spread ? row : best));
    spots.push({
      label: "Deepest Commodity Discount",
      symbol: soft.asset.symbol,
      value: formatPct(soft.spread),
      mint: soft.asset.mint,
      positive: soft.spread >= 0,
      kind: "spread",
    });
  }
  const pools = assets.filter((asset) => asset.liquidityUsd != null);
  if (pools.length) {
    const deep = pools.reduce((best, row) => ((row.liquidityUsd ?? 0) > (best.liquidityUsd ?? 0) ? row : best));
    spots.push({
      label: "Deepest Pool",
      symbol: deep.symbol,
      value: formatCompact(deep.liquidityUsd),
      mint: deep.mint,
      positive: true,
      kind: "pool",
    });
  }
  return spots;
}

function categoryLabel(category: Category): string {
  if (category === "equities") return "Tech & equities";
  if (category === "etf") return "Index ETFs";
  return "Gold & commodities";
}

function onchainLabel(tier: FeedTier | undefined): string {
  if (tier === "pro") return "CoinGecko Pro";
  if (tier === "demo") return "CoinGecko Demo";
  if (tier === "geckoterminal") return "CoinGecko onchain";
  return "Verified snapshot";
}
