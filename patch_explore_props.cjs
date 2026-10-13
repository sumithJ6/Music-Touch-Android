const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf8');

code = code.replace(/history: YTSong\[\];/, "history: YTSong[];\n  playlists?: any[];\n  onAddToPlaylist?: (track: any, playlistId: string) => void;\n  onCreatePlaylistWithTrack?: (track: any) => void;");

code = code.replace(/export function ExploreView\(\{ onPlayTrack, onAddToQueue, history, activityLog, onArtistClick, config \}: ExploreViewProps\) \{/, "export function ExploreView({ onPlayTrack, onAddToQueue, history, activityLog, onArtistClick, config, playlists, onAddToPlaylist, onCreatePlaylistWithTrack }: ExploreViewProps) {");

code = code.replace(/<TrackList([^>]*?)tracks=\{exploreData\}/g, "<TrackList$1tracks={exploreData}\n            playlists={playlists}\n            onAddToPlaylist={onAddToPlaylist}\n            onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}");

code = code.replace(/<TrackList([^>]*?)tracks=\{aiRecommendations\}/g, "<TrackList$1tracks={aiRecommendations}\n              playlists={playlists}\n              onAddToPlaylist={onAddToPlaylist}\n              onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}");

fs.writeFileSync('src/components/ExploreView.tsx', code);

// Now patch App.tsx
let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(/<ExploreView([^>]*?)activityLog=\{history\}/g, "<ExploreView$1activityLog={history}\n              playlists={playlists}\n              onAddToPlaylist={(t, pId) => {\n                setPlaylists(prev => prev.map(p => p.id === pId ? { ...p, songs: [...p.songs, t] } : p));\n                showToast(\"Added to playlist\");\n              }}\n              onCreatePlaylistWithTrack={handleCreatePlaylistWithTrack}");
fs.writeFileSync('src/App.tsx', appCode);

