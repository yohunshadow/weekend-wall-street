"use client";

import { Sheet } from "@/components/field";
import { SlideGroup } from "@/components/motion";
import { formatCompact, formatPct, formatUsd, referencePrice, spreadPct, toneClass } from "@/lib/math";
import type { Category, MarketAsset, ReferenceMode } from "@/lib/types";
import { alertTriggered, type AlertRule } from "@/lib/alerts";
import { useState } from "react";

const TABS: { id: "all" | Category; label: string }[] = [
  { id: "all", label: "All" },
  { id: "equities", label: "Tech & Equities" },
  { id: "etf", label: "Index ETFs" },
  { id: "gold", label: "Gold & Commodities" },
];

type SortKey = "symbol" | "onchain" | "reference" | "spread" | "liquidity" | "volume" | "depth";

const DEPTH_RANK = { Deep: 3, Moderate: 2, Thin: 1 };

export function Tape({
  assets,
  mode,
  onMode,
  category,
  onCategory,
  selected,
  onOpen,
  rules,
  loading,
}: {
  assets: MarketAsset[];
  mode: ReferenceMode;
  onMode: (mode: ReferenceMode) => void;
  category: "all" | Category;
  onCategory: (category: "all" | Category) => void;
  selected: string | null;
  onOpen: (mint: string) => void;
  rules: Record<string, AlertRule>;
  loading: boolean;
}) {
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({ key: "spread", dir: "desc" });
  const rows = assets
    .filter((asset) => category === "all" || asset.category === category)
    .map((asset) => ({ asset, spread: spreadPct(asset.onchainPrice, referencePrice(asset, mode)), ref: referencePrice(asset, mode) }))
    .sort((a, b) => compare(a, b, sort.key, sort.dir));

  function toggle(key: SortKey) {
    setSort((current) => ({ key, dir: current.key === key && current.dir === "desc" ? "asc" : "desc" }));
  }

  return (
    <Sheet id="plate-2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-2xl text-ink">Plate 2</p>
          <h2 className="mt-1 font-serif text-4xl text-ink">Live spread desk</h2>
        </div>
      </div>
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <SlideGroup
          value={category}
          onChange={(id) => onCategory(id as "all" | Category)}
          options={TABS.map((tab) => ({ id: tab.id, label: tab.label }))}
        />
        <SlideGroup
          variant="box"
          value={mode}
          onChange={(id) => onMode(id as ReferenceMode)}
          options={[
            { id: "close", label: "Last Close" },
            { id: "post", label: "Post-Market" },
          ]}
        />
      </div>
      <p className="mt-3 max-w-3xl text-sm text-ink-2">
        GLDx tracks SPDR GLD shares. PAXG and XAUt0 track troy-ounce spot gold, XAU=. Those units are never crossed.
      </p>
      <div className="mt-4 hidden md:block">
        <table className="ledger w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-rule text-left text-sm text-muted">
              <Th label="Ticker" onClick={() => toggle("symbol")} active={sort.key === "symbol"} dir={sort.dir} />
              <th className="py-3 pr-3 font-normal">Asset</th>
              <th className="py-3 pr-3 font-normal">Issuer</th>
              <Th label="Onchain" onClick={() => toggle("onchain")} active={sort.key === "onchain"} dir={sort.dir} />
              <Th label={mode === "post" ? "Post-market" : "Last close"} onClick={() => toggle("reference")} active={sort.key === "reference"} dir={sort.dir} />
              <Th label="Spread" onClick={() => toggle("spread")} active={sort.key === "spread"} dir={sort.dir} />
              <Th label="Pool liquidity" onClick={() => toggle("liquidity")} active={sort.key === "liquidity"} dir={sort.dir} />
              <Th label="24h volume" onClick={() => toggle("volume")} active={sort.key === "volume"} dir={sort.dir} />
              <Th label="Depth" onClick={() => toggle("depth")} active={sort.key === "depth"} dir={sort.dir} />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ asset, spread, ref }) => {
              const armed = alertTriggered(rules[asset.mint], spread);
              return (
                <tr
                  key={asset.mint}
                  data-row
                  data-hit="row"
                  data-tone={spread != null && spread < 0 ? "down" : "up"}
                  onClick={() => onOpen(asset.mint)}
                  className={`cursor-pointer ${selected === asset.mint ? "is-on" : ""}`}
                >
                  <td className="py-4 pr-3 font-serif text-2xl">{asset.symbol}</td>
                  <td className="py-4 pr-3">
                    <p className="text-sm text-ink">{asset.name}</p>
                    <p className="mt-1 text-sm text-muted">{asset.unitLabel}</p>
                  </td>
                  <td className="py-4 pr-3">
                    <span className="text-sm text-muted">{asset.issuer}</span>
                  </td>
                  <td className="py-4 pr-3 font-mono text-sm tabular-nums">{formatUsd(asset.onchainPrice)}</td>
                  <td className="py-4 pr-3">
                    <p className="font-mono text-sm tabular-nums">{formatUsd(ref)}</p>
                    <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                      {tagFor(asset, mode)} {asset.referenceTime ?? ""}
                    </p>
                  </td>
                  <td className="py-4 pr-4">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-sm tabular-nums ${toneClass(spread)}`}>{formatPct(spread)}</span>
                      {armed ? <span className="text-sm text-accent">Alert</span> : null}
                    </div>
                    <Divergence pct={spread} />
                  </td>
                  <td className="py-4 pr-3 font-mono text-sm tabular-nums">{formatCompact(asset.liquidityUsd)}</td>
                  <td className="py-4 pr-3 font-mono text-sm tabular-nums">{formatCompact(asset.volume24hUsd)}</td>
                  <td className={`py-4 font-sans text-sm ${asset.depth === "Thin" ? "text-crimson" : "text-ink"}`}>
                    {asset.depth}
                    <span className="mt-1 block text-[10px] normal-case tracking-normal text-muted">
                      {asset.standardImpactPct == null ? "reserve" : `${formatPct(asset.standardImpactPct, 2)} / $1k`}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows.length && !loading ? <p className="py-8 text-sm text-muted">Nothing in this sleeve.</p> : null}
      </div>
      <div className="mt-4 grid gap-3 md:hidden">
        {rows.map(({ asset, spread, ref }) => (
          <button key={asset.mint} type="button" data-hover onClick={() => onOpen(asset.mint)} className={`border border-rule-soft px-4 py-4 text-left ${selected === asset.mint ? "is-on" : ""}`} style={selected === asset.mint ? { boxShadow: "inset 2px 0 0 #ffd23f" } : undefined}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-serif text-3xl">{asset.symbol}</span>
              <span className={`font-mono text-lg tabular-nums ${toneClass(spread)}`}>{formatPct(spread)}</span>
            </div>
            <p className="mt-1 text-sm text-muted">{asset.name}</p>
            <p className="mt-1 text-sm text-muted">{asset.issuer}, {asset.unitLabel}</p>
            <div className="mt-4 grid grid-cols-2 gap-3 font-mono text-[12px] tabular-nums">
              <p><span className="block text-[10px] uppercase tracking-[0.14em] text-muted">Onchain</span>{formatUsd(asset.onchainPrice)}</p>
              <p><span className="block text-[10px] uppercase tracking-[0.14em] text-muted">{tagFor(asset, mode)}</span>{formatUsd(ref)}</p>
              <p><span className="block text-[10px] uppercase tracking-[0.14em] text-muted">Liquidity</span>{formatCompact(asset.liquidityUsd)}</p>
              <p><span className="block text-[10px] uppercase tracking-[0.14em] text-muted">Depth</span>{asset.depth}</p>
            </div>
            <Divergence pct={spread} />
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function Th({ label, onClick, active, dir }: { label: string; onClick: () => void; active: boolean; dir: "asc" | "desc" }) {
  return (
    <th className="py-3 pr-3 font-normal">
      <button type="button" data-hit="sort" onClick={onClick} className={active ? "text-ink" : ""}>
        {label}
        {active ? (dir === "desc" ? " ↓" : " ↑") : ""}
      </button>
    </th>
  );
}

function Divergence({ pct }: { pct: number | null }) {
  const mag = pct == null ? 0 : Math.min(Math.abs(pct) / 4, 1);
  const positive = (pct ?? 0) >= 0;
  return (
    <div className="relative mt-2 h-2 w-full max-w-[140px]">
      <div className="absolute top-1/2 h-px w-full -translate-y-1/2 bg-rule" />
      <div className="absolute left-1/2 top-0 h-2 w-px bg-ink" />
      <div
        className="absolute top-1/2 h-[3px] -translate-y-1/2"
        style={{
          width: `${mag * 50}%`,
          left: positive ? "50%" : `${50 - mag * 50}%`,
          background: positive ? "#6ee7b7" : "#f88379",
        }}
      />
    </div>
  );
}

function tagFor(asset: MarketAsset, mode: ReferenceMode): string {
  if (asset.referenceSymbol === "XAU=") return "SPOT";
  if (mode === "post" && asset.postMarket != null) return "POST";
  return "CLOSE";
}

function compare(
  a: { asset: MarketAsset; spread: number | null; ref: number | null },
  b: { asset: MarketAsset; spread: number | null; ref: number | null },
  key: SortKey,
  dir: "asc" | "desc",
): number {
  const sign = dir === "asc" ? 1 : -1;
  const value = (row: typeof a): number | string => {
    if (key === "symbol") return row.asset.symbol;
    if (key === "onchain") return row.asset.onchainPrice ?? -Infinity;
    if (key === "reference") return row.ref ?? -Infinity;
    if (key === "spread") return row.spread ?? -Infinity;
    if (key === "liquidity") return row.asset.liquidityUsd ?? -Infinity;
    if (key === "volume") return row.asset.volume24hUsd ?? -Infinity;
    return DEPTH_RANK[row.asset.depth];
  };
  const av = value(a);
  const bv = value(b);
  if (typeof av === "string" && typeof bv === "string") return av.localeCompare(bv) * sign;
  return ((av as number) - (bv as number)) * sign;
}
