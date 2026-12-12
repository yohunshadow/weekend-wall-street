"use client";

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function easeDraft(t: number): number {
  return bezier(0.16, 1, 0.3, 1, t);
}

function bezier(x1: number, y1: number, x2: number, y2: number, t: number): number {
  let x = t;
  for (let i = 0; i < 6; i += 1) {
    const cx = 3 * x1;
    const bx = 3 * (x2 - x1) - cx;
    const ax = 1 - cx - bx;
    const xEst = ((ax * x + bx) * x + cx) * x;
    const dx = (3 * ax * x + 2 * bx) * x + cx;
    if (Math.abs(dx) < 1e-6) break;
    x = Math.min(1, Math.max(0, x - (xEst - t) / dx));
  }
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  return ((ay * x + by) * x + cy) * x;
}

export function SlideGroup({
  value,
  options,
  onChange,
  variant = "underline",
}: {
  value: string;
  options: { id: string; label: string }[];
  onChange: (id: string) => void;
  variant?: "underline" | "box";
}) {
  return (
    <div className={variant === "box" ? "flex flex-wrap" : "flex flex-wrap gap-x-5 gap-y-1"} role="tablist">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            aria-selected={active}
            data-hover
            onClick={() => onChange(option.id)}
            className={variant === "box" ? `draft-tab ${active ? "is-on" : ""}` : `link-rule ${active ? "is-on" : ""}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function MotionRoot({ children }: { children: React.ReactNode }) {
  return children;
}
