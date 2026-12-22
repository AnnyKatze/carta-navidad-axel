import { useMemo } from 'react';

export function Snowfall({ enabled = true }) {
  const flakes = useMemo(() => {
    return Array.from({ length: 34 }, (_, i) => {
      const size = 2.5 + ((i * 7) % 5);
      const left = ((i * 29 + 11) % 100);
      const duration = 9 + ((i * 5) % 10);
      const delay = -((i * 3.7) % 14);
      const opacity = 0.22 + ((i * 13) % 45) / 100;
      const drift = (i % 2 === 0 ? 1 : -1) * (14 + (i % 22));
      return { id: i, size, left, duration, delay, opacity, drift };
    });
  }, []);

  if (!enabled) return null;

  return (
    <div className="snow-layer" aria-hidden="true">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="snowflake"
          style={{
            width: `${f.size}px`,
            height: `${f.size}px`,
            left: `${f.left}%`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
