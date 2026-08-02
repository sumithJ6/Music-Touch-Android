const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf-8');

if (!code.includes('onUpdatePlaylist')) {
  code = code.replace(
    /onDeletePlaylist: \(id: string\) => void;/g,
    "onDeletePlaylist: (id: string) => void;\n  onUpdatePlaylist?: (id: string, updates: Partial<YTPlaylist>) => void;"
  );
  code = code.replace(
    /onDeletePlaylist,/g,
    "onDeletePlaylist,\n  onUpdatePlaylist,"
  );
}

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
