const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// 1. Fix the auto-scroll missing the videoLyricsContainerRef
code = code.replace(
  /if \(activeLyricIndex >= 0 && fullScreenLyricsContainerRef\.current\) \{.*?\}\s*\}/s,
  `$&
    if (activeLyricIndex >= 0 && videoLyricsContainerRef.current) {
      const container = videoLyricsContainerRef.current;
      const activeEl = container.children[activeLyricIndex] as HTMLElement;
      if (activeEl) {
        container.scrollTo({ top: activeEl.offsetTop - container.clientHeight / 2 + activeEl.clientHeight / 2, behavior: 'smooth' });
      }
    }`
);

// 2. Fix the drag handle for the full screen view
code = code.replace(
  /className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black\/40 hover:bg-\[var\(--accent\)\]\/50 transition-colors z-50 shrink-0"/,
  'className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black/40 hover:bg-[var(--accent)]/50 transition-colors z-50 shrink-0 touch-none"'
);

// 3. Fix the drag handle for the video view (add touch-none and pointer-events-auto)
// We need to be careful to match the second one.
// Let's replace all instances of that drag handle class just in case.
code = code.replace(
  /className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black\/40 hover:bg-\[var\(--accent\)\]\/50 transition-colors z-50 shrink-0"/g,
  'className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black/40 hover:bg-[var(--accent)]/50 transition-colors z-50 shrink-0 touch-none pointer-events-auto"'
);

// And wait, what if they meant they can't scroll the LYRICS TEXT itself on mobile?
// The lyrics container has: className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide text-left"
// That should be scrollable natively. 
// BUT in Video View, the parent container has `pointer-events-none`!
// Let's ensure the lyrics container in Video View is accessible.
// Wait, the video view lyrics container is wrapped in a div that HAS pointer-events-auto:
// <div className="bg-[var(--surface-base)]/95 md:bg-[var(--surface-base)]/80 md:backdrop-blur-md flex-col relative pointer-events-auto flex h-full" style={{ flex: lyricsFlex }}>
// So that should be fine.

fs.writeFileSync('src/components/Player.tsx', code);
