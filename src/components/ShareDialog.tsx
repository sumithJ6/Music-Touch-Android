import React, { useState } from 'react';
import { X, Copy, Check, Share2 } from 'lucide-react';

interface ShareDialogProps {
  playlist: any;
  isOpen: boolean;
  onClose: () => void;
}

export default function ShareDialog({ playlist, isOpen, onClose }: ShareDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !playlist) return null;

  const shareData = btoa(unescape(encodeURIComponent(JSON.stringify(playlist))));
  const shareUrl = `${window.location.origin}${window.location.pathname}?playlist=${encodeURIComponent(shareData)}`;

  const handleCopy = async () => {
    let copiedOk = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        copiedOk = true;
      }
    } catch {}
    if (!copiedOk) {
      try {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        copiedOk = true;
      } catch {}
    }
    if (copiedOk) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl max-w-md w-full p-6 shadow-2xl relative text-[var(--text-primary)]">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/15 border border-[var(--accent)]/30 flex items-center justify-center text-[var(--accent)]">
            <Share2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">Show Off Your Taste</h3>
            <p className="text-xs text-[var(--text-secondary)]">Send "{playlist.name}" to a friend who needs better music</p>
          </div>
        </div>

        <div className="flex items-center space-x-2 bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-xl p-2 mb-6">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="bg-transparent text-xs font-mono text-[var(--text-secondary)] flex-1 focus:outline-none px-2 truncate"
          />
          <button
            onClick={handleCopy}
            className="px-3.5 py-2 bg-[var(--accent)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-colors flex items-center space-x-1.5 flex-shrink-0 shadow-sm"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied!' : 'Copy Link'}</span>
          </button>
        </div>

        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[var(--surface-elevated)] hover:opacity-90 text-[var(--text-primary)] rounded-xl text-xs font-medium transition-colors border border-[var(--border-subtle)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
