'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { usePathname } from 'next/navigation';

type Piece = {
  id: number;
  left: number;
  delay: number;
  duration: number;
  rotation: number;
  hue: number;
  width: number;
  height: number;
  drift: number;
  sway: number;
};

// Deterministic pattern so visuals stay stable between server/client renders.
const gradientHues = [263, 243, 213, 289, 198];

const buildPieces = () =>
  Array.from({ length: 84 }).map((_, idx) => {
    const base = 6 + (idx % 5);
    const width = base + 2;
    const height = base + 2;

    // Celebration burst: ~6.0-8.6s
    const duration = 6000 + ((idx * 73) % 2600);

    // Deterministic shuffled launch order to avoid a left->right diagonal wave.
    const launchOrder = (idx * 37) % 84;

    return {
      id: idx,
      left: ((idx * 53) % 100) + ((idx % 10) * 0.1),
      // Progressive stagger, but independent from horizontal position.
      delay: launchOrder * 24,
      duration,
      rotation: idx % 2 === 0 ? 220 : -220,
      hue: gradientHues[idx % gradientHues.length],
      width,
      height,
      drift: 24 + ((idx * 29) % 52),
      sway: 7 + ((idx * 11) % 12),
    };
  });

export function WelcomeConfetti() {
  const pathname = usePathname();
  const [show, setShow] = useState(false);
  const [pieces, setPieces] = useState<Piece[]>(buildPieces);

  // Re-trigger on route change (for client-side navigation back to dashboard).
  useEffect(() => {
    setPieces(buildPieces());
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 11200);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!show) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
      <style>{`
        @keyframes confetti-fall {
          0% { transform: translate3d(0, -12vh, 0) rotate(0deg); opacity: 0; }
          6% { opacity: 1; }
          20% { transform: translate3d(calc((var(--drift) * 0.2) + var(--sway)), 20vh, 0) rotate(calc(var(--rotate) * 0.2)); opacity: 1; }
          40% { transform: translate3d(calc((var(--drift) * 0.4) - var(--sway)), 42vh, 0) rotate(calc(var(--rotate) * 0.42)); opacity: 1; }
          62% { transform: translate3d(calc((var(--drift) * 0.62) + var(--sway)), 66vh, 0) rotate(calc(var(--rotate) * 0.62)); opacity: 1; }
          82% { transform: translate3d(calc((var(--drift) * 0.82) - var(--sway)), 88vh, 0) rotate(calc(var(--rotate) * 0.82)); opacity: 1; }
          100% { transform: translate3d(var(--drift), 115vh, 0) rotate(var(--rotate)); opacity: 0; }
        }

        @keyframes confetti-sparkle {
          0%, 100% { filter: brightness(1); }
          50% { filter: brightness(1.25); }
        }
      `}</style>
      {pieces.map((piece) => (
        <span
          key={piece.id}
          className="absolute top-0 block rounded-full"
          style={
            {
              left: `${piece.left}%`,
              backgroundColor: `hsl(${piece.hue}deg 88% 60%)`,
              height: `${piece.height}px`,
              width: `${piece.width}px`,
              opacity: 0,
              animation: `confetti-fall ${piece.duration}ms linear ${piece.delay}ms, confetti-sparkle 1400ms ease-in-out ${piece.delay}ms 3`,
              animationFillMode: 'backwards, none',
              '--rotate': `${piece.rotation}deg`,
              '--drift': `${piece.drift}px`,
              '--sway': `${piece.sway}px`,
              boxShadow: '0 0 10px rgba(255,255,255,0.25)',
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
