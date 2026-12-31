import { useEffect, useRef } from 'react';

interface VoiceWaveformProps {
  active: boolean;
  tone?: 'cyan' | 'gold';
}

export function VoiceWaveform({ active, tone = 'cyan' }: VoiceWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    const color = tone === 'gold' ? '#d4a853' : '#38bdf8';

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const bars = 28;
      const gap = 3;
      const barWidth = Math.max(2, (w - (bars - 1) * gap) / bars);

      ctx.fillStyle = color;
      for (let i = 0; i < bars; i++) {
        const centerWeight = Math.sin((i / (bars - 1)) * Math.PI);
        const amp = active
          ? 0.25 + Math.abs(Math.sin(phase * 1.4 + i * 0.55)) * 0.72 * centerWeight
          : 0.1 + centerWeight * 0.08;
        const barH = Math.max(3, amp * (h - 6));
        const x = i * (barWidth + gap);
        const y = (h - barH) / 2;
        ctx.globalAlpha = active ? 0.55 + centerWeight * 0.45 : 0.32;
        ctx.fillRect(x, y, barWidth, barH);
      }
      ctx.globalAlpha = 1;

      if (active) {
        phase += 0.12;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [active, tone]);

  return (
    <canvas
      ref={canvasRef}
      width={180}
      height={28}
      className="w-36 h-7 shrink-0"
      aria-hidden="true"
    />
  );
}
