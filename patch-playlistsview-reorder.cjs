const fs = require('fs');

let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

const handleMoveUpRegex = /const handleMoveUp = \(track: YTSong, index: number\) => \{[\s\S]*?\};\n\n  const handleMoveDown = \(track: YTSong, index: number\) => \{[\s\S]*?\};/;

const reorderFunction = `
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

code = code.replace(handleMoveUpRegex, reorderFunction);

const oldTrackListCodeRegex = /onMoveUp=\{isEditing && selectedPlaylist\.isLocal !== false \? handleMoveUp : undefined\}\n\s*onMoveDown=\{isEditing && selectedPlaylist\.isLocal !== false \? handleMoveDown : undefined\}/;

code = code.replace(oldTrackListCodeRegex, "onReorder={isEditing && selectedPlaylist.isLocal !== false ? handleReorder : undefined}");

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
