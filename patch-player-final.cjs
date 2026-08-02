const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// 1. Remove lyricsMode state and add lyricsFlex state
code = code.replace(
  /const \[lyricsMode, setLyricsMode\] = useState<'normal' \| 'minimized' \| 'maximized'>\('normal'\);/,
  "const [lyricsFlex, setLyricsFlex] = useState(50);"
);

// 2. Remove Min/Norm/Max buttons from Audio Lyrics Header
code = code.replace(
  /<div className="flex bg-black\/50 rounded-lg overflow-hidden border border-white\/10 ml-2">[\s\S]*?<\/div>/,
  ""
);

// 3. Remove Min/Norm/Max buttons from Video Lyrics Header
code = code.replace(
  /<div className="flex bg-\[var\(--surface-raised\)\] rounded-lg overflow-hidden border border-\[var\(--border-str\)\] ml-2">[\s\S]*?<\/div>/,
  ""
);

// 4. Update Flex values in Audio Now Playing
// Artwork Container
code = code.replace(
  /className=\{`border-b md:border-b-0 md:border-r border-white\/5 bg-black\/20 flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none transition-all duration-300 \$\{lyricsMode === 'maximized' \? 'hidden' : lyricsMode === 'minimized' \? 'flex-\[5\] flex' : 'flex-1 flex'\}`\}/g,
  'className="border-b md:border-b-0 md:border-r border-white/5 bg-black/20 flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none flex" style={{ flex: 100 - lyricsFlex }}'
);
// Lyrics Container
code = code.replace(
  /className=\{`bg-black\/40 backdrop-blur-xl border-l border-white\/5 flex-col relative z-10 transition-all duration-300 \$\{lyricsMode === 'maximized' \? 'w-full flex h-full' : lyricsMode === 'minimized' \? 'h-\[72px\] md:h-full md:flex-\[0\.4\] flex' : 'flex-1 flex h-full'\}`\}/g,
  'className="bg-black/40 backdrop-blur-xl border-l border-white/5 flex-col relative z-10 flex h-full" style={{ flex: lyricsFlex }}'
);

// 5. Update Flex values in Video Overlay
// Video Container
code = code.replace(
  /className=\{`border-b md:border-b-0 md:border-r border-\[var\(--surface-raised\)\]\/0 bg-transparent flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none transition-all duration-300 \$\{lyricsMode === 'maximized' \? 'hidden' : lyricsMode === 'minimized' \? 'flex-\[5\] flex' : 'flex-1 flex'\}`\}/g,
  'className="border-b md:border-b-0 md:border-r border-[var(--surface-raised)]/0 bg-transparent flex-col items-center justify-center p-4 md:p-8 relative overflow-hidden pointer-events-none flex" style={{ flex: 100 - lyricsFlex }}'
);
// Video Lyrics Container
code = code.replace(
  /className=\{`bg-\[var\(--surface-base\)\]\/95 md:bg-\[var\(--surface-base\)\]\/80 md:backdrop-blur-md flex-col relative pointer-events-auto transition-all duration-300 \$\{lyricsMode === 'maximized' \? 'w-full flex h-full' : lyricsMode === 'minimized' \? 'h-\[72px\] md:h-full md:flex-\[0\.4\] flex' : 'flex-1 flex h-full'\}`\}/g,
  'className="bg-[var(--surface-base)]/95 md:bg-[var(--surface-base)]/80 md:backdrop-blur-md flex-col relative pointer-events-auto flex h-full" style={{ flex: lyricsFlex }}'
);

// Add Drag Handle for Audio Now Playing (between artwork and lyrics)
const dragHandle = `
          {/* DRAG HANDLE */}
          <div 
            className="w-full h-4 md:w-4 md:h-full flex items-center justify-center cursor-ns-resize md:cursor-ew-resize bg-black/40 hover:bg-[var(--accent)]/50 transition-colors z-50 shrink-0"
            onPointerDown={(e) => {
              const startY = e.clientY;
              const startX = e.clientX;
              const startFlex = lyricsFlex;
              const isMobile = window.innerWidth < 768;
              
              const onPointerMove = (moveEvent) => {
                if (isMobile) {
                  const delta = startY - moveEvent.clientY;
                  const newFlex = startFlex + (delta / window.innerHeight) * 100;
                  setLyricsFlex(Math.min(Math.max(newFlex, 10), 90));
                } else {
                  const delta = startX - moveEvent.clientX;
                  const newFlex = startFlex + (delta / window.innerWidth) * 100;
                  setLyricsFlex(Math.min(Math.max(newFlex, 10), 90));
                }
              };
              
              const onPointerUp = () => {
                document.removeEventListener('pointermove', onPointerMove);
                document.removeEventListener('pointerup', onPointerUp);
              };
              
              document.addEventListener('pointermove', onPointerMove);
              document.addEventListener('pointerup', onPointerUp);
            }}
          >
            <div className="w-12 h-1 md:w-1 md:h-12 bg-white/30 rounded-full pointer-events-none"></div>
          </div>
`;

code = code.replace(
  /<\/div>\s*\{\/\* Right Side: Lyrics \*\/\}/g,
  '</div>' + dragHandle + '{/* Right Side: Lyrics */}'
);

// Add Drag Handle for Video Overlay (between video and lyrics)
code = code.replace(
  /<\/div>\s*<div className="bg-\[var\(--surface-base\)\]\/95/g,
  '</div>' + dragHandle + '<div className="bg-[var(--surface-base)]/95'
);

// 6. Rewrite Equalizer UI
const premiumDeskContent = `{showPremiumDesk && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPremiumDesk(false)}></div>
          <div className="relative bg-[var(--surface-base)] border border-[var(--border-subtle)] rounded-3xl p-6 w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in duration-200">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-xl md:text-2xl text-[var(--text-primary)] flex items-center gap-2">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--accent)]"><path d="M12 2v20"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                 Equalizer & FX
              </h3>
              <button onClick={() => setShowPremiumDesk(false)} className="w-10 h-10 flex items-center justify-center bg-[var(--surface-raised)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] rounded-full transition cursor-pointer">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Acoustical Preset Selection */}
              <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 flex flex-col text-left">
                <span className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider block mb-4 flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--accent)]"><path d="M4 22h16"/><path d="M4 14h16"/><path d="M4 6h16"/></svg> 
                  Premium Acoustical Presets
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { name: 'Flat Console', desc: 'Neutral studio response', sub: 50, mid: 50, treble: 50 },
                    { name: 'Warm Tape', desc: 'Analogue tape saturation', sub: 70, mid: 45, treble: 40 },
                    { name: 'Concert Stage', desc: 'Spacious reverb acoustics', sub: 55, mid: 65, treble: 75 },
                    { name: 'Pure Bass Boost', desc: 'Punchy low frequency shelf', sub: 95, mid: 48, treble: 35 }
                  ].map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setAcousticPreset(preset.name);
                        setEqBass(preset.sub);
                        setEqMid(preset.mid);
                        setEqTreble(preset.treble);
                      }}
                      className={\`p-3 text-left border rounded-xl transition-all cursor-pointer \${
                        acousticPreset === preset.name
                          ? 'bg-[var(--accent)]/10 border-[var(--accent)]/30 text-[var(--accent)] font-extrabold'
                          : 'bg-[var(--surface-base)] border-[var(--border-str)] hover:border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }\`}
                    >
                      <div className="font-bold text-sm">{preset.name}</div>
                      <div className="text-xs text-[var(--text-muted)] leading-tight mt-1">{preset.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Interactive Parametric Slider deck */}
              <div className="bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-2xl p-5 flex flex-col text-left">
                <span className="text-xs text-[var(--text-muted)] font-bold uppercase tracking-wider block flex items-center justify-between mb-4">
                  <span>Equalizer & Visual Settings</span>
                  <button 
                    onClick={() => setShowVisualizer(!showVisualizer)}
                    className={\`text-[10px] font-bold px-3 py-1.5 rounded cursor-pointer transition \${showVisualizer ? 'bg-[var(--accent)]/20 text-[var(--accent)]' : 'bg-[var(--border-str)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}\`}
                  >
                    {showVisualizer ? 'HIDE VISUALIZER' : 'SHOW VISUALIZER'}
                  </button>
                </span>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-secondary)] uppercase font-mono">Bass Booster</span>
                      <span className="text-xs text-[var(--accent)] font-bold font-mono">{eqBass}%</span>
                    </div>
                    <input 
                      type="range" 
                      min={0} 
                      max={100} 
                      value={eqBass} 
                      onChange={(e) => {
                        setEqBass(parseInt(e.target.value));
                        setAcousticPreset('Custom');
                      }}
                      className="w-full h-2 bg-[var(--surface-base)] rounded-full appearance-none cursor-pointer accent-[var(--accent)]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-secondary)] uppercase font-mono">Vocal Mids</span>
                      <span className="text-xs text-[var(--accent)] font-bold font-mono">{eqMid}%</span>
                    </div>
                    <input 
                      type="range" 
                      min={0} 
                      max={100} 
                      value={eqMid} 
                      onChange={(e) => {
                        setEqMid(parseInt(e.target.value));
                        setAcousticPreset('Custom');
                      }}
                      className="w-full h-2 bg-[var(--surface-base)] rounded-full appearance-none cursor-pointer accent-[var(--accent)]"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--text-secondary)] uppercase font-mono">Bright Treble</span>
                      <span className="text-xs text-[var(--accent)] font-bold font-mono">{eqTreble}%</span>
                    </div>
                    <input 
                      type="range" 
                      min={0} 
                      max={100} 
                      value={eqTreble} 
                      onChange={(e) => {
                        setEqTreble(parseInt(e.target.value));
                        setAcousticPreset('Custom');
                      }}
                      className="w-full h-2 bg-[var(--surface-base)] rounded-full appearance-none cursor-pointer accent-[var(--accent)]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}`;

code = code.replace(
  /\{showPremiumDesk && \([\s\S]*?\{\/\* Embedded Seek\/Progress Slider bar on the bottom boundary with clear timing blocks \*\/\}/,
  premiumDeskContent + '\n\n      {/* Embedded Seek/Progress Slider bar on the bottom boundary with clear timing blocks */}'
);


fs.writeFileSync('src/components/Player.tsx', code);
