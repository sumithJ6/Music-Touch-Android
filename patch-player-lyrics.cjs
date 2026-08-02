const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// 1. Fix title click
code = code.replace(
  /onClick=\{\(\) => \{ if\(window\.innerWidth >= 768\) \{ setIsNowPlayingOpen\(true\); setIsVideoViewOpen\(false\); \} \}\}/g,
  "onClick={() => { setIsNowPlayingOpen(true); setIsVideoViewOpen(false); }}"
);

// 2. Fix isNowPlayingOpen left panel
code = code.replace(
  /<div className="flex-\[1\.2\] flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-\[100dvh\] space-y-4">/g,
  '<div className="flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-[100dvh] space-y-4" style={{ flex: 100 - lyricsFlex, display: lyricsFlex === 100 ? "none" : "flex" }}>'
);

// 3. Fix isNowPlayingOpen right panel
code = code.replace(
  /<div className="bg-black\/40 backdrop-blur-xl border-l border-white\/5 flex-col relative z-10 flex h-full" style=\{\{ flex: lyricsFlex \}\}>/g,
  '<div className="bg-black/40 backdrop-blur-xl border-l border-white/5 flex-col relative z-10 h-full" style={{ flex: lyricsFlex, display: lyricsFlex === 0 ? "none" : "flex" }}>'
);

// 4. Fix isVideoViewOpen left panel
code = code.replace(
  /<div className="border-b md:border-b-0 md:border-r border-\[var\(--surface-raised\)\]\/0 bg-transparent flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none flex" style=\{\{ flex: 100 - lyricsFlex \}\}>/g,
  '<div className="border-b md:border-b-0 md:border-r border-[var(--surface-raised)]/0 bg-transparent flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none" style={{ flex: 100 - lyricsFlex, display: lyricsFlex === 100 ? "none" : "flex" }}>'
);

// 5. Fix isVideoViewOpen right panel
code = code.replace(
  /<div className="bg-\[var\(--surface-base\)\]\/95 md:bg-\[var\(--surface-base\)\]\/80 md:backdrop-blur-md flex-col relative pointer-events-auto flex h-full" style=\{\{ flex: lyricsFlex \}\}>/g,
  '<div className="bg-[var(--surface-base)]/95 md:bg-[var(--surface-base)]/80 md:backdrop-blur-md flex-col relative pointer-events-auto h-full" style={{ flex: lyricsFlex, display: lyricsFlex === 0 ? "none" : "flex" }}>'
);

// 6. Fix the drag handles math and add onClick
code = code.replace(
  /setLyricsFlex\(Math\.min\(Math\.max\(newFlex, 10\), 90\)\);/g,
  'setLyricsFlex(Math.min(Math.max(newFlex, 0), 100));'
);

// To add onClick, we need to match the div opening tag for the drag handle.
// We previously replaced it to end with 'touch-none pointer-events-auto"'
code = code.replace(
  /className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black\/40 hover:bg-\[var\(--accent\)\]\/50 transition-colors z-50 shrink-0 touch-none pointer-events-auto"/g,
  `className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black/40 hover:bg-[var(--accent)]/50 transition-colors z-50 shrink-0 touch-none pointer-events-auto"
            onClick={() => {
              setLyricsFlex(prev => {
                if (prev < 25) return 50;
                if (prev < 75) return 100;
                return 0;
              });
            }}`
);

fs.writeFileSync('src/components/Player.tsx', code);
