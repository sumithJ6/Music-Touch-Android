const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

const audioHeaderReplace = `<h3 className="text-xs font-bold text-[var(--text-secondary)] uppercase tracking-widest flex items-center gap-2">
                <Music className="w-4 h-4 text-[var(--text-primary)]" /> Lyrics
                <div className="flex bg-black/50 rounded-lg overflow-hidden border border-white/10 ml-2">
                  <button onClick={() => setLyricsMode('minimized')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'minimized' ? 'bg-white/20 text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10'}\`}>Min</button>
                  <button onClick={() => setLyricsMode('normal')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'normal' ? 'bg-white/20 text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10'}\`}>Norm</button>
                  <button onClick={() => setLyricsMode('maximized')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'maximized' ? 'bg-white/20 text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-white/10'}\`}>Max</button>
                </div>
              </h3>`;
              
code = code.replace(
  /<h3 className="text-xs font-bold text-\[var\(--text-secondary\)\] uppercase tracking-widest flex items-center gap-2">\s*<Music className="w-4 h-4 text-\[var\(--text-primary\)\]" \/> Lyrics\s*<\/h3>/,
  audioHeaderReplace
);

const videoHeaderReplace = `<h3 className="text-xs font-bold text-[var(--text-muted)] uppercase tracking-widest flex items-center gap-2">
                <Music className="w-4 h-4 text-[var(--accent)]" /> Live Lyrics
                <div className="flex bg-[var(--surface-raised)] rounded-lg overflow-hidden border border-[var(--border-str)] ml-2">
                  <button onClick={() => setLyricsMode('minimized')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'minimized' ? 'bg-[var(--border-str)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-str)]'}\`}>Min</button>
                  <button onClick={() => setLyricsMode('normal')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'normal' ? 'bg-[var(--border-str)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-str)]'}\`}>Norm</button>
                  <button onClick={() => setLyricsMode('maximized')} className={\`px-2 py-1 text-[10px] uppercase font-bold transition \${lyricsMode === 'maximized' ? 'bg-[var(--border-str)] text-[var(--text-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--border-str)]'}\`}>Max</button>
                </div>
              </h3>`;

code = code.replace(
  /<h3 className="text-xs font-bold text-\[var\(--text-muted\)\] uppercase tracking-widest flex items-center gap-2">\s*<Music className="w-4 h-4 text-\[var\(--accent\)\]" \/> Live Lyrics\s*<\/h3>/,
  videoHeaderReplace
);

// We need to allow scrolling when lyricsMode is minimized, wait... if it is minimized, height is small, overflow-y-auto on the lyrics div still works.
fs.writeFileSync('src/components/Player.tsx', code);
