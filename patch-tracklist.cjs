const fs = require('fs');
let code = fs.readFileSync('src/components/TrackList.tsx', 'utf-8');

code = code.replace(
  /onRemove\?: \(track: YTSong\) => void;/g,
  "onRemove?: (track: YTSong) => void;\n  onMoveUp?: (track: YTSong, index: number) => void;\n  onMoveDown?: (track: YTSong, index: number) => void;"
);

code = code.replace(
  /onRemove,\n/g,
  "onRemove,\n  onMoveUp,\n  onMoveDown,\n"
);

// We need to pass them to TrackActionsMenu or render buttons next to the track
code = code.replace(
  /onRemove=\{onRemove\}\n/g,
  "onRemove={onRemove}\n              onMoveUp={onMoveUp ? () => onMoveUp(track, index) : undefined}\n              onMoveDown={onMoveDown ? () => onMoveDown(track, index) : undefined}\n"
);

fs.writeFileSync('src/components/TrackList.tsx', code);
