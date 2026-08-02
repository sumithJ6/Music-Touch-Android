const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

code = code.replace(
  /<PlaylistsView\s+onArtistClick/g,
  '<PlaylistsView\n            setViewMode={setViewMode}\n            onArtistClick'
);

code = code.replace(
  /<SettingsView\s+aiEnabled/g,
  '<SettingsView\n            onOpenPrivateServer={() => setViewMode("private")}\n            aiEnabled'
);

fs.writeFileSync('src/App.tsx', code);
