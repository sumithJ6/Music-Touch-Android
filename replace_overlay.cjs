const fs = require('fs');

let playerCode = fs.readFileSync('src/components/Player.tsx', 'utf8');

const regex = /\{\/\* FULL SCREEN NOW PLAYING OVERLAY \*\/\}(.|\n)+/m;

const replacement = `{/* FULL SCREEN AUDIO NOW PLAYING OVERLAY */}
      {isNowPlayingOpen && (
        <div className="fixed inset-0 z-[50] bg-zinc-950 flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300 pointer-events-auto">
          {/* Blurred background image */}
          <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
            <img src={currentThumbnail} alt="bg" className="w-full h-full object-cover blur-[100px] opacity-40 scale-110" />
            <div className="absolute inset-0 bg-black/50"></div>
          </div>

          <div className="absolute top-4 left-4 z-[110] pointer-events-auto">
            <button 
              onClick={() => setIsNowPlayingOpen(false)}
              className="w-12 h-12 bg-black/40 hover:bg-black/60 text-white rounded-full flex items-center justify-center transition backdrop-blur-md"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
            </button>
          </div>

          {/* Left Side: Artwork and Controls */}
          <div className="flex-[1.2] flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-[100dvh]">
            <div className="flex-1 w-full flex items-center justify-center min-h-0">
               <img src={currentThumbnail} alt={currentTrack.name} className="w-full max-w-[400px] aspect-square rounded-2xl shadow-2xl object-cover border border-white/10" />
            </div>
            
            <div className="w-full max-w-xl mt-8">
               <h2 className="text-3xl md:text-5xl font-bold text-white mb-2 truncate">{cleanSongTitle(currentTrack.name)}</h2>
               <p className="text-xl md:text-2xl text-zinc-400 mb-8 truncate cursor-pointer hover:underline" onClick={(e) => { e.stopPropagation(); setIsNowPlayingOpen(false); if (onArtistClick && artistId) onArtistClick(artistId); }}>{artistName || 'Unknown Artist'}</p>

               <div className="flex items-center gap-4 text-xs font-mono text-zinc-400 mb-4 w-full">
                   <span className="w-12 text-right">{formatTime(played)}</span>
                   <input type="range" min={0} max={0.999999} step="any" value={duration ? played / duration : 0} onChange={handleSeekChange} onMouseUp={handleSeekMouseUp} onTouchEnd={handleSeekMouseUp} className="flex-1 h-2 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-white" style={{ WebkitAppearance: 'none' }} />
                   <span className="w-12">{formatTime(duration)}</span>
               </div>

               <div className="flex items-center justify-between px-4">
                   <button onClick={handleShuffle} className={\`p-3 rounded-full transition \${isShuffleOn ? 'text-[var(--accent)]' : 'text-zinc-400 hover:text-white hover:bg-white/10'}\`}>
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m16 3 5 5-5 5"/><path d="M21 8h-4c-2 0-3 1-4 2l-6 6c-1 1-2 2-4 2H3"/><path d="m16 13 5 5-5 5"/><path d="M21 18h-4c-2 0-3-1-4-2l-6-6c-1-1-2-2-4-2H3"/></svg>
                   </button>
                   <button onClick={() => { onPrev && onPrev(); setPlayed(0); }} className="p-3 text-white hover:bg-white/10 rounded-full transition"><SkipBack className="w-8 h-8" fill="currentColor" /></button>
                   <button onClick={() => onSetIsPlaying(!isPlaying)} className="w-20 h-20 flex items-center justify-center bg-white text-black hover:scale-105 transition-transform rounded-full shadow-lg">
                      {isPlaying ? <Pause className="w-10 h-10" fill="currentColor" /> : <Play className="w-10 h-10 ml-2" fill="currentColor" />}
                   </button>
                   <button onClick={() => { onNext && onNext(); setPlayed(0); }} className="p-3 text-white hover:bg-white/10 rounded-full transition"><SkipForward className="w-8 h-8" fill="currentColor" /></button>
                   <button onClick={() => setLoop(!loop)} className={\`p-3 rounded-full transition \${loop ? 'text-[var(--accent)]' : 'text-zinc-400 hover:text-white hover:bg-white/10'}\`}>
                      <Repeat className="w-6 h-6" />
                   </button>
               </div>
            </div>
          </div>

          {/* Right Side: Lyrics */}
          <div className="flex-1 bg-black/40 backdrop-blur-xl border-l border-white/5 flex flex-col relative z-10 h-full">
            <div className="p-6 border-b border-white/5 select-none flex flex-row items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2">
                <Music className="w-4 h-4 text-white" /> Lyrics
              </h3>
              {syncedLyrics && (
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-bold text-zinc-500">Sync: {lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(1)}s</span>
                  <div className="flex bg-black/50 rounded-lg overflow-hidden border border-white/10">
                    <button onClick={() => setLyricOffset(p => p - 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/10 transition">-0.5s</button>
                    <div className="w-[1px] bg-white/10"></div>
                    <button onClick={() => setLyricOffset(p => p + 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/10 transition">+0.5s</button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide text-left" ref={fullScreenLyricsContainerRef}>
              {isLyricsLoading ? (
                 <div className="h-full flex items-center justify-center text-zinc-500"><Loader2 className="w-6 h-6 animate-spin" /></div>
              ) : syncedLyrics ? (
                 syncedLyrics.map((lyric, idx) => {
                   const isActive = idx === activeLyricIndex;
                   return (
                     <p key={idx} onClick={() => handleLyricClick(lyric.time)} className={\`text-2xl md:text-3xl font-bold transition-all duration-300 origin-left cursor-pointer select-none \${isActive ? 'text-white' : 'text-white/30 hover:text-white/60'}\`}>
                       {lyric.text}
                     </p>
                   );
                 })
              ) : plainLyrics ? (
                 <div className="text-xl md:text-2xl text-zinc-400 font-semibold leading-relaxed whitespace-pre-wrap max-w-3xl">{plainLyrics}</div>
              ) : (
                 <div className="text-xl text-zinc-600 italic h-full flex flex-col items-center justify-center">
                   <Music className="w-12 h-12 text-zinc-800 mb-4" />
                   <span>No lyrics available for this track</span>
                 </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* FULL SCREEN VIDEO OVERLAY */}
      {isVideoViewOpen && (
        <div className="fixed inset-0 z-[50] bg-transparent flex flex-col md:flex-row shadow-2xl animate-in slide-in-from-bottom duration-300 pointer-events-none">
          <div className="absolute top-4 right-4 z-[110] pointer-events-auto">
            <button 
              onClick={() => setIsVideoViewOpen(false)}
              className="w-10 h-10 bg-zinc-900 hover:bg-zinc-800 text-white rounded-full flex items-center justify-center transition"
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
            </button>
          </div>
          
          <div className="flex-1 border-b md:border-b-0 md:border-r border-zinc-900/0 bg-transparent flex flex-col items-center justify-center p-8 relative overflow-hidden pointer-events-none">
            <div className="absolute inset-0 bg-blue-500/5 blur-[100px] -z-10"></div>
          </div>

          <div className="flex-1 bg-zinc-950/80 backdrop-blur-md flex flex-col relative pointer-events-auto">
            <div className="p-6 border-b border-zinc-900 select-none flex flex-row items-center justify-between">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest flex items-center gap-2">
                <Music className="w-4 h-4 text-blue-500" /> Live Lyrics
              </h3>
              {syncedLyrics && (
                <div className="flex items-center gap-3">
                  <span className="text-[10px] uppercase font-bold text-zinc-500">Sync: {lyricOffset > 0 ? '+' : ''}{lyricOffset.toFixed(1)}s</span>
                  <div className="flex bg-zinc-900 rounded-lg overflow-hidden border border-zinc-800">
                    <button onClick={() => setLyricOffset(p => p - 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition">-0.5s</button>
                    <div className="w-[1px] bg-zinc-800"></div>
                    <button onClick={() => setLyricOffset(p => p + 0.5)} className="px-3 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-zinc-800 transition">+0.5s</button>
                  </div>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-6 md:p-12 space-y-6 scrollbar-hide text-left" ref={videoLyricsContainerRef}>
              {isLyricsLoading ? (
                <div className="h-full flex items-center justify-center text-zinc-500"><Loader2 className="w-6 h-6 animate-spin" /></div>
              ) : syncedLyrics ? (
                syncedLyrics.map((lyric, idx) => {
                  const isActive = idx === activeLyricIndex;
                  return (
                    <p 
                      key={idx} 
                      onClick={() => handleLyricClick(lyric.time)}
                      className={\`text-2xl md:text-4xl font-bold transition-all duration-300 origin-left cursor-pointer select-none \${
                        isActive 
                          ? 'text-white scale-[1.02]' 
                          : 'text-zinc-700 hover:text-zinc-500 blur-[0.5px] scale-100'
                      }\`}
                    >
                      {lyric.text}
                    </p>
                  );
                })
              ) : plainLyrics ? (
                <div className="text-xl md:text-2xl text-zinc-400 font-semibold leading-relaxed whitespace-pre-wrap max-w-3xl">{plainLyrics}</div>
              ) : (
                <div className="text-xl text-zinc-600 italic h-full flex flex-col items-center justify-center">
                  <Music className="w-12 h-12 text-zinc-800 mb-4" />
                  <span>No lyrics available for this track</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
`;

playerCode = playerCode.replace(regex, replacement);
fs.writeFileSync('src/components/Player.tsx', playerCode);
console.log("Done part 2");
