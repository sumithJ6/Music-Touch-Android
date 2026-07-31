import React from 'react';
import { ShieldAlert, Check } from 'lucide-react';

interface EntrancePolicyModalProps {
  isOpen?: boolean;
  onAccept: () => void;
}

export function EntrancePolicyModal({ isOpen = true, onAccept }: EntrancePolicyModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[10000] bg-black/85 backdrop-blur-xl flex items-center justify-center p-4 animate-in fade-in duration-300">
      <div className="bg-[var(--surface-base)] border border-[var(--border-str)] rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-left relative overflow-y-auto max-h-[90vh]">
        {/* Glow accent header */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-hover)]"></div>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent)]/10 border border-[var(--accent)]/20 flex items-center justify-center text-[var(--accent)] shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-[var(--text-primary)] tracking-tight">Terms & Disclaimer Policy</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">Please review before entering the application</p>
          </div>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed bg-[var(--surface-raised)]/60 p-4 rounded-xl border border-[var(--border-str)]/80">
          <p>
            Welcome to <span className="text-[var(--text-primary)] font-bold">Music Touch</span>. Before proceeding, you must agree to our usage policy:
          </p>
          <ul className="list-disc list-inside space-y-2 text-[var(--text-secondary)] pl-1">
            <li>
              <strong className="text-[var(--text-primary)]">Independent Third-Party Streams:</strong> All music playback, audio streams, artwork, lyrics, and metadata are provided by independent public APIs and third-party services.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">No Server Affiliation:</strong> None of these media servers, content delivery nodes, or third-party AI provider endpoints are hosted, owned, or directly managed by us.
            </li>
            <li>
              <strong className="text-[var(--text-primary)]">User AI Credentials:</strong> Any AI or custom server keys you configure are stored securely on your local device and belong solely to you.
            </li>
          </ul>
        </div>

        <div className="pt-2">
          <button
            onClick={onAccept}
            className="w-full py-3.5 px-6 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold rounded-xl transition-all shadow-lg shadow-[var(--accent)]/20 flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            <Check className="w-4 h-4" />
            I Accept & Agree to Policy
          </button>
        </div>
      </div>
    </div>
  );
}
