"use client";

import { useEffect, useRef } from "react";

/**
 * A pixel grid that lights up under the pointer / touch and fades behind it,
 * leaving a glowing trail. Sits behind the welcome gate as a living backdrop.
 * Cheap: one canvas, a per-cell energy buffer, decay + a few idle sparkles.
 */
export default function PixelField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Theme colours (teal → amber), read from the site tokens with fallbacks.
    const css = getComputedStyle(document.documentElement);
    const accent = css.getPropertyValue("--accent").trim() || "#00b2bc";
    const accent2 = css.getPropertyValue("--accent-2").trim() || "#ffba08";
    const rgb = (c: string): [number, number, number] => {
      const el = document.createElement("canvas").getContext("2d")!;
      el.fillStyle = c;
      const m = el.fillStyle.match(/#([0-9a-f]{6})/i);
      if (m) {
        const n = parseInt(m[1], 16);
        return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      }
      return [0, 178, 188];
    };
    const A = rgb(accent);
    const B = rgb(accent2);

    const GAP = 3; // space between pixels
    let CELL = 24; // pixel size (+gap); tuned per width in resize()
    let cols = 0;
    let rows = 0;
    let energy = new Float32Array(0);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;

    const pointer = { x: -999, y: -999, px: -999, py: -999, active: false };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      w = rect.width;
      h = rect.height;
      CELL = w < 640 ? 20 : 26;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / CELL) + 1;
      rows = Math.ceil(h / CELL) + 1;
      energy = new Float32Array(cols * rows);
    };
    resize();

    // Deposit energy in a soft radius around (x, y), and along the segment from
    // the previous point so fast moves still paint a continuous trail.
    const splat = (x: number, y: number, strength: number) => {
      const r = 2.4; // radius in cells
      const cx = x / CELL;
      const cy = y / CELL;
      const minX = Math.max(0, Math.floor(cx - r));
      const maxX = Math.min(cols - 1, Math.ceil(cx + r));
      const minY = Math.max(0, Math.floor(cy - r));
      const maxY = Math.min(rows - 1, Math.ceil(cy + r));
      for (let gy = minY; gy <= maxY; gy++) {
        for (let gx = minX; gx <= maxX; gx++) {
          const d = Math.hypot(gx - cx, gy - cy);
          if (d > r) continue;
          const add = (1 - d / r) * strength;
          const i = gy * cols + gx;
          energy[i] = Math.min(1, energy[i] + add);
        }
      }
    };

    const move = (x: number, y: number) => {
      pointer.x = x;
      pointer.y = y;
      if (!pointer.active) {
        pointer.px = x;
        pointer.py = y;
        pointer.active = true;
      }
    };
    const onMouse = (e: MouseEvent) => {
      const r = canvas.getBoundingClientRect();
      move(e.clientX - r.left, e.clientY - r.top);
    };
    const onTouch = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      const r = canvas.getBoundingClientRect();
      move(t.clientX - r.left, t.clientY - r.top);
    };
    const onLeave = () => {
      pointer.active = false;
      pointer.x = -999;
      pointer.y = -999;
    };

    window.addEventListener("mousemove", onMouse, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("mouseout", onLeave, { passive: true });
    window.addEventListener("resize", resize);

    let raf = 0;
    let t = 0;
    const decay = reduced ? 0.8 : 0.9;

    const frame = () => {
      t += 1;

      // paint the trail between the last and current pointer positions
      if (pointer.active && !reduced) {
        const dx = pointer.x - pointer.px;
        const dy = pointer.y - pointer.py;
        const dist = Math.hypot(dx, dy);
        const steps = Math.max(1, Math.floor(dist / (CELL * 0.5)));
        for (let s = 0; s <= steps; s++) {
          splat(pointer.px + (dx * s) / steps, pointer.py + (dy * s) / steps, 0.5);
        }
        pointer.px = pointer.x;
        pointer.py = pointer.y;
      }

      // occasional idle sparkle so the field is alive without input
      if (!reduced && t % 7 === 0) {
        const gx = (Math.random() * cols) | 0;
        const gy = (Math.random() * rows) | 0;
        energy[gy * cols + gx] = Math.min(1, energy[gy * cols + gx] + Math.random() * 0.5);
      }

      ctx.clearRect(0, 0, w, h);
      const size = CELL - GAP;
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const i = gy * cols + gx;
          let e = energy[i];
          if (e > 0.004) energy[i] = e *= decay;
          // base faint pixel + energised glow
          const px = gx * CELL;
          const py = gy * CELL;
          if (e > 0.02) {
            // blend teal → amber as energy rises
            const r = Math.round(A[0] + (B[0] - A[0]) * e);
            const g = Math.round(A[1] + (B[1] - A[1]) * e);
            const b = Math.round(A[2] + (B[2] - A[2]) * e);
            ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(0.9, 0.12 + e)})`;
            ctx.fillRect(px, py, size, size);
          } else {
            ctx.fillStyle = "rgba(203,216,240,0.035)";
            ctx.fillRect(px, py, size, size);
          }
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("mousemove", onMouse);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("mouseout", onLeave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden />;
}
