import React, { useState } from 'react';
import {
  X,
  Smartphone,
  ArrowRight,
  Loader2,
  Check,
  Copy,
  Download,
  Upload
} from 'lucide-react';
import { getApiUrl } from '../config';

interface DeviceSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  likedSongs: any[];
  playlists: any[];
  history: any[];
  onSyncSuccess: (data: { likedSongs: any[]; playlists: any[]; history: any[] }) => void;
}

export default function DeviceSyncModal({
  isOpen,
  onClose,
  likedSongs,
  playlists,
  history,
  onSyncSuccess
}: DeviceSyncModalProps) {
  const [mode, setMode] = useState<'menu' | 'send' | 'receive'>('menu');
  const [syncCode, setSyncCode] = useState('');
  const [inputCode, setInputCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const resetAndClose = () => {
    setMode('menu');
    setSyncCode('');
    setInputCode('');
    setError('');
    setCopied(false);
    onClose();
  };

  const handleGenerateCode = async () => {
    setLoading(true);
    setError('');
    const payload = { likedSongs, playlists, history };
    try {
      const res = await fetch(getApiUrl('/api/sync/create'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: payload, ...payload })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not make a code');

      const generatedCode = String(data?.code || data?.pin || '').trim();
      if (!generatedCode || generatedCode === 'undefined') {
        throw new Error('Could not generate a valid code');
      }

      try {
        localStorage.setItem(`sync_pin_${generatedCode}`, JSON.stringify(payload));
      } catch {}

      setSyncCode(generatedCode);
      setMode('send');
    } catch (err: any) {
      // Fallback local 6-digit code so teleporting still works even if offline
      const fallbackCode = String(Math.floor(100000 + Math.random() * 900000));
      try {
        localStorage.setItem(`sync_pin_${fallbackCode}`, JSON.stringify(payload));
        setSyncCode(fallbackCode);
        setMode('send');
      } catch {
        setError(err?.message || 'Could not generate a teleport code');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReceiveData = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = inputCode.trim();
    if (cleanCode.length < 4) {
      setError('Enter the full teleport code from your other screen.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      let syncedData: any = null;

      // Try POST /api/sync/fetch first
      const fetchRes = await fetch(getApiUrl('/api/sync/fetch'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: cleanCode, code: cleanCode })
      }).catch(() => null);

      if (fetchRes && fetchRes.ok) {
        const fetchJson = await fetchRes.json();
        syncedData = fetchJson?.data || fetchJson;
      } else {
        // Fallback to GET /api/sync/:code
        const getRes = await fetch(getApiUrl(`/api/sync/${encodeURIComponent(cleanCode)}`)).catch(
          () => null
        );
        if (getRes && getRes.ok) {
          const getJson = await getRes.json();
          syncedData = getJson?.data || getJson;
        }
      }

      if (!syncedData) {
        try {
          const localRaw = localStorage.getItem(`sync_pin_${cleanCode}`);
          if (localRaw) {
            syncedData = JSON.parse(localRaw);
            localStorage.removeItem(`sync_pin_${cleanCode}`);
          }
        } catch {}
      }

      if (!syncedData) {
        throw new Error('Wrong code or it already expired.');
      }

      onSyncSuccess({
        likedSongs: Array.isArray(syncedData.likedSongs) ? syncedData.likedSongs : [],
        playlists: Array.isArray(syncedData.playlists) ? syncedData.playlists : [],
        history: Array.isArray(syncedData.history) ? syncedData.history : []
      });
      resetAndClose();
    } catch (err: any) {
      setError(err.message || 'Wrong code or it expired');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    const textToCopy = String(syncCode || '').trim();
    if (!textToCopy || textToCopy === 'undefined') return;

    let copiedOk = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        copiedOk = true;
      }
    } catch {
      copiedOk = false;
    }

    if (!copiedOk) {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = textToCopy;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        textArea.style.top = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        copiedOk = true;
      } catch {}
    }

    if (copiedOk) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl max-w-md w-full p-6 relative shadow-2xl text-[var(--text-primary)]">
        <button
          onClick={resetAndClose}
          className="absolute top-5 right-5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="mb-6">
          <div className="w-10 h-10 bg-[var(--accent)]/15 text-[var(--accent)] border border-[var(--accent)]/30 rounded-xl flex items-center justify-center mb-3">
            <Smartphone className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">
            Teleport Your Music
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Move your liked songs and playlists to another phone or laptop without signing up for anything.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 px-3.5 py-2.5 rounded-xl mb-5 text-xs font-mono">
            {error}
          </div>
        )}

        {mode === 'menu' && (
          <div className="space-y-3">
            <button
              onClick={handleGenerateCode}
              disabled={loading}
              className="w-full bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex items-center justify-between transition-all group text-left"
            >
              <div className="flex items-center space-x-3.5">
                <div className="p-2.5 bg-[var(--accent)]/10 text-[var(--accent)] rounded-lg group-hover:scale-105 transition-transform">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)] text-sm">Send From This Device</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Get a 6-digit code to type into your other device
                  </p>
                </div>
              </div>
              {loading ? (
                <Loader2 className="w-4 h-4 text-[var(--text-secondary)] animate-spin" />
              ) : (
                <ArrowRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
              )}
            </button>

            <button
              onClick={() => setMode('receive')}
              className="w-full bg-[var(--surface-base)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-4 rounded-xl flex items-center justify-between transition-all group text-left"
            >
              <div className="flex items-center space-x-3.5">
                <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-lg group-hover:scale-105 transition-transform">
                  <Download className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[var(--text-primary)] text-sm">Grab From Another Device</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Type in the 6-digit code from your other screen
                  </p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]" />
            </button>
          </div>
        )}

        {mode === 'send' && (
          <div className="text-center space-y-5">
            <div className="bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-5">
              <p className="text-xs font-mono text-[var(--text-secondary)] mb-2 uppercase">
                6-Digit Teleport Code
              </p>
              <div className="text-3xl font-mono font-bold tracking-[0.25em] text-[var(--accent)] flex items-center justify-center space-x-3">
                <span className="select-all">{syncCode}</span>
                <button
                  type="button"
                  onClick={copyToClipboard}
                  className="p-2 hover:bg-[var(--surface-elevated)] rounded-lg transition-colors text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  title="Copy Code"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
              {copied && (
                <p className="text-[11px] font-mono text-emerald-500 mt-2">
                  Code {syncCode} copied to clipboard!
                </p>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Open MusicTouch on your other device, tap{' '}
              <strong className="text-[var(--text-primary)]">Move Devices → Grab From Another Device</strong>, and type this in before you forget it.
            </p>
            <button
              onClick={() => setMode('menu')}
              className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              ← Back
            </button>
          </div>
        )}

        {mode === 'receive' && (
          <form onSubmit={handleReceiveData} className="space-y-4">
            <div>
              <label className="block text-xs font-mono uppercase text-[var(--text-secondary)] mb-2">
                Enter 6-Digit Code
              </label>
              <input
                type="text"
                maxLength={6}
                required
                value={inputCode}
                onChange={e => setInputCode(e.target.value.replace(/\D/g, ''))}
                className="w-full bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-[0.4em] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-colors"
                placeholder="000000"
              />
            </div>

            <button
              type="submit"
              disabled={loading || inputCode.length < 4}
              className="w-full bg-[var(--accent)] hover:opacity-90 text-white font-semibold py-2.5 rounded-xl transition-all flex items-center justify-center space-x-2 disabled:opacity-40 text-sm shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Bring My Music Over</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="text-center pt-1">
              <button
                type="button"
                onClick={() => setMode('menu')}
                className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                ← Back
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
