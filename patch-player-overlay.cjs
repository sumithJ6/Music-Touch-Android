const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// First, we need to hide the bottom player bar when isNowPlayingOpen is true.
// The class string we matched earlier:
code = code.replace(
  /className="fixed bottom-\[calc\(80px_\+_env\(safe-area-inset-bottom\)\)\] md:bottom-4 inset-x-3 md:left-1\/2 md:-translate-x-1\/2 w-\[calc\(100%_-_1\.5rem\)\] md:w-\[94%\] max-w-5xl bg-\[var\(--surface-base\)\]\/90 backdrop-blur-2xl border border-\[var\(--border-str\)\]\/80 rounded-2xl shadow-2xl z-\[60\] flex flex-col p-2\.5 sm:p-3 transition duration-300 overflow-hidden"/g,
  'className={`fixed bottom-[calc(80px_+_env(safe-area-inset-bottom))] md:bottom-4 inset-x-3 md:left-1/2 md:-translate-x-1/2 w-[calc(100%_-_1.5rem)] md:w-[94%] max-w-5xl bg-[var(--surface-base)]/90 backdrop-blur-2xl border border-[var(--border-str)]/80 rounded-2xl shadow-2xl z-[60] flex flex-col p-2.5 sm:p-3 transition-all duration-300 overflow-hidden ${isNowPlayingOpen ? "translate-y-[200%] opacity-0 pointer-events-none" : "translate-y-0 opacity-100"}`}'
);

// Now we need to modify the Now Playing Overlay Left Panel.
// The current code for the left panel:
/*
          <div className="flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-[100dvh] space-y-4" style={{ flex: 100 - lyricsFlex, display: lyricsFlex === 100 ? "none" : "flex" }}>
            <div className="flex-1 w-full flex items-center justify-center min-h-0">
               <img src={currentThumbnail} alt={currentTrack.name} className="w-full max-w-[420px] aspect-square rounded-2xl shadow-2xl object-cover border border-white/10" />
            </div>
            <div className="text-center space-y-1 select-none max-w-lg">
               <h2 className="text-2xl md:text-3xl font-black text-[var(--text-primary)] tracking-tight">{cleanSongTitle(currentTrack.name)}</h2>
               <p className="text-sm md:text-base text-[var(--text-primary)] font-medium">
...
               </p>
            </div>
          </div>
*/

const leftPanelRegex = /<div className="flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-\[100dvh\] space-y-4" style=\{\{ flex: 100 - lyricsFlex, display: lyricsFlex === 100 \? "none" : "flex" \}\}>\s*<div className="flex-1 w-full flex items-center justify-center min-h-0">\s*<img src=\{currentThumbnail\} alt=\{currentTrack\.name\} className="w-full max-w-\[420px\] aspect-square rounded-2xl shadow-2xl object-cover border border-white\/10" \/>\s*<\/div>\s*<div className="text-center space-y-1 select-none max-w-lg">([\s\S]*?)<\/p>\s*<\/div>\s*<\/div>/;

const newLeftPanel = `<div className="flex flex-col md:flex-row items-center justify-center p-6 md:p-12 relative z-10 min-w-0 max-h-[100dvh] gap-6 md:gap-12 w-full max-w-4xl mx-auto" style={{ flex: 100 - lyricsFlex, display: lyricsFlex === 100 ? "none" : "flex" }}>
            <div className="flex flex-col items-center justify-center min-h-0 w-full max-w-[420px] space-y-6">
               <img src={currentThumbnail} alt={currentTrack.name} className="w-full aspect-square rounded-2xl shadow-2xl object-cover border border-white/10" />
               <div className="text-center space-y-1 select-none w-full">
                 <h2 className="text-2xl md:text-3xl font-black text-[var(--text-primary)] tracking-tight">{cleanSongTitle(currentTrack.name)}</h2>
                 <p className="text-sm md:text-base text-[var(--text-primary)] font-medium">$1</p>
               </div>
               {/* Mobile Controls */}
               <div className="flex md:hidden items-center justify-center gap-6 w-full mt-2">
                 <button 
                   onClick={onPrevious}
                   className="w-12 h-12 rounded-full flex items-center justify-center hover:bg-white/10 text-white transition disabled:opacity-50"
                   disabled={!onPrevious}
                 >
                   <SkipBack className="w-6 h-6 fill-current" />
                 </button>
                 <button 
                   onClick={() => onSetIsPlaying(!isPlaying)}
                   className="w-16 h-16 bg-[var(--accent)] text-white rounded-full flex items-center justify-center hover:scale-105 transition shadow-lg"
                 >
                   {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current translate-x-0.5" />}
                 </button>
                 <button 
                   onClick={onNext}
                   className="w-12 h-12 rounded-full flex items-center justify-center hover:bg-white/10 text-white transition disabled:opacity-50"
                   disabled={!onNext}
                 >
                   <SkipForward className="w-6 h-6 fill-current" />
                 </button>
               </div>
            </div>
            
            {/* Desktop Controls (Beside Image) */}
            <div className="hidden md:flex flex-col items-center justify-center gap-6 shrink-0">
              <button 
                onClick={onPrevious}
                className="w-14 h-14 rounded-full flex items-center justify-center hover:bg-white/10 text-white transition disabled:opacity-50"
                disabled={!onPrevious}
              >
                <SkipBack className="w-6 h-6 fill-current" />
              </button>
              <button 
                onClick={() => onSetIsPlaying(!isPlaying)}
                className="w-20 h-20 bg-[var(--accent)] text-white rounded-full flex items-center justify-center hover:scale-105 transition shadow-lg"
              >
                {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current translate-x-0.5" />}
              </button>
              <button 
                onClick={onNext}
                className="w-14 h-14 rounded-full flex items-center justify-center hover:bg-white/10 text-white transition disabled:opacity-50"
                disabled={!onNext}
              >
                <SkipForward className="w-6 h-6 fill-current" />
              </button>
            </div>
          </div>`;

code = code.replace(leftPanelRegex, newLeftPanel);

fs.writeFileSync('src/components/Player.tsx', code);
