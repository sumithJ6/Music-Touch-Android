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
      <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl space-y-6 text-left relative overflow-hidden">
        {/* Glow accent header */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>

        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-white tracking-tight">Terms & Disclaimer Policy</h3>
            <p className="text-xs text-zinc-400 mt-0.5">Please review before entering the application</p>
          </div>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-zinc-300 leading-relaxed bg-zinc-900/60 p-4 rounded-xl border border-zinc-800/80">
          <p>
            Welcome to <span className="text-white font-bold">Music Touch</span>. Before proceeding, you must agree to our usage policy:
          </p>
          <ul className="list-disc list-inside space-y-2 text-zinc-400 pl-1">
            <li>
              <strong className="text-zinc-200">Independent Third-Party Streams:</strong> All music playback, audio streams, artwork, lyrics, and metadata are provided by independent public APIs and third-party services.
            </li>
            <li>
              <strong className="text-zinc-200">No Server Affiliation:</strong> None of these media servers, content delivery nodes, or third-party AI provider endpoints are hosted, owned, or directly managed by us.
            </li>
            <li>
              <strong className="text-zinc-200">User AI Credentials:</strong> Any AI or custom server keys you configure are stored securely on your local device and belong solely to you.
            </li>
          </ul>
        </div>

        <div className="pt-2">
          <button
            onClick={onAccept}
            className="w-full py-3.5 px-6 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer text-sm"
          >
            <Check className="w-4 h-4" />
            I Accept & Agree to Policy
          </button>
        </div>
      </div>
    </div>
  );
}
