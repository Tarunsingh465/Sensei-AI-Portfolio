import React, { useEffect, useState } from 'react';
import { getPerformanceTier } from '../utils/performanceTier';

interface ShojiCurtainProps {
  /** Incremented whenever the Torii gate completes or on fresh entrance */
  triggerKey: number;
  motionOn: boolean;
  isDark: boolean;
  onSettled?: () => void;
}

/**
 * Translucent frosted-washi Shoji screen unveil right after the Torii gate opens.
 * Two architectural lattice panels part horizontally with a luminous Kintsugi center seam,
 * never blocking user clicks once opening starts and unmounting cleanly after completion.
 */
export const ShojiCurtain: React.FC<ShojiCurtainProps> = ({
  triggerKey,
  motionOn,
  isDark,
  onSettled,
}) => {
  const [phase, setPhase] = useState<'idle' | 'closed' | 'opening' | 'done'>(() =>
    motionOn && triggerKey > 0 ? 'closed' : 'done'
  );

  useEffect(() => {
    if (!motionOn || triggerKey <= 0) {
      setPhase('done');
      onSettled?.();
      return;
    }

    setPhase('closed');
    const raf1 = window.requestAnimationFrame(() => {
      const raf2 = window.requestAnimationFrame(() => {
        setPhase('opening');
      });
      return () => window.cancelAnimationFrame(raf2);
    });

    const settleTimer = window.setTimeout(() => {
      onSettled?.();
    }, 340);

    const unmountTimer = window.setTimeout(() => {
      setPhase('done');
    }, 1050);

    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(settleTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [triggerKey, motionOn, onSettled]);

  if (phase === 'done' || phase === 'idle') return null;

  const isOpen = phase === 'opening';
  const perfTier = getPerformanceTier();
  const panelBlur = perfTier === 'lite' ? 'none' : perfTier === 'balanced' ? 'blur(6px)' : 'blur(12px)';

  const panelBg = isDark
    ? 'linear-gradient(135deg, rgba(11, 16, 32, 0.96) 0%, rgba(19, 28, 51, 0.94) 55%, rgba(25, 36, 66, 0.92) 100%)'
    : 'linear-gradient(135deg, rgba(255, 246, 251, 0.97) 0%, rgba(255, 238, 248, 0.95) 55%, rgba(252, 228, 244, 0.93) 100%)';

  const latticeColor = isDark
    ? 'rgba(255, 154, 213, 0.14)'
    : 'rgba(184, 46, 150, 0.14)';

  const frameBorder = isDark
    ? 'rgba(255, 154, 213, 0.42)'
    : 'rgba(184, 46, 150, 0.34)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[140] overflow-hidden"
    >
      {/* Left Shoji Lattice Panel */}
      <div
        className="absolute inset-y-0 left-0 w-1/2 will-change-transform"
        style={{
          background: panelBg,
          backdropFilter: panelBlur,
          WebkitBackdropFilter: panelBlur,
          borderRight: `1.5px solid ${frameBorder}`,
          transform: isOpen ? 'translate3d(-104%, 0, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 880ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className="h-full w-full"
          style={{
            backgroundImage: `linear-gradient(to right, ${latticeColor} 1px, transparent 1px), linear-gradient(to bottom, ${latticeColor} 1px, transparent 1px)`,
            backgroundSize: '84px 68px',
          }}
        />
        {/* Subtle vertical timber stile on inner edge */}
        <div
          className="absolute inset-y-0 right-2.5 w-[1px]"
          style={{ backgroundColor: frameBorder, opacity: 0.6 }}
        />
      </div>

      {/* Right Shoji Lattice Panel */}
      <div
        className="absolute inset-y-0 right-0 w-1/2 will-change-transform"
        style={{
          background: panelBg,
          backdropFilter: panelBlur,
          WebkitBackdropFilter: panelBlur,
          borderLeft: `1.5px solid ${frameBorder}`,
          transform: isOpen ? 'translate3d(104%, 0, 0)' : 'translate3d(0, 0, 0)',
          transition: 'transform 880ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <div
          className="h-full w-full"
          style={{
            backgroundImage: `linear-gradient(to left, ${latticeColor} 1px, transparent 1px), linear-gradient(to bottom, ${latticeColor} 1px, transparent 1px)`,
            backgroundSize: '84px 68px',
          }}
        />
        <div
          className="absolute inset-y-0 left-2.5 w-[1px]"
          style={{ backgroundColor: frameBorder, opacity: 0.6 }}
        />
      </div>

      {/* Luminous Kintsugi center seam bloom that dissolves as panels part */}
      <div
        className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, transparent 5%, #FF9AD5 35%, #FBBF24 50%, #FF9AD5 65%, transparent 95%)'
            : 'linear-gradient(180deg, transparent 5%, #B82E96 35%, #D97706 50%, #B82E96 65%, transparent 95%)',
          boxShadow: isDark
            ? '0 0 24px rgba(255, 154, 213, 0.8), 0 0 48px rgba(251, 191, 36, 0.35)'
            : '0 0 18px rgba(184, 46, 150, 0.5)',
          opacity: isOpen ? 0 : 1,
          transform: isOpen ? 'scaleY(1.06)' : 'scaleY(0.88)',
          transition: 'opacity 420ms ease-out, transform 520ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </div>
  );
};
