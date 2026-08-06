const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const playlistsMatch = /<PlaylistsView[\s\S]*?currentTrackId=\{currentTrack\?.videoId\}\s*\/>/;
const playlistsRepl = `<PlaylistsView
               playlists={playlists}
               onPlayPlaylist={(p) => { if (p.songs.length) handlePlayTrack(p.songs[0]); }}
               onAddToQueue={handleAddToQueue}
               onCreatePlaylist={(name) => { setPlaylists(prev => [...prev, {id: Date.now().toString(), name, songs: [], createdAt: Date.now()}]); showToast('Playlist created'); }}
               onDeletePlaylist={(id) => setPlaylists(prev => prev.filter(p => p.id !== id))}
               onRemoveTrackFromPlaylist={(t, pId) => setPlaylists(prev => prev.map(p => {
                 if (p.id === pId) return { ...p, songs: p.songs.filter(s => s.videoId !== t.videoId) };
                 return p;
               }))}
               onPlayTrack={(t) => handlePlayTrack(t)}
               onAddToPlaylist={(t, pId) => {
                 setPlaylists(prev => prev.map(p => {
                   if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                   return p;
                 }));
                 showToast('Added to playlist');
               }}
               viewPlaylistsMode={'list'}
               setViewPlaylistsMode={() => {}}
            />`;
code = code.replace(playlistsMatch, playlistsRepl);

const settingsMatch = /<SettingsView[\s\S]*?setAiEnabled=\{setAiEnabled\}\s*\/>/;
const settingsRepl = `<SettingsView 
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={null}
               sleepTimerOption={0}
               handleSetSleepTimer={() => {}}
               onClearHistory={() => setHistory([])}
               onClearPlaylists={() => setPlaylists([])}
               showToast={showToast}
               activityLog={[]}
             />`;
code = code.replace(settingsMatch, settingsRepl);

fs.writeFileSync('src/App.tsx', code);
console.log("App views patched");
