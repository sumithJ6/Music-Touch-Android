const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const radioState = `  const [radioTracks, setRadioTracks] = useState<{ title: string; tracks: YTSong[] } | null>(null);`;
if (!appCode.includes('setRadioTracks')) {
  appCode = appCode.replace(/const \[viewMode, setViewMode\] = useState/, radioState + "\n  const [viewMode, setViewMode] = useState");
}

appCode = appCode.replace(/<PlaylistsView([^>]*?)onOpenHistory=\{\(\) \=\> setViewMode\('history'\)\}/g, `<PlaylistsView$1onOpenHistory={() => setViewMode('history')}\n               onOpenRadio={() => setViewMode('radio')}`);

appCode = appCode.replace(/const handleStartRadio = async \(track: YTSong\) \=\> \{[\s\S]*?\}\;/m, `const handleStartRadio = async (track: YTSong) => {
    showToast('Starting radio for ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(\`/api/radio?track=\${encodeURIComponent(track.name)}&artist=\${encodeURIComponent(artistName)}\`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: \`\${track.name} Radio\`, tracks: data.results });
        setViewMode('radio');
        showToast('Radio generated');
      } else {
        showToast('Could not find radio tracks');
      }
    } catch (e) {
      showToast('Failed to start radio');
    }
  };`);

appCode = appCode.replace(/const handleMoreLikeThis = \(track: YTSong\) \=\> \{[\s\S]*?\}\;/m, `const handleMoreLikeThis = async (track: YTSong) => {
    showToast('Finding similar tracks to ' + track.name + '...');
    try {
      const artistName = Array.isArray(track.artist) ? track.artist[0]?.name : track.artist?.name || 'Unknown Artist';
      const res = await fetch(\`/api/radio?track=\${encodeURIComponent(track.name)}&artist=\${encodeURIComponent(artistName)}\`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        setRadioTracks({ title: \`More Like \${track.name}\`, tracks: data.results });
        setViewMode('radio');
        showToast('Found similar tracks');
      } else {
        showToast('Could not find similar tracks');
      }
    } catch (e) {
      showToast('Failed to find similar tracks');
    }
  };`);

const radioView = `          {viewMode === 'radio' && (
             <div className="max-w-4xl mx-auto pb-24">
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">{radioTracks?.title || 'Song Radio'}</h2>
               </div>
               {!radioTracks || radioTracks.tracks.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">No radio session active. Start a radio from any track!</div>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] overflow-hidden">
                   <TrackList
                     tracks={radioTracks.tracks}
                     currentTrackId={currentTrack?.videoId}
                     onPlay={(track, idx) => {
                       handlePlayTrack(track);
                       setQueue(radioTracks.tracks.slice(idx + 1));
                     }}
                     onAddToQueue={handleAddToQueue}
                     onStartRadio={handleStartRadio}
                     onMoreLikeThis={handleMoreLikeThis}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                          return p;
                        }));
                        showToast("Added to playlist");
                     }}
                     onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}
                     onAlbumClick={handleAlbumClick}
                     onArtistClick={handleArtistClick}
                   />
                 </div>
               )}
             </div>
          )}
`;

if (!appCode.includes(`viewMode === 'radio'`)) {
  appCode = appCode.replace(/\{viewMode === 'history' && \(/, radioView + "\n          {viewMode === 'history' && (");
}

appCode = appCode.replace(/viewMode: 'explore' \| 'search' \| 'liked' \| 'queue' \| 'history' \| 'downloads' \| 'playlists' \| 'settings' \| 'album' \| 'artist' \| 'private' \| 'admin'/g, "viewMode: 'explore' | 'search' | 'liked' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist' | 'private' | 'admin' | 'radio'");

fs.writeFileSync('src/App.tsx', appCode);

// Now patch PlaylistsView.tsx
let playlistsCode = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

if (!playlistsCode.includes('onOpenRadio?: () => void;')) {
  playlistsCode = playlistsCode.replace(/onOpenHistory\?: \(\) \=\> void;/, "onOpenHistory?: () => void;\n onOpenRadio?: () => void;");
}

playlistsCode = playlistsCode.replace(/export function PlaylistsView\(\{ onOpenHistory, playlists, onPlayPlaylist, onCreatePlaylist,/, "export function PlaylistsView({ onOpenHistory, onOpenRadio, playlists, onPlayPlaylist, onCreatePlaylist,");

const cards = `
 {/* History Card */}
 {onOpenHistory && (
 <div
 onClick={onOpenHistory}
 className="group bg-[var(--surface-raised)]/60 hover:bg-[var(--border-str)]/80 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-md hover:shadow-[var(--accent)]/2 transition-all duration-300 relative overflow-hidden"
 >
 <div className="w-16 h-16 rounded-xl shadow group-hover:scale-105 transition-transform duration-300 bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
 <History className="w-8 h-8 text-[var(--accent)]" />
 </div>
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">History</h4>
 <p className="text-[var(--text-muted)] text-xs mt-0.5">Your recently played tracks</p>
 </div>
 </div>
 )}

 {/* Song Radio Card */}
 {onOpenRadio && (
 <div
 onClick={onOpenRadio}
 className="group bg-[var(--surface-raised)]/60 hover:bg-[var(--border-str)]/80 border border-[var(--border-str)] rounded-2xl p-4 flex gap-4 items-center cursor-pointer hover:border-[var(--accent)]/20 shadow-md hover:shadow-[var(--accent)]/2 transition-all duration-300 relative overflow-hidden"
 >
 <div className="w-16 h-16 rounded-xl shadow group-hover:scale-105 transition-transform duration-300 bg-[var(--accent)]/20 flex items-center justify-center shrink-0">
 <Sparkles className="w-8 h-8 text-[var(--accent)]" />
 </div>
 <div className="flex-1 min-w-0">
 <h4 className="text-[var(--text-primary)] text-sm font-bold leading-tight group-hover:text-[var(--accent)] transition-colors">Song Radio</h4>
 <p className="text-[var(--text-muted)] text-xs mt-0.5">Your AI-generated stations</p>
 </div>
 </div>
 )}
`;

playlistsCode = playlistsCode.replace(/\{playlists\.map\(\(playlist, idx\) \=\> \{/, cards + "\n {playlists.map((playlist, idx) => {");

fs.writeFileSync('src/components/PlaylistsView.tsx', playlistsCode);
