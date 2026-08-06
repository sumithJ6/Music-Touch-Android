const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const match = /<TrackList\s*tracks=\{history\.map\(h => h\.song\)\}[\s\S]*?showToast\(\`Added to playlist\`\);\s*\}\}/;
const repl = `<TrackList 
                     tracks={history.map(h => h.song)}
                     currentTrackId={currentTrack?.videoId}
                     onPlay={(track) => handlePlayTrack(track)}
                     onAddToQueue={handleAddToQueue}
                     onRemove={(track) => {
                       setHistory(prev => prev.filter(h => h.song.videoId !== track.videoId));
                       showToast("Removed from history");
                     }}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) {
                            return { ...p, songs: [...p.songs, t] };
                          }
                          return p;
                        }));
                        showToast(\`Added to playlist\`);
                     }}`;

code = code.replace(match, repl);
fs.writeFileSync('src/App.tsx', code);
console.log("History tab patched");
