const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Replace the seek slider in the new audio view
const oldSlider = `<input type="range" min={0} max={0.999999} step="any" value={duration ? played / duration : 0} onChange={handleSeekChange} onMouseUp={handleSeekMouseUp} onTouchEnd={handleSeekMouseUp} className="flex-1 h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-white" style={{ WebkitAppearance: 'none' }} />`;
const newSlider = `<input type="range" min={0} max={duration || 100} value={played} onPointerDown={() => setSeeking(true)} onChange={(e) => setPlayed(parseFloat(e.target.value))} onPointerUp={(e) => { setSeeking(false); const newTime = parseFloat((e.target).value); if (playerRef.current) { playerRef.current.seekTo(newTime, 'seconds'); } setPlayed(newTime); onPositionChange(newTime); }} className="flex-1 h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-white block outline-none" style={{ WebkitAppearance: 'none' }} />`;

code = code.replace(oldSlider, newSlider);

// Replace handleShuffle button
const oldShuffle = `<button onClick={handleShuffle} className={\`p-3 rounded-full transition \${isShuffleOn ? 'text-[var(--accent)]' : 'text-zinc-400 hover:text-white hover:bg-white/10'}\`}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 3 5 5-5 5"/><path d="M21 8h-4c-2 0-3 1-4 2l-6 6c-1 1-2 2-4 2H3"/><path d="m16 13 5 5-5 5"/><path d="M21 18h-4c-2 0-3-1-4-2l-6-6c-1-1-2-2-4-2H3"/></svg>
                   </button>`;
const newShuffle = `<div className="w-12"></div>`;

code = code.replace(oldShuffle, newShuffle);

// Replace onPrev with onPrevious
code = code.replace(/onPrev && onPrev\(\)/g, "onPrevious && onPrevious()");

fs.writeFileSync('src/components/Player.tsx', code);
console.log("Done fixing lint");
