import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const QUOTES = [
  "Tuning the virtual strings...",
  "Warming up the subwoofers...",
  "Digging through the infinite crates...",
  "Hold on, finding that perfect groove...",
  "Mic check, one two, one two...",
  "Dropping the needle on the record...",
  "Syncing the global beats...",
  "Loading supersonic waves...",
  "Spinning the digital vinyl...",
  "Give me a sec, crafting the vibe...",
  "Searching the audio cosmos...",
  "Just a moment, compiling the rhythm...",
  "Connecting to the soundwaves...",
  "Brewing some fresh beats...",
  "Almost there, catching the tempo..."
];

export function LoadingState({ className = "" }: { className?: string }) {
  const [quote, setQuote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuote(QUOTES[Math.floor(Math.random() * QUOTES.length)]);
    }, 2500);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`flex flex-col items-center justify-center gap-4 ${className}`}>
      <Loader2 className="w-8 h-8 text-[var(--accent)] animate-spin" />
      <p className="text-sm font-medium text-[var(--text-muted)] animate-pulse">{quote}</p>
    </div>
  );
}
