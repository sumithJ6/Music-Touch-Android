const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const match = /<QueueList\s*queue=\{queue\}[\s\S]*?onRemove=\{\(i\) => setQueue\(prev => prev\.filter\(\(\_, idx\) => idx !== i\)\)\}/;
const repl = `<QueueList 
                     queue={queue}
                     currentTrackIndex={null}
                     onPlay={(i) => {
                       const track = queue[i];
                       setQueue(prev => prev.filter((_, idx) => idx !== i));
                       handlePlayTrack(track);
                     }}
                     onReorder={setQueue}
                     onRemove={(i) => setQueue(prev => prev.filter((_, idx) => idx !== i))}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                          return p;
                        }));
                        showToast('Added to playlist');
                     }}`;

code = code.replace(match, repl);
fs.writeFileSync('src/App.tsx', code);
console.log("Queue props patched");
