const fs = require('fs');
let code = fs.readFileSync('src/components/SettingsView.tsx', 'utf-8');

// Ensure Shield, Database icons are imported
code = code.replace(
  /import \{ (.*?) \} from 'lucide-react';/,
  "import { Shield, Database, Trash2, ShieldCheck, PieChart, $1 } from 'lucide-react';"
);

// Add state for Privacy Dashboard
const dashboardStates = `
  const [cacheSize, setCacheSize] = React.useState<string>('0 MB');
  const [cachedTracks, setCachedTracks] = React.useState<number>(0);
  const [syncedDevices, setSyncedDevices] = React.useState<number>(1);
  const [analyticsEnabled, setAnalyticsEnabled] = React.useState<boolean>(
    localStorage.getItem('analytics_enabled') !== 'false'
  );

  React.useEffect(() => {
    // Estimate cache usage
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(estimate => {
        if (estimate.usage) {
          setCacheSize((estimate.usage / (1024 * 1024)).toFixed(1) + ' MB');
        }
      });
    }
    
    // Count cached tracks
    if ('caches' in window) {
      caches.open('audio-cache').then(cache => {
        cache.keys().then(keys => {
          setCachedTracks(keys.length);
        });
      });
    }

    // Estimate synced devices based on localStorage
    setSyncedDevices(activeDevices && activeDevices.length > 0 ? activeDevices.length : 1);
  }, [activeDevices]);

  const toggleAnalytics = () => {
    const newState = !analyticsEnabled;
    setAnalyticsEnabled(newState);
    localStorage.setItem('analytics_enabled', newState.toString());
    showToast(newState ? "Anonymous usage analytics enabled" : "Anonymous usage analytics disabled");
  };
`;

code = code.replace(
  /const \[streamingQuality, setStreamingQuality\] = React.useState\(/,
  dashboardStates + '\n  const [streamingQuality, setStreamingQuality] = React.useState('
);

// Add the Privacy Dashboard UI
const dashboardUI = `
        {/* Privacy & Local Data Dashboard */}
        <div className="pt-8 mt-8 border-t border-[var(--border-subtle)]">
          <h3 className="text-[var(--text-primary)] font-bold text-xl flex items-center gap-2 select-none mb-2 tracking-tight">
            <Shield className="w-6 h-6 text-[var(--accent)]" /> 
            Privacy & Data Dashboard
          </h3>
          <p className="text-sm text-[var(--text-muted)] mb-6 leading-relaxed">
            Monitor what is stored on this device and control what data leaves your browser.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <Database className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Local Storage</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{cacheSize}</div>
              <div className="text-xs text-[var(--text-muted)]">IndexedDB & Cache used</div>
            </div>

            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <PieChart className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Cached Tracks</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{cachedTracks}</div>
              <div className="text-xs text-[var(--text-muted)]">Saved for offline playback</div>
            </div>

            <div className="bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex flex-col gap-2">
              <div className="flex items-center gap-2 text-[var(--text-secondary)] mb-1">
                <Smartphone className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Synced Devices</span>
              </div>
              <div className="text-2xl font-black text-[var(--text-primary)]">{syncedDevices}</div>
              <div className="text-xs text-[var(--text-muted)]">Linked via PIN Sync</div>
            </div>
          </div>

          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between bg-[var(--surface-elevated)] p-4 rounded-xl border border-[var(--border-subtle)]">
              <div>
                <h4 className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[var(--accent)]" />
                  Share Anonymous Analytics
                </h4>
                <p className="text-xs text-[var(--text-muted)] mt-1">Help improve the app by sending basic crash reports.</p>
              </div>
              <button 
                onClick={toggleAnalytics}
                className={\`w-12 h-6 rounded-full transition-colors relative \${analyticsEnabled ? 'bg-[var(--accent)]' : 'bg-[var(--surface-raised)] border border-[var(--border-str)]'}\`}
              >
                <div className={\`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform \${analyticsEnabled ? 'left-7' : 'left-1'}\`} />
              </button>
            </div>
          </div>

          {/* Utility deletion shortcut integrated into Privacy */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button 
              onClick={onClearHistory}
              className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center gap-3"
              type="button"
            >
              <div className="w-8 h-8 rounded-full bg-[var(--color-red-500)]/10 flex items-center justify-center shrink-0">
                <Trash2 className="w-4 h-4" />
              </div>
              Clear Listening History
            </button>

            {onClearCache && (
              <button 
                onClick={onClearCache}
                className="w-full text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center gap-3"
                type="button"
              >
                <div className="w-8 h-8 rounded-full bg-[var(--color-red-500)]/10 flex items-center justify-center shrink-0">
                  <Trash2 className="w-4 h-4" />
                </div>
                Clear Offline Audio Cache
              </button>
            )}
            <button 
              onClick={onClearPlaylists}
              className="w-full sm:col-span-2 text-left text-[var(--color-red-400)] hover:text-[var(--color-red-500)] transition text-sm font-bold p-4 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--color-red-500)]/30 hover:bg-[var(--color-red-500)]/5 focus-ring flex items-center justify-center gap-3"
              type="button"
            >
               Clear All Local Playlists
            </button>
          </div>
        </div>
`;

// Find where to inject. We can replace the old "Utility deletion shortcut" with this new unified privacy dashboard.
code = code.replace(
  /\{\/\* Utility deletion shortcut \*\/\}.*?(?=\{\/\* MY ACTIVITY SECTION \*\/\})/s,
  dashboardUI + '\n\n'
);

fs.writeFileSync('src/components/SettingsView.tsx', code);
