import { useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return (
      <p className="text-xs text-emerald-200/70 m-0">
        Als App installiert — funktioniert auch komplett offline.
      </p>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="w-full flex items-center justify-center gap-2 font-semibold"
        style={{
          background: 'var(--brass)',
          borderColor: 'var(--brass)',
          color: '#22190a',
        }}
      >
        <Download className="w-4 h-4" />
        App installieren (Offline-Modus)
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full flex items-center justify-center gap-2"
        >
          <Share className="w-4 h-4" />
          Auf iPhone / iPad installieren
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl border border-amber-200/25 bg-[#0f2b26] p-6 shadow-2xl text-[#f6ecd6]">
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="text-lg font-semibold m-0 text-[#e0b96f]">
                  Zum Home-Bildschirm hinzufügen
                </h3>
                <button
                  type="button"
                  aria-label="Schließen"
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1.5 min-h-0 border-0 bg-transparent text-[#b4c7bd] hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="text-sm text-[#d4e0d9] space-y-2.5 pl-4 m-0 mb-5 list-decimal">
                <li>
                  Tippe unten in Safari auf das Symbol <strong>Teilen</strong>.
                </li>
                <li>
                  Scrolle nach unten und wähle <strong>Zum Home-Bildschirm</strong>.
                </li>
                <li>
                  Tippe oben rechts auf <strong>Hinzufügen</strong>. Danach läuft das Stimmgerät
                  auch ohne Internetverbindung.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full font-semibold"
                style={{
                  background: 'var(--ivory)',
                  color: '#17342e',
                  borderColor: 'var(--ivory)',
                }}
              >
                Verstanden
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <p className="text-xs text-emerald-200/70 m-0">
      Offline-fähig: Du kannst diese App über das Browser-Menü zum Home-Bildschirm hinzufügen.
    </p>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 rounded-full border border-amber-300/40 bg-[#1e160a]/95 px-3.5 py-1.5 text-xs font-medium text-amber-200 shadow-lg backdrop-blur-md"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline-Modus aktiv</span>
    </div>
  );
}
