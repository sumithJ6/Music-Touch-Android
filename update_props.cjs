const fs = require('fs');

let playerBody = fs.readFileSync('src/components/Player.tsx', 'utf8');

playerBody = playerBody.replace(
  'isLiked?: boolean;\n  onDurationUpdate?: (duration: number) => void;\n}',
  'isLiked?: boolean;\n  onDurationUpdate?: (duration: number) => void;\n  onDownloadOffline?: (track: YTSong) => void;\n}'
);

playerBody = playerBody.replace(
  'isLiked,\n  onDurationUpdate\n}: PlayerProps',
  'isLiked,\n  onDurationUpdate,\n  onDownloadOffline\n}: PlayerProps'
);

fs.writeFileSync('src/components/Player.tsx', playerBody);

let appBody = fs.readFileSync('src/App.tsx', 'utf8');
appBody = appBody.replace(
  'onToggleLike={handleToggleLike}\n          isLiked={isLiked}',
  'onToggleLike={handleToggleLike}\n          isLiked={isLiked}\n          onDownloadOffline={handleDownload}'
);
fs.writeFileSync('src/App.tsx', appBody);
console.log('Threaded onDownloadOffline down to Player');
