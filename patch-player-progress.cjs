const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

const regex = /\{\/\* Mobile Controls \*\/\}/;

const progressHtml = `{/* Shared Progress Bar for Overlay */}
               <div className="w-full mt-4 group px-1 flex items-center gap-3 min-w-0">
                 <span className="font-mono text-xs text-white/70 shadow-sm shrink-0 w-10 text-left select-none">{formatTime(played)}</span>
                 <div className="flex-1 relative pb-0.5" 
                      onWheel={(e) => {
                        const delta = e.deltaY > 0 ? -5 : 5;
                        const newTime = Math.max(0, Math.min((duration || 100), played + delta));
                        playerRef.current?.seekTo(newTime, 'seconds');
                        setPlayed(newTime);
                        onPositionChange(newTime);
                      }}
                 >
                   <input
                     type="range"
                     min={0}
                     max={duration || 100}
                     value={played}
                     onPointerDown={() => setSeeking(true)}
                     onChange={(e) => setPlayed(parseFloat(e.target.value))}
                     onPointerUp={(e) => {
                       setSeeking(false);
                       const val = parseFloat(e.currentTarget.value);
                       playerRef.current?.seekTo(val, 'seconds');
                       onPositionChange(val);
                     }}
                     className="w-full h-1.5 bg-white/20 group-hover:h-2 rounded-full appearance-none cursor-pointer accent-white hover:accent-white transition-all block outline-none"
                     style={{ WebkitAppearance: 'none' }}
                   />
                 </div>
                 <span className="font-mono text-xs text-white/70 shadow-sm shrink-0 w-10 text-right select-none">{formatTime(duration)}</span>
               </div>
               
               {/* Mobile Controls */}`;

code = code.replace(regex, progressHtml);

fs.writeFileSync('src/components/Player.tsx', code);
