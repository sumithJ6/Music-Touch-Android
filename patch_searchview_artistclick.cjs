const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf8');

code = code.replace(
  `<TrackList `,
  `<TrackList onArtistClick={onArtistClick} `
);

fs.writeFileSync('src/components/SearchView.tsx', code);
