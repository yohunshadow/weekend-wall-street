"use client";

import { useEffect, useRef } from "react";

export function SurveyRig() {
  const bgRef = useRef<HTMLCanvasElement>(null);
  const trailRef = useRef<HTMLCanvasElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bg = bgRef.current;
    const trail = trailRef.current;
    const cursor = cursorRef.current;
    if (!bg || !trail || !cursor) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce;
    if (fine) document.body.classList.add("draft-cursor");

    const fiber = document.createElement("canvas");
    fiber.width = 160;
    fiber.height = 160;
    const fg = fiber.getContext("2d");
    if (fg) {
      const img = fg.createImageData(160, 160);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = 180 + Math.random() * 75;
        img.data[i] = n;
        img.data[i + 1] = n;
        img.data[i + 2] = n + 8;
        img.data[i + 3] = 28 + Math.random() * 40;
      }
      fg.putImageData(img, 0, 0);
    }

    const pointer = { x: window.innerWidth * 0.62, y: window.innerHeight * 0.38 };
    const lamp = { x: pointer.x, y: pointer.y };
    let cx = pointer.x;
    let cy = pointer.y;
    let vx = 0;
    let vy = 0;
    let scale = Math.min(window.devicePixelRatio || 1, 1.5);
    let flash = 0;
    let raf = 0;
    let last = performance.now();
    let alive = true;
    let pulled: HTMLElement | null = null;

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const canvas of [bg, trail]) {
        canvas.width = Math.max(1, Math.floor(w * scale));
        canvas.height = Math.max(1, Math.floor(h * scale));
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
    };
    resize();

    const drawWash = (now: number) => {
      const ctx = bg.getContext("2d");
      if (!ctx) return;
      const w = bg.width;
      const h = bg.height;
      const cssW = window.innerWidth || 1;
      const cssH = window.innerHeight || 1;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#0f2a4a";
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.fillStyle = "#123b6b";
      ctx.fillRect(0, cssH * 0.18, cssW, cssH * 0.64);
      ctx.fillStyle = "#2a5a92";
      ctx.globalAlpha = 0.35;
      ctx.fillRect(cssW * 0.08, cssH * 0.12, cssW * 0.42, cssH * 0.28);

      const lampGrad = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, Math.max(cssW, cssH) * 0.42);
      lampGrad.addColorStop(0, "rgba(42, 90, 146, 0.85)");
      lampGrad.addColorStop(0.35, "rgba(18, 59, 107, 0.28)");
      lampGrad.addColorStop(1, "rgba(15, 42, 74, 0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = lampGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      ctx.globalAlpha = 0.2;
      const pattern = ctx.createPattern(fiber, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, cssW, cssH);
      }

      const scroll = window.scrollY;
      const minor = 24;
      const major = 120;
      const origin = -((scroll % major) + major) % major;
      ctx.lineWidth = 1;
      ctx.strokeStyle = "#2a5a92";
      for (let y = origin; y < cssH; y += minor) {
        const majorLine = Math.abs(Math.round(y + scroll) % major) < 1;
        const ny = y / cssH - lamp.y / cssH;
        const lift = Math.exp(-(ny * ny) / 0.09);
        ctx.globalAlpha = (majorLine ? 0.5 : 0.22) + lift * 0.4;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(cssW, y);
        ctx.stroke();
      }
      for (let x = 0; x < cssW; x += minor) {
        const majorLine = x % major === 0;
        const nx = x / cssW - lamp.x / cssW;
        const lift = Math.exp(-(nx * nx) / 0.09);
        ctx.globalAlpha = (majorLine ? 0.5 : 0.22) + lift * 0.4;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, cssH);
        ctx.stroke();
      }

      if (flash > 0) {
        ctx.globalAlpha = 0.06 * flash;
        ctx.fillStyle = "#ffd23f";
        ctx.fillRect(0, 0, cssW, cssH);
        flash = Math.max(0, flash - (now - last) / 700);
      }
      ctx.globalAlpha = 1;
    };

    const drawTrail = () => {
      const ctx = trail.getContext("2d");
      if (!ctx) return;
      const cssW = window.innerWidth;
      const cssH = window.innerHeight;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      vx = (vx + (pointer.x - cx) * 0.16) * 0.62;
      vy = (vy + (pointer.y - cy) * 0.16) * 0.62;
      cx += vx;
      cy += vy;
      ctx.strokeStyle = "#eef2f5";
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(cssW, cy);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, cssH);
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#ffd23f";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, 10);
      ctx.moveTo(0, cy);
      ctx.lineTo(10, cy);
      ctx.stroke();
      ctx.fillStyle = "#ffd23f";
      ctx.font = "11px 'JetBrains Mono', ui-monospace, monospace";
      ctx.textBaseline = "top";
      ctx.fillText(String(Math.round(pointer.x)), cx + 8, 12);
      ctx.textBaseline = "bottom";
      ctx.fillText(String(Math.round(pointer.y + window.scrollY)), 14, cy - 6);
    };

    const frame = (now: number) => {
      if (!alive) return;
      if (document.hidden) return;
      const dt = now - last;
      if (dt > 40 && scale > 0.65) {
        scale = 0.65;
        resize();
      }
      if (!reduce) {
        lamp.x += (pointer.x - lamp.x) * 0.08;
        lamp.y += (pointer.y - lamp.y) * 0.08;
      }
      drawWash(now);
      if (fine) drawTrail();
      last = now;
      raf = window.requestAnimationFrame(frame);
    };

    const start = () => {
      if (document.hidden) return;
      window.cancelAnimationFrame(raf);
      last = performance.now();
      raf = window.requestAnimationFrame(frame);
    };

    const onMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (fine) cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
      const target = event.target instanceof Element ? event.target : null;
      document.body.classList.toggle("is-hot", !!target?.closest("a, button, input, select, textarea, tr, [data-hover], [data-magnetic]"));
      if (reduce) return;
      const magnet = target?.closest<HTMLElement>("[data-magnetic]") ?? null;
      if (pulled && pulled !== magnet) {
        pulled.style.transition = "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)";
        pulled.style.transform = "none";
      }
      pulled = magnet;
      if (!magnet) return;
      const rect = magnet.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      magnet.style.transition = "none";
      magnet.style.transform = `translate(${dx * 0.08}px, ${dy * 0.14}px)`;
    };

    const onDown = () => document.body.classList.add("is-down");
    const onUp = () => document.body.classList.remove("is-down");
    const onLeave = (event: PointerEvent) => {
      const magnet = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-magnetic]") : null;
      if (!magnet) return;
      if (magnet.contains(event.relatedTarget instanceof Node ? event.relatedTarget : null)) return;
      magnet.style.transition = "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)";
      magnet.style.transform = "none";
      if (pulled === magnet) pulled = null;
    };
    const onExpose = () => {
      flash = 1;
    };
    const onVis = () => {
      if (document.hidden) window.cancelAnimationFrame(raf);
      else start();
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointerout", onLeave);
    window.addEventListener("resize", resize);
    window.addEventListener("wws-expose", onExpose);
    document.addEventListener("visibilitychange", onVis);
    if (reduce) drawWash(performance.now());
    else start();

    return () => {
      alive = false;
      window.cancelAnimationFrame(raf);
      document.body.classList.remove("draft-cursor", "is-hot", "is-down", "on-plate");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointerout", onLeave);
      window.removeEventListener("resize", resize);
      window.removeEventListener("wws-expose", onExpose);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <>
      <canvas id="bg" ref={bgRef} aria-hidden="true" />
      <canvas id="trail" ref={trailRef} aria-hidden="true" />
      <div id="cursor" ref={cursorRef} aria-hidden="true">
        <span className="ring" />
        <span className="dot" />
      </div>
    </>
  );
}

export function Sheet({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="sheet">
      <div className="zones-x" aria-hidden="true">
        {["1", "2", "3", "4", "5", "6"].map((mark) => (
          <span key={mark}>{mark}</span>
        ))}
      </div>
      <div className="zones-y" aria-hidden="true">
        {["a", "b", "c", "d"].map((mark) => (
          <span key={mark}>{mark}</span>
        ))}
      </div>
      <div className="sheet-body">{children}</div>
    </section>
  );
}
