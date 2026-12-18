import React, { useEffect, useMemo, useRef } from 'react';
import { layoutBitmapText } from '../data/glyphs';

interface PixelBitmapTextProps {
  text: string;
  cellSize?: number;
  color?: string;
  bold?: boolean;
  fluid?: boolean;
  jitterOnHover?: boolean;
  motionOn?: boolean;
  className?: string;
  ariaHidden?: boolean;
}

export const PixelBitmapText: React.FC<PixelBitmapTextProps> = ({
  text,
  cellSize = 3,
  color = 'currentColor',
  bold = false,
  fluid = false,
  jitterOnHover = false,
  motionOn = true,
  className = '',
  ariaHidden = true,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const layout = useMemo(() => layoutBitmapText(text, bold), [text, bold]);
  const vbW = layout.cols * 5;
  const vbH = layout.rows * 4;

  const handleMouseEnter = () => {
    if (!jitterOnHover || !motionOn || !svgRef.current) return;
    const rects = Array.from(svgRef.current.querySelectorAll('rect'));
    const dirs = [
      [5, 0],
      [-5, 0],
      [0, 4],
      [0, -4],
      [5, 4],
      [-5, -4],
    ];

    if (timerRef.current) window.clearInterval(timerRef.current);
    let step = 0;

    const tick = () => {
      step += 1;
      if (step >= 3) {
        rects.forEach((r) => {
          r.setAttribute('x', String(Number(r.dataset.gx) * 5));
          r.setAttribute('y', String(Number(r.dataset.gy) * 4));
        });
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return;
      }
      rects.forEach((r) => {
        const bx = Number(r.dataset.gx) * 5;
        const by = Number(r.dataset.gy) * 4;
        const d = dirs[Math.floor(Math.random() * dirs.length)];
        r.setAttribute('x', String(bx + d[0]));
        r.setAttribute('y', String(by + d[1]));
      });
    };

    tick();
    timerRef.current = window.setInterval(tick, 65);
  };

  return (
    <svg
      ref={svgRef}
      onMouseEnter={handleMouseEnter}
      className={className}
      viewBox={`0 0 ${vbW} ${vbH}`}
      width={fluid ? '100%' : Math.round(layout.cols * cellSize * 1.25)}
      height={fluid ? undefined : Math.round(layout.rows * cellSize)}
      shapeRendering="crispEdges"
      fill={color}
      aria-hidden={ariaHidden}
    >
      {layout.cells.map((c, idx) => (
        <rect
          key={idx}
          data-gx={c.x}
          data-gy={c.y}
          x={c.x * 5}
          y={c.y * 4}
          width={5}
          height={4}
        />
      ))}
    </svg>
  );
};
