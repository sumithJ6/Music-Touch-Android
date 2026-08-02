const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf-8');

const moveUpFunction = `
  const handleMoveUp = (track: YTSong, index: number) => {
    if (!selectedPlaylist || index === 0 || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const temp = newSongs[index - 1];
    newSongs[index - 1] = newSongs[index];
    newSongs[index] = temp;
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };
`;

const moveDownFunction = `
  const handleMoveDown = (track: YTSong, index: number) => {
    if (!selectedPlaylist || index === selectedPlaylist.songs.length - 1 || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const temp = newSongs[index + 1];
    newSongs[index + 1] = newSongs[index];
    newSongs[index] = temp;
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };
`;

if (!code.includes('handleMoveUp')) {
  code = code.replace(
    'const handlePlayFromPlaylist =',
    moveUpFunction + '\n' + moveDownFunction + '\n  const handlePlayFromPlaylist ='
  );
}

// Pass to TrackList
code = code.replace(
  /<TrackList\n([^>]*?)\s+onRemove=\{selectedPlaylist.isLocal \? \(track\) => onRemoveTrackFromPlaylist\(track, selectedPlaylist.id\) : undefined\}/g,
  `<TrackList\n$1 onRemove={selectedPlaylist.isLocal ? (track) => onRemoveTrackFromPlaylist(track, selectedPlaylist.id) : undefined}\n            onMoveUp={selectedPlaylist.isLocal ? handleMoveUp : undefined}\n            onMoveDown={selectedPlaylist.isLocal ? handleMoveDown : undefined}`
);

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
