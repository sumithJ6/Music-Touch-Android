import React, { useEffect } from 'react';
import { Check } from 'lucide-react';

export function Toast({ message, onClose }: { message: string, onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  if (!message) return null;

  return (
    <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-[var(--surface-elevated)] border border-[var(--border-str)] rounded-full shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-none">
      <Check className="w-5 h-5 text-[var(--accent)]" />
      <span className="font-bold text-sm text-[var(--text-primary)]">{message}</span>
    </div>
  );
}
