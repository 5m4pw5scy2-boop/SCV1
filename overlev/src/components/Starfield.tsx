import { useEffect, useRef } from 'react';

const WARP_EVENT = 'fermi:warp';

/** Ett kort "hopp" genom stjärnorna, till exempel mellan två frågor. */
export function warp(): void {
  window.dispatchEvent(new Event(WARP_EVENT));
}

interface Star {
  /** Läge i rymden. Skärmläget är mitten + x/z, så små z ligger nära och rör sig snabbast. */
  x: number;
  y: number;
  z: number;
  /** Blinkhastighet (radianer per sekund) och fas. */
  tw: number;
  ph: number;
  blue: boolean;
}

interface Shooting {
  x: number;
  y: number;
  dx: number;
  dy: number;
  start: number;
}

/** Normal drift (z per sekund), så långsam att himlen nästan står still. */
const DRIFT = 0.004;
/** Toppfart under ett hopp. */
const WARP_SPEED = 1.15;
const WARP_MS = 240;
const SHOOT_MS = 900;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Stjärnhimmel på en canvas bakom allt innehåll. Stjärnorna blinkar långsamt,
 * ibland far ett stjärnfall förbi, och warp() ger ett kort hopp framåt.
 * Med "minska rörelse" ritas en stilla himmel.
 */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let raf = 0;
    let last = performance.now();
    let boost = 0;
    let warpUntil = 0;
    let shooting: Shooting | null = null;
    let nextShoot = last + rand(6000, 12000);

    const place = (z: number): Star => ({
      x: (Math.random() * w - w / 2) * z,
      y: (Math.random() * h - h / 2) * z,
      z,
      tw: rand(0.4, 1.6),
      ph: rand(0, Math.PI * 2),
      blue: Math.random() < 0.16,
    });

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(460, Math.round((w * h) / 2300));
      stars = Array.from({ length: count }, () => place(rand(0.12, 1)));
    };

    const draw = (now: number, dt: number) => {
      const target = now < warpUntil ? WARP_SPEED : 0;
      // Snabb uppväxling och mjuk inbromsning.
      boost += (target - boost) * Math.min(1, dt * (target > boost ? 14 : 3.2));
      const speed = DRIFT + boost;
      const cx = w / 2;
      const cy = h / 2;
      const t = now / 1000;
      const streak = boost > 0.04;

      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const prevZ = s.z;
        s.z -= speed * dt;
        let px = cx + s.x / s.z;
        let py = cy + s.y / s.z;
        if (s.z <= 0.02 || px < -20 || px > w + 20 || py < -20 || py > h + 20) {
          stars[i] = place(1);
          continue;
        }
        const near = 1 - s.z;
        const twinkle = 0.55 + 0.45 * Math.sin(t * s.tw + s.ph);
        const alpha = Math.min(1, (0.25 + 0.75 * near) * (streak ? 1 : twinkle));
        const size = 0.35 + near * 1.45;
        const rgb = s.blue ? '157,187,255' : '238,242,255';
        if (streak) {
          // Streck från där stjärnan var en stund sedan.
          const back = Math.min(1, prevZ + speed * 0.06);
          ctx.strokeStyle = `rgba(${rgb},${alpha})`;
          ctx.lineWidth = size;
          ctx.beginPath();
          ctx.moveTo(cx + s.x / back, cy + s.y / back);
          ctx.lineTo(px, py);
          ctx.stroke();
        } else {
          px = Math.round(px * 2) / 2;
          py = Math.round(py * 2) / 2;
          ctx.fillStyle = `rgba(${rgb},${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!shooting && now > nextShoot && !streak) {
        const angle = rand(0.35, 0.6);
        const dir = Math.random() < 0.5 ? 1 : -1;
        shooting = {
          x: rand(w * 0.15, w * 0.85),
          y: rand(0, h * 0.35),
          dx: Math.cos(angle) * dir,
          dy: Math.sin(angle),
          start: now,
        };
        nextShoot = now + rand(14000, 26000);
      }
      if (shooting) {
        const p = (now - shooting.start) / SHOOT_MS;
        if (p >= 1) {
          shooting = null;
        } else {
          const dist = Math.min(w, h) * 0.55 * p;
          const len = 110 * Math.sin(Math.PI * p);
          const hx = shooting.x + shooting.dx * dist;
          const hy = shooting.y + shooting.dy * dist;
          const g = ctx.createLinearGradient(hx, hy, hx - shooting.dx * len, hy - shooting.dy * len);
          g.addColorStop(0, `rgba(238,242,255,${0.85 * (1 - p)})`);
          g.addColorStop(1, 'rgba(238,242,255,0)');
          ctx.strokeStyle = g;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(hx - shooting.dx * len, hy - shooting.dy * len);
          ctx.stroke();
        }
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      draw(now, dt);
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      cancelAnimationFrame(raf);
      if (reduce.matches) {
        boost = 0;
        draw(0, 0);
        return;
      }
      if (document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    const onWarp = () => {
      if (reduce.matches) return;
      warpUntil = performance.now() + WARP_MS;
    };
    const onResize = () => {
      resize();
      if (reduce.matches) draw(0, 0);
    };

    resize();
    start();
    window.addEventListener('resize', onResize);
    window.addEventListener(WARP_EVENT, onWarp);
    document.addEventListener('visibilitychange', start);
    reduce.addEventListener('change', start);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener(WARP_EVENT, onWarp);
      document.removeEventListener('visibilitychange', start);
      reduce.removeEventListener('change', start);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      style={{
        background:
          'radial-gradient(90% 55% at 50% -8%, rgb(79 140 255 / 0.13), transparent 70%), radial-gradient(60% 40% at 85% 110%, rgb(70 227 183 / 0.05), transparent 70%), #000',
      }}
    />
  );
}
