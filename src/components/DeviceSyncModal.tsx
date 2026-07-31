import React, { useState, useEffect, useRef } from 'react';
import { Smartphone, RefreshCw, Check, AlertCircle, Key, ArrowRight, X, Copy, FileText, Download } from 'lucide-react';

interface DeviceSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile?: { username?: string; pin?: string } | null;
  onSyncComplete: (syncedData: any) => void;
  showToast: (msg: string) => void;
  getLocalStateData: () => any;
}

export function DeviceSyncModal({
  isOpen,
  onClose,
  userProfile,
  onSyncComplete,
  showToast,
  getLocalStateData,
}: DeviceSyncModalProps) {
  const [mode, setMode] = useState<'host' | 'client' | 'json'>('host');
  const [syncPin, setSyncPin] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Client mode pin input
  const [inputPin, setInputPin] = useState('');
  const activePinRef = useRef<string | null>(null);

  // JSON Mode State
  const [jsonExportString, setJsonExportString] = useState('');
  const [jsonImportInput, setJsonImportInput] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  // Initialize JSON Export string when opening JSON tab
  useEffect(() => {
    if (isOpen && mode === 'json') {
      try {
        const state = getLocalStateData();
        setJsonExportString(JSON.stringify(state, null, 2));
      } catch {
        setJsonExportString('');
      }
    }
  }, [isOpen, mode]);

  // When Host mode opens, automatically create sync PIN session
  useEffect(() => {
    if (!isOpen) return;

    if (mode === 'host') {
      let isMounted = true;
      setLoading(true);
      setError(null);

      const stateData = getLocalStateData();

      fetch('/api/sync/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: stateData }),
      })
        .then((res) => {
          if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
            return res.json();
          }
          return {} as any;
        })
        .then((data) => {
          if (!isMounted) return;
          if (data.pin) {
            setSyncPin(data.pin);
            activePinRef.current = data.pin;
          } else {
            setError('Failed to generate Sync PIN.');
          }
          setLoading(false);
        })
        .catch(() => {
          if (isMounted) {
            setError('Network error initializing Sync Mode.');
            setLoading(false);
          }
        });

      return () => {
        isMounted = false;
        if (activePinRef.current) {
          const pinToDeactivate = activePinRef.current;
          activePinRef.current = null;
          fetch('/api/sync/deactivate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin: pinToDeactivate }),
          }).catch(() => {});
        }
      };
    }
  }, [isOpen, mode]);

  const handleClose = () => {
    if (activePinRef.current) {
      fetch('/api/sync/deactivate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: activePinRef.current }),
      }).catch(() => {});
      activePinRef.current = null;
      setSyncPin(null);
    }
    onClose();
  };

  const handleFetchSyncData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inputPin.length !== 4) {
      setError('Please enter a 4-digit PIN.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/sync/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: inputPin }),
      });

      if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Sync session not found or deactivated.');
      }
      const data = await res.json();
      if (!data.data) {
        throw new Error(data.error || 'Sync session not found or deactivated.');
      }

      onSyncComplete(data.data);
      showToast('Device synced successfully!');

      fetch('/api/sync/deactivate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: inputPin }),
      }).catch(() => {});

      handleClose();
    } catch (err: any) {
      setError(err.message || 'Failed to sync with PIN.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyExportJson = () => {
    navigator.clipboard.writeText(jsonExportString);
    setCopiedJson(true);
    showToast('JSON Sync string copied to clipboard!');
    setTimeout(() => setCopiedJson(false), 3000);
  };

  const handleImportJson = () => {
    setError(null);
    if (!jsonImportInput.trim()) {
      setError('Please paste a valid JSON string.');
      return;
    }

    try {
      const parsed = JSON.parse(jsonImportInput.trim());
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('Invalid JSON format.');
      }

      onSyncComplete(parsed);
      showToast('JSON data imported and device state synced successfully!');
      handleClose();
    } catch (err: any) {
      setError('Invalid JSON string format. Please check and try again.');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative text-left my-auto max-h-[90vh] overflow-y-auto">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-[var(--surface-raised)] hover:bg-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)]">
            <Smartphone className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-[var(--text-primary)] tracking-tight">On-Device Direct Sync</h3>
            <p className="text-xs text-[var(--text-secondary)]">Sync data between devices via PIN or direct JSON string</p>
          </div>
        </div>

        {/* Mode Selector Tabs */}
        <div className="grid grid-cols-3 bg-[var(--surface-raised)] p-1 rounded-xl border border-[var(--border-str)] text-[11px] font-bold">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('host');
            }}
            className={`py-2 rounded-lg transition cursor-pointer text-center ${
              mode === 'host'
                ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Show PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('client');
            }}
            className={`py-2 rounded-lg transition cursor-pointer text-center ${
              mode === 'client'
                ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Enter PIN
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode('json');
            }}
            className={`py-2 rounded-lg transition cursor-pointer text-center ${
              mode === 'json'
                ? 'bg-[var(--accent)] text-[var(--text-primary)] shadow'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            JSON Transfer
          </button>
        </div>

        {/* HOST MODE UI */}
        {mode === 'host' ? (
          <div className="space-y-4 text-center">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Open Device Sync on your second device, select <strong className="text-[var(--text-primary)]">Enter PIN</strong>, and enter this 4-digit temporary PIN:
            </p>

            {loading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-[var(--text-secondary)] text-sm">
                <RefreshCw className="w-5 h-5 animate-spin text-[var(--accent)]" />
                Generating Sync PIN...
              </div>
            ) : syncPin ? (
              <div className="bg-[var(--surface-raised)]/80 border border-[var(--border-str)] rounded-2xl p-6 space-y-3">
                <div className="flex justify-center items-center gap-3">
                  {syncPin.split('').map((char, i) => (
                    <div
                      key={i}
                      className="w-12 h-14 bg-[var(--surface-base)] border-2 border-[var(--accent)]/50 rounded-xl flex items-center justify-center text-2xl font-black text-[var(--text-primary)] font-mono shadow-inner"
                    >
                      {char}
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--accent)] font-bold pt-2">
                  <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-ping"></span>
                  <span>Sync Active — Keep screen open</span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
                {error || 'Could not initialize Sync PIN.'}
              </div>
            )}

            <div className="bg-[var(--accent)]/10 border border-[var(--accent)]/20 text-[var(--text-primary)] text-[11px] p-3 rounded-xl text-left leading-relaxed">
              ⚠️ <strong>Note:</strong> All account state is stored on-device. Closing this window deactivates the PIN.
            </div>
          </div>
        ) : mode === 'client' ? (
          /* CLIENT MODE UI */
          <form onSubmit={handleFetchSyncData} className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Type the temporary <strong className="text-[var(--text-primary)]">4-digit PIN</strong> displayed on your logged-in device:
            </p>

            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-[var(--accent)]" />
                4-Digit Sync PIN
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={inputPin}
                onChange={(e) => setInputPin(e.target.value.replace(/\D/g, ''))}
                placeholder="0000"
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-center text-2xl font-mono tracking-widest text-[var(--text-primary)] placeholder-[var(--border-subtle)] outline-none focus:border-[var(--accent)] transition"
                autoFocus
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || inputPin.length !== 4}
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[var(--accent)]/20"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Syncing Account Data...
                </>
              ) : (
                <>
                  Connect & Import Sync Data
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        ) : (
          /* JSON DIRECT TRANSFER MODE */
          <div className="space-y-5">
            {/* Export Section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Option A: Copy JSON String from this Device
                </label>
                <button
                  onClick={handleCopyExportJson}
                  className="px-3 py-1 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedJson ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedJson ? 'Copied!' : 'Copy JSON'}</span>
                </button>
              </div>
              <textarea
                readOnly
                value={jsonExportString}
                rows={3}
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl p-2.5 text-[10px] font-mono text-[var(--text-primary)] outline-none select-all resize-none"
              />
            </div>

            <div className="border-t border-[var(--border-str)]/80 my-2" />

            {/* Import Section */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                <Download className="w-3.5 h-3.5 text-[var(--accent)]" />
                Option B: Paste JSON String from Other Device
              </label>
              <textarea
                placeholder="Paste JSON sync string here..."
                value={jsonImportInput}
                onChange={(e) => setJsonImportInput(e.target.value)}
                rows={4}
                className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl p-2.5 text-[10px] font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition resize-none"
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 p-3 rounded-xl border border-red-500/20 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleImportJson}
              disabled={!jsonImportInput.trim()}
              className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-40 text-[var(--text-on-accent)] font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[var(--accent)]/20"
            >
              <Check className="w-4 h-4" />
              <span>Import & Sync Device State</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
