import React, { useRef } from 'react';

interface CursorGlowProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Accent RGB triplet or CSS color for radial spotlight (default warm sakura) */
  glowColor?: string;
  /** Spotlight radius in px */
  radius?: number;
  children: React.ReactNode;
}

/**
 * Lightweight, zero-re-render pointer-reactive radial spotlight surface.
 * Updates CSS custom properties directly on the element ref on mouse move,
 * and stays cleanly dormant on touch devices and when FX motion is disabled.
 */
export const CursorGlow: React.FC<CursorGlowProps> = ({
  glowColor,
  radius = 380,
  className = '',
  style,
  onPointerMove,
  onPointerLeave,
  children,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && ref.current) {
      const rect = ref.current.getBoundingClientRect();
      ref.current.style.setProperty('--gx', `${e.clientX - rect.left}px`);
      ref.current.style.setProperty('--gy', `${e.clientY - rect.top}px`);
      ref.current.style.setProperty('--glow-opacity', '1');
    }
    onPointerMove?.(e);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    if (ref.current) {
      ref.current.style.setProperty('--glow-opacity', '0');
    }
    onPointerLeave?.(e);
  };

  return (
    <div
      ref={ref}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`cursor-glow-surface relative ${className}`}
      style={
        {
          '--glow-radius': `${radius}px`,
          ...(glowColor ? { '--glow-accent': glowColor } : {}),
          ...style,
        } as React.CSSProperties
      }
      {...rest}
    >
      {children}
    </div>
  );
};
