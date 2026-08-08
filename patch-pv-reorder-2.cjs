const fs = require('fs');

let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

const insertCode = `
  const handleReorder = (oldIndex: number, newIndex: number) => {
    if (!selectedPlaylist || !onUpdatePlaylist) return;
    const newSongs = [...selectedPlaylist.songs];
    const [removed] = newSongs.splice(oldIndex, 1);
    newSongs.splice(newIndex, 0, removed);
    const updated = { ...selectedPlaylist, songs: newSongs };
    setSelectedPlaylist(updated);
    onUpdatePlaylist(updated.id, { songs: newSongs });
  };
`;

code = code.replace(/const handleMoveUp = \(track: YTSong, index: number\) => \{/, insertCode + "\n  const handleMoveUp = (track: YTSong, index: number) => {");

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
