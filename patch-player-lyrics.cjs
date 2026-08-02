const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Add state
const stateToAdd = `
  const [lyricsMode, setLyricsMode] = useState<'normal' | 'minimized' | 'maximized'>('normal');
`;

code = code.replace(
  /const \[isVideoViewOpen, setIsVideoViewOpen\] = useState\(searchParams.get\('video'\) === 'true'\);/,
  "const [isVideoViewOpen, setIsVideoViewOpen] = useState(searchParams.get('video') === 'true');" + stateToAdd
);

// Now Playing Overlay layout updates
// 1. Artwork container
code = code.replace(
  /<div className="flex-1 border-b md:border-b-0 md:border-r border-white\/5 bg-black\/20 flex flex-col items-center justify-center p-8 relative overflow-hidden pointer-events-none">/,
  '<div className={`border-b md:border-b-0 md:border-r border-white/5 bg-black/20 flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none transition-all duration-300 ${lyricsMode === \'maximized\' ? \'hidden md:flex md:flex-1\' : lyricsMode === \'minimized\' ? \'flex-[5] flex\' : \'flex-1 flex\'}`}>'
);

// 2. Lyrics container
code = code.replace(
  /<div className="flex-1 bg-black\/40 backdrop-blur-xl border-l border-white\/5 flex flex-col relative z-10 h-full">/,
  '<div className={`bg-black/40 backdrop-blur-xl border-l border-white/5 flex-col relative z-10 transition-all duration-300 ${lyricsMode === \'maximized\' ? \'flex-1 flex h-full\' : lyricsMode === \'minimized\' ? \'h-[72px] md:h-full md:flex-[0.4] flex\' : \'flex-1 flex h-full\'}`}>'
);

// Video Overlay layout updates
// 1. Video container
code = code.replace(
  /<div className="flex-1 border-b md:border-b-0 md:border-r border-\[var\(--surface-raised\)\]\/0 bg-transparent flex flex-col items-center justify-center p-8 relative overflow-hidden pointer-events-none">/,
  '<div className={`border-b md:border-b-0 md:border-r border-[var(--surface-raised)]/0 bg-transparent flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none transition-all duration-300 ${lyricsMode === \'maximized\' ? \'hidden md:flex md:flex-1\' : lyricsMode === \'minimized\' ? \'flex-[5] flex\' : \'flex-1 flex\'}`}>'
);

// 2. Video Lyrics container
code = code.replace(
  /<div className="flex-1 bg-\[var\(--surface-base\)\]\/95 md:bg-\[var\(--surface-base\)\]\/80 md:backdrop-blur-md flex flex-col relative pointer-events-auto">/,
  '<div className={`bg-[var(--surface-base)]/95 md:bg-[var(--surface-base)]/80 md:backdrop-blur-md flex-col relative pointer-events-auto transition-all duration-300 ${lyricsMode === \'maximized\' ? \'flex-1 flex h-full\' : lyricsMode === \'minimized\' ? \'h-[72px] md:h-full md:flex-[0.4] flex\' : \'flex-1 flex h-full\'}`}>'
);

fs.writeFileSync('src/components/Player.tsx', code);
