import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

/**
 * KeystrokeFX: confetti burst on every correct key (ported from STARROAD K-Pop Typing, same owner).
 * One canvas, no DOM nodes per particle, loop stops when idle, and nothing is drawn when the user prefers reduced motion.
 */

export interface KeystrokeFXHandle {
  /** 화면 좌표(x, y)에서 파티클을 터뜨린다. power 가 클수록 크고 멀리 퍼진다. */
  burst: (x: number, y: number, power?: number) => void;
  /** 곡 완주 등 큰 순간용 — 화면 상단을 가로질러 연속으로 터뜨린다. */
  finale: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
  shape: 'dot' | 'bar';
  spin: number;
}

interface Props {
  /** 아티스트 응원봉 컬러. 파티클 팔레트의 중심색으로 섞인다. */
  themeColor?: string;
}

// Pop palette that sits on the butter/amber look (the charcoal keycaps stay neutral; colour only appears on a hit).
const BASE_PALETTE = ['#f59e0b', '#ec4899', '#7c5cff', '#22d3ee', '#fde047', '#18181b'];

export const KeystrokeFX = forwardRef<KeystrokeFXHandle, Props>(({ themeColor }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  // 아티스트 색을 팔레트 앞에 끼워 넣어 등장 확률을 높인다.
  const paletteRef = useRef<string[]>(BASE_PALETTE);
  useEffect(() => {
    paletteRef.current = themeColor ? [themeColor, themeColor, ...BASE_PALETTE] : BASE_PALETTE;
  }, [themeColor]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotionRef.current = mq.matches;
    const onChange = () => {
      reducedMotionRef.current = mq.matches;
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // 캔버스를 화면 크기(+DPR)에 맞춘다.
  useEffect(() => {
    const resize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  const tick = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const list = particlesRef.current;
    for (let i = list.length - 1; i >= 0; i--) {
      const p = list[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.16; // 중력
      p.vx *= 0.99; // 공기 저항
      p.life -= p.decay;
      p.spin += 0.2;

      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;

      if (p.shape === 'bar') {
        // 짧은 막대 — 응원봉/색종이 조각 느낌
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.spin);
        ctx.fillRect(-p.size * 0.4, -p.size * 1.6, p.size * 0.8, p.size * 3.2);
        ctx.restore();
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    if (list.length > 0) {
      rafRef.current = requestAnimationFrame(tick);
    } else {
      rafRef.current = null; // 유휴 상태에서 루프 정지
    }
  };

  const ensureLoop = () => {
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  };

  const spawn = (x: number, y: number, count: number, power: number) => {
    const palette = paletteRef.current;
    const list = particlesRef.current;
    // 상한을 둬서 연타로 파티클이 무한히 쌓이지 않게 한다.
    if (list.length > 600) return;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (Math.random() * 2.6 + 1.2) * power;
      list.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.2, // 살짝 위로 솟게
        life: 1,
        decay: 0.016 + Math.random() * 0.014,
        size: Math.random() * 2.2 + 1.4,
        color: palette[(Math.random() * palette.length) | 0],
        shape: Math.random() < 0.35 ? 'bar' : 'dot',
        spin: Math.random() * Math.PI,
      });
    }
    ensureLoop();
  };

  useImperativeHandle(ref, () => ({
    burst: (x: number, y: number, power = 1) => {
      if (reducedMotionRef.current) return;
      const count = Math.round(10 + 14 * Math.min(power, 3));
      spawn(x, y, count, power);
    },
    finale: () => {
      if (reducedMotionRef.current) return;
      let shots = 0;
      const fire = () => {
        const x = window.innerWidth * (0.15 + Math.random() * 0.7);
        const y = window.innerHeight * (0.25 + Math.random() * 0.25);
        spawn(x, y, 34, 2.6);
        if (++shots < 7) setTimeout(fire, 110);
      };
      fire();
    },
  }));

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 45 }}
    />
  );
});

KeystrokeFX.displayName = 'KeystrokeFX';

/** Mount this on a result card: fires the big burst once. */
export function FinaleFX({ when = true }: { when?: boolean }) {
  const ref = useRef<KeystrokeFXHandle>(null);
  useEffect(() => {
    if (when) ref.current?.finale();
  }, [when]);
  return <KeystrokeFX ref={ref} />;
}
