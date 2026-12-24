import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className={`app-btn app-btn-teal rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
          compact ? 'min-h-[44px] px-3.5 text-xs' : 'min-h-[48px] px-5 text-sm'
        }`}
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className={`app-btn app-btn-glass rounded-2xl font-bold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap ${
            compact ? 'min-h-[44px] px-3.5 text-xs' : 'min-h-[48px] px-4 text-sm'
          }`}
        >
          <Share className="w-4 h-4 text-teal-300" />
          Add to Home
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-5">
            <div className="app-sheet rounded-3xl w-full max-w-xs p-6 flex flex-col gap-4 text-center">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-bold text-white">Install on iPhone</h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="app-btn app-btn-glass w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-sky-100/90 leading-relaxed text-left">
                1. Tap the <strong>Share</strong> button in Safari.
                <br />
                2. Choose <strong>Add to Home Screen</strong>.
                <br />
                3. Launch <strong>Gravbit</strong> full-screen anytime!
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="app-btn app-btn-teal min-h-[46px] rounded-2xl text-sm font-bold cursor-pointer"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
