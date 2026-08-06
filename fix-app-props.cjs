const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// handleStartRadio / handleMoreLikeThis
code = code.replace(/onStartRadio=\{handleStartRadio\}/, "onStartRadio={(t) => showToast('Radio started for ' + t.name)}");
code = code.replace(/onMoreLikeThis=\{handleMoreLikeThis\}/, "onMoreLikeThis={(t) => showToast('Finding more like ' + t.name)}");

// SearchView missing props
code = code.replace(/onAddToPlaylist=\{[\s\S]*?showToast\(\`Added to playlist\`\);\s*\}\}/, match => match + "\n              onCreatePlaylistWithTrack={(t) => showToast('Created playlist with ' + t.name)}\n              hasSearched={true}");

// PlaylistsView onPlay/onCreatePlaylist
code = code.replace(/onPlay=\{\(t\) => handlePlayTrack\(t\)\}/, "onPlayPlaylist={(p) => { if (p.songs.length) handlePlayTrack(p.songs[0]); }}");
code = code.replace(/onCreatePlaylist=\{handleCreatePlaylist\}/, "onCreatePlaylist={(name) => { setPlaylists(prev => [...prev, {id: Date.now().toString(), name, songs: [], createdAt: Date.now()}]); showToast('Playlist created'); }}");

// SettingsView missing props
code = code.replace(/setAiEnabled=\{setAiEnabled\}/, match => match + "\n               sleepSecondsLeft={null}\n               sleepTimerOption={0}\n               handleSetSleepTimer={() => {}}\n               onClearHistory={() => setHistory([])}\n               viewMode={viewMode}\n               setViewMode={setViewMode}");

fs.writeFileSync('src/App.tsx', code);
console.log("App props fixed");
