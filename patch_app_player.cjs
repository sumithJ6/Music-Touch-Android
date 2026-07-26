const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `<Player \n        currentTrack={currentTrack}`,
  `<Player \n        currentTrack={currentTrack}\n        onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}`
);

fs.writeFileSync('src/App.tsx', code);
