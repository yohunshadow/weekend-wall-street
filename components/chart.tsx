"use client";

import { SlideGroup, easeDraft, prefersReducedMotion } from "@/components/motion";
import { formatPct, formatUsd } from "@/lib/math";
import type { Candle, ReferenceMode } from "@/lib/types";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";

type Range = 24 | 48 | 72;
type View = "price" | "spread";
type PlotPoint = {
  x: number;
  priceY: number;
  spreadY: number;
  price: number;
  spread: number | null;
  t: number;
  v: number;
};

const W = 860;
const H = 460;
const PAD = { l: 28, r: 118, t: 22, b: 46 };

export function DivergenceChart({
  candles,
  reference,
  referenceLabel,
  loading,
  mode,
  onMode,
}: {
  candles: Candle[];
  reference: number | null;
  referenceLabel: string;
  loading: boolean;
  mode?: ReferenceMode;
  onMode?: (mode: ReferenceMode) => void;
}) {
  const [range, setRange] = useState<Range>(72);
  const [view, setView] = useState<View>("price");
  const windowed = useMemo(() => sliceRange(candles, range), [candles, range]);
  const model = useMemo(() => build(windowed, reference), [windowed, reference]);

  if (loading) {
    return <div className="flex h-[420px] items-end px-1 py-4 text-sm text-muted">Pulling the hourly tape.</div>;
  }
  if (!model) {
    return <div className="flex h-[420px] items-end px-1 py-4 text-sm text-muted">Hourly pool tape is quiet for this mint.</div>;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 pb-3">
        <Readout model={model} reference={reference} referenceLabel={referenceLabel} view={view} />
        <div className="flex flex-wrap items-center gap-2">
          <SlideGroup
            variant="box"
            value={view}
            onChange={(id) => setView(id as View)}
            options={[
              { id: "price", label: "Price $" },
              { id: "spread", label: "Spread %" },
            ]}
          />
          <SlideGroup
            variant="box"
            value={String(range)}
            onChange={(id) => setRange(Number(id) as Range)}
            options={[
              { id: "24", label: "24H" },
              { id: "48", label: "48H" },
              { id: "72", label: "72H" },
            ]}
          />
          {onMode ? (
            <SlideGroup
              variant="box"
              value={mode ?? "close"}
              onChange={(id) => onMode(id as ReferenceMode)}
              options={[
                { id: "close", label: "Friday Close" },
                { id: "post", label: "Post-Market" },
              ]}
            />
          ) : null}
        </div>
      </div>
      <ChartStage model={model} reference={reference} referenceLabel={referenceLabel} view={view} />
      {model.mismatch ? (
        <p className="border-t border-rule px-4 py-3 text-[13px] text-accent">
          The hourly prints and the cash reference are not in the same unit, so the reference line stays off the scale.
        </p>
      ) : null}
    </div>
  );
}

function Readout({ model, reference, referenceLabel, view }: { model: ChartModel; reference: number | null; referenceLabel: string; view: View }) {
  const priceRef = useRef<HTMLParagraphElement>(null);
  const spreadRef = useRef<HTMLParagraphElement>(null);
  const timeRef = useRef<HTMLParagraphElement>(null);
  const latest = model.points[model.points.length - 1];

  useEffect(() => {
    const onScrub = (event: Event) => {
      const point = (event as CustomEvent<PlotPoint>).detail;
      paint(point);
    };
    const onEnd = () => { if (latest) paint(latest); };
    window.addEventListener("wws-scrub", onScrub);
    window.addEventListener("wws-scrub-end", onEnd);
    if (latest) paint(latest);
    return () => {
      window.removeEventListener("wws-scrub", onScrub);
      window.removeEventListener("wws-scrub-end", onEnd);
    };
    function paint(point: PlotPoint) {
      if (priceRef.current) priceRef.current.textContent = view === "spread" ? formatPct(point.spread) : formatUsd(point.price);
      if (spreadRef.current) {
        spreadRef.current.textContent = point.spread == null ? "—" : formatPct(point.spread);
        spreadRef.current.style.color = point.spread == null ? "#eef2f5" : point.spread >= 0 ? "#6ee7b7" : "#f88379";
      }
      if (timeRef.current) timeRef.current.textContent = stamp(point.t);
    }
  }, [latest, view, reference]);

  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">{view === "spread" ? "Divergence" : "Solana onchain"}</p>
      <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p ref={priceRef} className="font-mono text-2xl tabular-nums text-ink">{view === "spread" ? formatPct(latest?.spread ?? null) : formatUsd(latest?.price ?? null)}</p>
        <p ref={spreadRef} className="font-mono text-sm tabular-nums">{latest?.spread == null ? "—" : formatPct(latest.spread)}</p>
        <p className="text-sm text-muted">{referenceLabel} {formatUsd(reference)}</p>
      </div>
      <p ref={timeRef} className="mt-1 font-mono text-[11px] tabular-nums text-muted">{latest ? stamp(latest.t) : ""}</p>
    </div>
  );
}

function ChartStage({ model, reference, referenceLabel, view }: { model: ChartModel; reference: number | null; referenceLabel: string; view: View }) {
  const blend = useRef(view === "spread" ? 1 : 0);
  const upRef = useRef<SVGPathElement>(null);
  const downRef = useRef<SVGPathElement>(null);
  const upFill = useRef<SVGPathElement>(null);
  const downFill = useRef<SVGPathElement>(null);
  const baseRef = useRef<SVGLineElement>(null);
  const badgeRef = useRef<SVGGElement>(null);
  const badgeText = useRef<SVGTextElement>(null);
  const vGuide = useRef<SVGGElement>(null);
  const hGuide = useRef<SVGGElement>(null);
  const dot = useRef<SVGGElement>(null);
  const band = useRef<SVGRectElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const tipBody = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const anchor = useRef<number | null>(null);
  const drag = useRef(false);
  const lastX = useRef(0);
  const tipShown = useRef(false);

  useGSAP(() => {
    const reduce = prefersReducedMotion();
    [upRef.current, downRef.current].forEach((path) => {
      if (!path) return;
      path.style.strokeDasharray = "";
      path.style.strokeDashoffset = "0";
    });
    gsap.to(blend, {
      current: view === "spread" ? 1 : 0,
      duration: reduce ? 0 : 0.38,
      ease: easeDraft,
      onUpdate: () => paintBlend(blend.current),
    });
  }, { dependencies: [view] });

  useEffect(() => { paintBlend(view === "spread" ? 1 : 0); }, [model, view]);

  useEffect(() => {
    const reduce = prefersReducedMotion();
    const paths = [upRef.current, downRef.current].filter((node): node is SVGPathElement => !!node);
    paths.forEach((path) => {
      const len = path.getTotalLength();
      if (!len || reduce) {
        path.style.strokeDasharray = "";
        path.style.strokeDashoffset = "0";
        return;
      }
      gsap.fromTo(
        path,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 0.38,
          ease: easeDraft,
          overwrite: "auto",
          onComplete: () => {
            path.style.strokeDasharray = "";
            path.style.strokeDashoffset = "0";
          },
        },
      );
    });
    [upFill.current, downFill.current].forEach((path) => {
      if (!path) return;
      if (reduce) {
        path.style.opacity = "1";
        return;
      }
      gsap.fromTo(path, { opacity: 0 }, { opacity: 1, duration: 0.38, ease: easeDraft, overwrite: "auto" });
    });
    const line = baseRef.current;
    if (line && !reduce) {
      const x2 = Number(line.getAttribute("x2") || 0);
      const x1 = Number(line.getAttribute("x1") || 0);
      gsap.fromTo(line, { attr: { x2: x1 } }, { attr: { x2 }, duration: 0.38, ease: easeDraft, overwrite: "auto" });
    }
    const bars = svgRef.current?.querySelectorAll<SVGRectElement>("[data-vol]");
    if (bars?.length && !reduce) {
      gsap.fromTo(
        bars,
        { scaleY: 0, transformOrigin: "center bottom" },
        { scaleY: 1, duration: 0.38, ease: easeDraft, stagger: 0.008, overwrite: "auto" },
      );
    }
    window.dispatchEvent(new Event("wws-expose"));
  }, [model]);

  function yAt(point: PlotPoint, t = blend.current) {
    return point.priceY + (point.spreadY - point.priceY) * t;
  }

  function paintBlend(t: number) {
    const ys = model.points.map((point) => yAt(point, t));
    const split = splitCurve(model.points, ys, t < 0.5 ? model.priceRefY : model.spreadRefY, t);
    if (upRef.current) upRef.current.setAttribute("d", split.up);
    if (downRef.current) downRef.current.setAttribute("d", split.down);
    if (upFill.current) upFill.current.setAttribute("d", split.upFill);
    if (downFill.current) downFill.current.setAttribute("d", split.downFill);
    const refY = t < 0.5 ? model.priceRefY : model.spreadRefY;
    if (baseRef.current && refY != null) {
      baseRef.current.setAttribute("y1", String(refY));
      baseRef.current.setAttribute("y2", String(refY));
    }
    if (badgeRef.current && refY != null) {
      const y = Math.min(model.priceBottom - 22, Math.max(PAD.t, refY - 9));
      badgeRef.current.setAttribute("transform", `translate(${model.plotRight - model.badgeW} ${y})`);
    }
    if (badgeText.current) {
      badgeText.current.textContent = t < 0.5 ? `${badgeLabel(referenceLabel)}  ${formatUsd(reference)}` : "0.00%  BASE";
    }
  }

  function pointAt(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return model.points[0];
    const rect = svg.getBoundingClientRect();
    const local = ((clientX - rect.left) / rect.width) * W;
    return nearest(model.points, local);
  }

  function showTip(point: PlotPoint, clientX: number) {
    const svg = svgRef.current;
    const tipEl = tip.current;
    const body = tipBody.current;
    if (!svg || !tipEl || !body || !point) return;
    const y = yAt(point);
    const delta = reference == null || point.spread == null ? null : point.price - reference;
    body.replaceChildren();
    const rows = [
      ["Solana", formatUsd(point.price)],
      ["Fri close", formatUsd(reference)],
      ["Spread", point.spread == null ? "—" : formatPct(point.spread)],
      ["Dollar", delta == null ? "—" : `${delta >= 0 ? "+" : "−"}${formatUsd(Math.abs(delta))}`],
      ["Volume", point.v ? `$${Math.round(point.v).toLocaleString("en-US")}` : "—"],
      ["Time", stamp(point.t)],
    ];
    rows.forEach(([k, v]) => {
      const line = document.createElement("p");
      line.className = "flex justify-between gap-4 font-mono text-[11px] tabular-nums";
      const key = document.createElement("span");
      key.className = "text-muted";
      key.textContent = k;
      const val = document.createElement("span");
      val.textContent = v;
      line.append(key, val);
      body.appendChild(line);
    });
    const rect = svg.getBoundingClientRect();
    const width = 210;
    const raw = (point.x / W) * rect.width;
    const left = Math.min(Math.max(raw - width / 2, 8), rect.width - width - 8);
    tipEl.style.transform = `translate(${left}px, ${Math.max(8, (y / H) * rect.height - 132)}px)`;
    tipEl.style.opacity = "1";
    if (!tipShown.current) {
      tipShown.current = true;
      tipEl.style.transformOrigin = "center bottom";
    }
    gsap.to(vGuide.current, { x: point.x, opacity: 1, duration: 0.2, ease: easeDraft, overwrite: "auto" });
    gsap.to(hGuide.current, { y, opacity: 1, duration: 0.2, ease: easeDraft, overwrite: "auto" });
    gsap.to(dot.current, { x: point.x, y, opacity: 1, duration: 0.2, ease: easeDraft, overwrite: "auto" });
    window.dispatchEvent(new CustomEvent("wws-scrub", { detail: point }));
    lastX.current = clientX;
  }

  function hideGuides() {
    gsap.to([vGuide.current, hGuide.current, dot.current, tip.current], { opacity: 0, duration: 0.25, ease: easeDraft });
    tipShown.current = false;
    window.dispatchEvent(new Event("wws-scrub-end"));
  }

  function inPlot(clientX: number, clientY: number) {
    const svg = svgRef.current;
    if (!svg) return false;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const x = ((clientX - rect.left) / rect.width) * W;
    const y = ((clientY - rect.top) / rect.height) * H;
    return x >= PAD.l && x <= model.plotRight && y >= PAD.t && y <= model.plotBottom;
  }

  const overPlot = useRef(false);

  useEffect(() => {
    const onPin = (event: Event) => {
      if (overPlot.current) return;
      const stampAt = (event as CustomEvent<number>).detail;
      if (!model.points.length) return;
      const point = model.points.reduce((best, item) => (Math.abs(item.t - stampAt) < Math.abs(best.t - stampAt) ? item : best));
      if (Math.abs(point.t - stampAt) > 3600) return;
      showTip(point, 0);
    };
    const onClear = () => {
      if (!overPlot.current && !drag.current) hideGuides();
    };
    window.addEventListener("wws-pin", onPin);
    window.addEventListener("wws-pin-end", onClear);
    return () => {
      window.removeEventListener("wws-pin", onPin);
      window.removeEventListener("wws-pin-end", onClear);
      document.body.classList.remove("on-plate");
    };
  }, [model]);

  const high = extreme(model, true);
  const low = extreme(model, false);
  const last = model.points[model.points.length - 1];
  const barW = Math.max(2, (model.plotRight - PAD.l) / model.points.length * 0.62);

  return (
    <div
      className="relative"
      onPointerLeave={() => {
        overPlot.current = false;
        document.body.classList.remove("on-plate");
        if (!drag.current) hideGuides();
      }}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="plot-svg h-[340px] w-full touch-none md:h-[400px]"
        role="img"
        aria-label="Weekend divergence chart"
        onPointerDown={(event) => {
          if (!inPlot(event.clientX, event.clientY)) return;
          const point = pointAt(event.clientX);
          anchor.current = point.x;
          drag.current = false;
          lastX.current = event.clientX;
          (event.currentTarget as SVGSVGElement).setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const inside = inPlot(event.clientX, event.clientY);
          overPlot.current = inside;
          document.body.classList.toggle("on-plate", inside);
          if (!inside) {
            if (!drag.current) hideGuides();
            return;
          }
          const point = pointAt(event.clientX);
          if (anchor.current != null && Math.abs(point.x - anchor.current) > 8) {
            drag.current = true;
            const x1 = Math.min(anchor.current, point.x);
            const x2 = Math.max(anchor.current, point.x);
            band.current?.setAttribute("x", String(x1));
            band.current?.setAttribute("width", String(x2 - x1));
            band.current?.setAttribute("opacity", "1");
          }
          showTip(point, event.clientX);
        }}
        onPointerUp={(event) => {
          anchor.current = null;
          drag.current = false;
          band.current?.setAttribute("opacity", "0");
          const inside = inPlot(event.clientX, event.clientY);
          overPlot.current = inside;
          document.body.classList.toggle("on-plate", inside);
        }}
        onPointerLeave={() => {
          overPlot.current = false;
          document.body.classList.remove("on-plate");
          if (!drag.current) hideGuides();
        }}
      >
        <rect ref={band} x="0" y={PAD.t} width="0" height={model.priceBottom - PAD.t} fill="#ffd23f" fillOpacity="0.08" opacity="0" />
        <path ref={upFill} fill="#6ee7b7" fillOpacity="0.16" />
        <path ref={downFill} fill="#f88379" fillOpacity="0.18" />
        {model.points.map((point) => {
          const height = Math.max(2, (point.v / model.maxV) * (model.plotBottom - model.priceBottom - 12));
          return (
            <rect
              key={point.t}
              x={point.x - barW / 2}
              y={model.plotBottom - height}
              width={barW}
              height={height}
              data-vol="1"
              fill="#cfdbe7"
              opacity="0.55"
            />
          );
        })}
        {model.priceRefY != null ? (
          <line ref={baseRef} x1={PAD.l} x2={model.plotRight - model.badgeW - 8} y1={model.priceRefY} y2={model.priceRefY} stroke="#ffd23f" strokeDasharray="4 4" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        ) : null}
        <path ref={upRef} fill="none" stroke="#6ee7b7" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path ref={downRef} fill="none" stroke="#f88379" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <g ref={badgeRef}>
          <rect width={model.badgeW} height="18" fill="#0f2a4a" stroke="#ffd23f" />
          <text ref={badgeText} x="8" y="12.5" fill="#ffd23f" fontSize="10" fontFamily="var(--font-mono), monospace">{`${badgeLabel(referenceLabel)}  ${formatUsd(reference)}`}</text>
        </g>
        {high ? <Callout x={high.x} y={yAt(high)} label="Weekend High" value={view === "spread" ? formatPct(high.spread) : formatUsd(high.price)} above /> : null}
        {low ? <Callout x={low.x} y={yAt(low)} label="Weekend Low" value={view === "spread" ? formatPct(low.spread) : formatUsd(low.price)} above={false} /> : null}
        {last ? (
          <g transform={`translate(${last.x} ${yAt(last)})`}>
            <circle r="3.2" fill={last.spread != null && last.spread < 0 ? "#f88379" : "#6ee7b7"} />
          </g>
        ) : null}
        <g ref={vGuide} opacity="0"><line x1="0" x2="0" y1={PAD.t} y2={model.plotBottom} stroke="#eef2f5" vectorEffect="non-scaling-stroke" /></g>
        <g ref={hGuide} opacity="0"><line x1={PAD.l} x2={model.plotRight} y1="0" y2="0" stroke="#eef2f5" strokeOpacity="0.55" vectorEffect="non-scaling-stroke" /></g>
        <g ref={dot} opacity="0"><circle r="6" fill="none" stroke="#ffd23f" strokeWidth="1.5" /><circle r="2" fill="#ffd23f" /></g>
        {model.labels.map((label) => (
          <text key={`${label.anchor}-${label.x}`} x={label.x} y={H - 14} textAnchor={label.anchor} fill="#a9bfd8" fontSize="11" fontFamily="var(--font-mono), monospace">{label.text}</text>
        ))}
        <text x={W - 8} y="18" textAnchor="end" fill="#a9bfd8" fontSize="11" fontFamily="var(--font-mono), monospace">{view === "spread" ? formatPct(model.spreadMax) : formatUsd(model.priceMax)}</text>
        <text x={W - 8} y={model.priceBottom} textAnchor="end" fill="#a9bfd8" fontSize="11" fontFamily="var(--font-mono), monospace">{view === "spread" ? formatPct(model.spreadMin) : formatUsd(model.priceMin)}</text>
      </svg>
      <div ref={tip} className="probe pointer-events-none absolute left-0 top-0 z-10 w-[220px] px-3 py-2 opacity-0">
        <div ref={tipBody} />
      </div>
    </div>
  );
}

function Callout({ x, y, label, value, above }: { x: number; y: number; label: string; value: string; above: boolean }) {
  const width = 156;
  const left = Math.min(Math.max(8, x - width / 2), W - width - 8);
  const top = above ? y - 28 : y + 10;
  return (
    <g transform={`translate(${left} ${top})`}>
      <rect width={width} height="18" fill="#0f2a4a" stroke="#eef2f5" />
      <text x="6" y="12" fill="#eef2f5" fontSize="10" fontFamily="var(--font-mono), monospace">{label} {value}</text>
      <circle cx={Math.min(width - 4, Math.max(4, x - left))} cy={above ? 22 : -6} r="2.2" fill="#ffd23f" />
    </g>
  );
}

type ChartModel = {
  points: PlotPoint[];
  labels: { x: number; text: string; anchor: "start" | "middle" | "end" }[];
  priceRefY: number | null;
  spreadRefY: number | null;
  plotRight: number;
  plotBottom: number;
  priceBottom: number;
  priceMax: number;
  priceMin: number;
  spreadMax: number;
  spreadMin: number;
  maxV: number;
  badgeW: number;
  mismatch: boolean;
};

function build(candles: Candle[], reference: number | null): ChartModel | null {
  if (!candles.length) return null;
  const closes = candles.map((candle) => candle.c);
  const mid = closes[Math.floor(closes.length / 2)] ?? closes[0];
  const mismatch = reference != null && mid > 0 && (reference / mid > 5 || reference / mid < 0.2);
  const spreads = candles.map((candle) => (reference && !mismatch ? ((candle.c - reference) / reference) * 100 : 0));
  const priceMax = Math.max(...closes, mismatch || reference == null ? closes[0] : reference);
  const priceMin = Math.min(...closes, mismatch || reference == null ? closes[0] : reference);
  const spreadMax = Math.max(0.4, ...spreads);
  const spreadMin = Math.min(-0.4, ...spreads);
  const plotRight = W - PAD.r;
  const plotBottom = H - PAD.b;
  const priceBottom = plotBottom - (plotBottom - PAD.t) * 0.18;
  const priceSpan = priceMax - priceMin || 1;
  const spreadSpan = spreadMax - spreadMin || 1;
  const yPrice = (value: number) => PAD.t + ((priceMax - value) / priceSpan) * (priceBottom - PAD.t);
  const ySpread = (value: number) => PAD.t + ((spreadMax - value) / spreadSpan) * (priceBottom - PAD.t);
  const points: PlotPoint[] = candles.map((candle, index) => ({
    x: PAD.l + (candles.length === 1 ? (plotRight - PAD.l) / 2 : (index / (candles.length - 1)) * (plotRight - PAD.l)),
    priceY: yPrice(candle.c),
    spreadY: ySpread(spreads[index] ?? 0),
    price: candle.c,
    spread: reference && !mismatch ? spreads[index] ?? null : null,
    t: candle.t,
    v: candle.v,
  }));
  const first = points[0];
  const midP = points[Math.floor((points.length - 1) / 2)];
  const last = points[points.length - 1];
  const badge = `FRI CLOSE  ${formatUsd(reference)}`;
  return {
    points,
    labels: [
      { x: first.x, text: axisStamp(first.t), anchor: "start" },
      { x: midP.x, text: axisStamp(midP.t), anchor: "middle" },
      { x: last.x, text: axisStamp(last.t), anchor: "end" },
    ],
    priceRefY: !mismatch && reference != null ? yPrice(reference) : null,
    spreadRefY: ySpread(0),
    plotRight,
    plotBottom,
    priceBottom,
    priceMax,
    priceMin,
    spreadMax,
    spreadMin,
    maxV: Math.max(1, ...candles.map((candle) => candle.v)),
    badgeW: Math.min(210, 18 + badge.length * 6.1),
    mismatch,
  };
}

function splitCurve(points: PlotPoint[], ys: number[], refY: number | null, _t: number) {
  if (!points.length || refY == null) {
    const line = monotone(points.map((point, i) => ({ x: point.x, y: ys[i] ?? point.priceY })));
    return { up: line, down: "", upFill: "", downFill: "" };
  }
  const samples = points.map((point, i) => ({ x: point.x, y: ys[i] ?? point.priceY, above: (ys[i] ?? point.priceY) <= refY }));
  const up: { x: number; y: number }[][] = [];
  const down: { x: number; y: number }[][] = [];
  let current: { x: number; y: number }[] = [samples[0]];
  let above = samples[0].above;
  for (let i = 1; i < samples.length; i += 1) {
    const prev = samples[i - 1];
    const next = samples[i];
    if (prev.above !== next.above && next.y !== prev.y) {
      const u = (refY - prev.y) / (next.y - prev.y);
      const joint = { x: prev.x + (next.x - prev.x) * u, y: refY };
      current.push(joint);
      (above ? up : down).push(current);
      current = [joint, next];
      above = next.above;
    } else current.push(next);
  }
  (above ? up : down).push(current);
  const trace = (groups: { x: number; y: number }[][]) => groups.filter((g) => g.length > 1).map((g) => monotone(g)).join(" ");
  const fill = (groups: { x: number; y: number }[][]) => groups.filter((g) => g.length > 1).map((g) => {
    const line = monotone(g);
    const a = g[0];
    const b = g[g.length - 1];
    return `${line} L${b.x.toFixed(2)} ${refY.toFixed(2)} L${a.x.toFixed(2)} ${refY.toFixed(2)} Z`;
  }).join(" ");
  return { up: trace(up), down: trace(down), upFill: fill(up), downFill: fill(down) };
}

function monotone(points: { x: number; y: number }[]): string {
  if (!points.length) return "";
  if (points.length === 1) return `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  const n = points.length;
  const slopes = new Array<number>(n).fill(0);
  const delta = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i += 1) delta[i] = (points[i].y - points[i - 1].y) / (points[i].x - points[i - 1].x || 1);
  slopes[0] = delta[1] ?? 0;
  slopes[n - 1] = delta[n - 1] ?? 0;
  for (let i = 1; i < n - 1; i += 1) slopes[i] = delta[i] * delta[i + 1] <= 0 ? 0 : (delta[i] + delta[i + 1]) / 2;
  for (let i = 1; i < n; i += 1) {
    if (!delta[i]) { slopes[i - 1] = 0; slopes[i] = 0; continue; }
    const a = slopes[i - 1] / delta[i];
    const b = slopes[i] / delta[i];
    const h = a * a + b * b;
    if (h > 9) {
      const scale = 3 / Math.sqrt(h);
      slopes[i - 1] = scale * a * delta[i];
      slopes[i] = scale * b * delta[i];
    }
  }
  let path = `M${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 1; i < n; i += 1) {
    const dx = points[i].x - points[i - 1].x || 1;
    path += ` C${(points[i - 1].x + dx / 3).toFixed(2)} ${(points[i - 1].y + (slopes[i - 1] * dx) / 3).toFixed(2)} ${(points[i].x - dx / 3).toFixed(2)} ${(points[i].y - (slopes[i] * dx) / 3).toFixed(2)} ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`;
  }
  return path;
}

function extreme(model: ChartModel, high: boolean): PlotPoint | null {
  if (!model.points.length) return null;
  return model.points.reduce((best, point) => (high ? point.price > best.price : point.price < best.price) ? point : best);
}

function nearest(points: PlotPoint[], x: number): PlotPoint {
  let low = 0;
  let high = points.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (points[mid].x < x) low = mid + 1;
    else high = mid;
  }
  const next = points[low];
  const prev = points[Math.max(0, low - 1)];
  return Math.abs(prev.x - x) <= Math.abs(next.x - x) ? prev : next;
}

function sliceRange(candles: Candle[], hours: number): Candle[] {
  if (candles.length < 2) return candles;
  const end = candles[candles.length - 1].t;
  const sliced = candles.filter((candle) => candle.t >= end - hours * 3600);
  return sliced.length >= 2 ? sliced : candles.slice(-Math.min(candles.length, hours));
}

function badgeLabel(label: string): string {
  if (label.toLowerCase().includes("spot") || label.includes("XAU")) return "SPOT";
  if (label.toLowerCase().includes("post")) return "POST-MKT";
  return "FRI CLOSE";
}

function stamp(unix: number): string {
  return new Date(unix * 1000).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function axisStamp(unix: number): string {
  return new Date(unix * 1000).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric" });
}
