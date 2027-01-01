import { useEffect, useRef } from "react";

const PAD = { left: 190, bottom: 90, top: 10, right: 10 };
const INK = [8, 16, 42];
const LIGHT = [226, 236, 255];
const GOLD = [240, 188, 74];
const RED = [212, 44, 52];
const DARK_GOLD = [122, 78, 14];
const DARK_RED = [110, 12, 24];

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

const hash = (x: number, y: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/**
 * An open Bible printed in four inks, crumbling into grains at one edge.
 * `complete` (0 to 1) is how much of the year has been read: the book
 * gathers itself together as the days are ticked off.
 */
export default function OpenBible({ complete = 0, className }: { complete?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef(-0.5);
  const source = useRef<ImageData | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let frame = 0;
    let cancelled = false;

    const draw = (amount: number) => {
      const src = source.current!;
      const { width: w, height: h, data } = src;
      const W = canvas.width;
      const out = ctx.createImageData(W, canvas.height);
      // A regular dot pattern turns blotchy when the picture is scaled down, so use noise there
      const small = canvas.clientWidth * window.devicePixelRatio < W * 0.95;
      const reach = 0.36 - amount * 0.41;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          if (data[i + 3] < 128) continue;
          // How far this grain sits inside the crumbling lower-left edge
          const loose = reach - (x / w) * 0.75 - (1 - y / h) * 0.3 + (hash(x, y) - 0.5) * 0.42;
          let px = x + PAD.left;
          let py = y + PAD.top;
          if (loose > 0) {
            if (hash(y, x) < loose * 1.7) continue;
            px -= Math.round(loose * 310 * hash(x + 9, y));
            py += Math.round(loose * 160 * (hash(x, y + 5) - 0.25));
          }
          if (px < 0 || py < 0 || px >= W || py >= canvas.height) continue;
          const lit = data[i] / 255 > (small ? 0.15 + hash(x + 3, y + 7) * 0.7 : (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16);
          // The green channel marks what the grain belongs to: paper, gilt edge or ribbon
          const part = data[i + 1];
          const c = part > 200 ? (lit ? RED : DARK_RED) : part > 60 ? (lit ? GOLD : DARK_GOLD) : lit ? LIGHT : INK;
          const o = (py * W + px) * 4;
          out.data[o] = c[0];
          out.data[o + 1] = c[1];
          out.data[o + 2] = c[2];
          out.data[o + 3] = 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    };

    const animate = () => {
      const from = shown.current;
      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const start = performance.now();
      const step = (t: number) => {
        const k = still ? 1 : Math.min(1, Math.max(0, t - start) / 1100);
        shown.current = from + (complete - from) * (1 - Math.pow(1 - k, 3));
        draw(shown.current);
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    };

    if (source.current) {
      animate();
    } else {
      const img = new Image();
      img.onload = () => {
        if (cancelled) return;
        canvas.width = img.width + PAD.left + PAD.right;
        canvas.height = img.height + PAD.top + PAD.bottom;
        ctx.drawImage(img, 0, 0);
        source.current = ctx.getImageData(0, 0, img.width, img.height);
        animate();
      };
      img.src = "/open-bible.png";
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [complete]);

  return <canvas ref={ref} width={820} height={637} aria-hidden className={className} />;
}
