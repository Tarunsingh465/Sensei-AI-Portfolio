import React, { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install Tarun AI portfolio app for offline access"
        className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] ${className}`}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M5 20h14" />
        </svg>
        <span>{compact ? 'Install' : 'Install App'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label="Install on iPhone or iPad"
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--sodium-soft)] px-3 py-1.5 font-ui text-xs font-semibold text-[var(--ink)] whitespace-nowrap shrink-0 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--sakura)] hover:bg-[var(--sakura)] hover:text-[#0B1020] ${className}`}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
          </svg>
          <span>{compact ? 'Install' : 'Install App'}</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-pwa-title"
            onClick={() => setShowIOSGuide(false)}
            className="fixed inset-0 z-[180] flex items-center justify-center bg-[#070B17]/75 p-4 backdrop-blur-xs"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border-2 border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-[6px_6px_0_var(--sakura)]"
            >
              <p className="font-mono-num text-xs font-bold text-[var(--rose)]">
                OFFLINE PORTFOLIO APP · FREE
              </p>
              <h3
                id="ios-pwa-title"
                className="font-display mt-1 text-lg font-semibold tracking-[-0.015em] text-[var(--ink)]"
              >
                Install on iPhone / iPad
              </h3>
              <ol className="mt-3 space-y-2 text-sm text-[var(--ink-muted)]">
                <li>
                  1. Tap the <strong className="text-[var(--ink)]">Share</strong> button in Safari&apos;s toolbar.
                </li>
                <li>
                  2. Scroll down and tap{' '}
                  <strong className="text-[var(--ink)]">Add to Home Screen</strong>.
                </li>
                <li>
                  3. Open anytime — Tarun&apos;s portfolio and Resume PDF stay cached offline.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="btn-primary btn-sm mt-5 w-full"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-4 z-[85] flex items-center gap-2 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface-dark)] px-3.5 py-2 text-xs font-semibold text-[#F6F2F8] shadow-lg lg:bottom-5"
    >
      <span className="h-2 w-2 rounded-full bg-[#FBBF24]" aria-hidden="true" />
      <span>Offline Mode — Portfolio &amp; Resume cached</span>
    </div>
  );
};
