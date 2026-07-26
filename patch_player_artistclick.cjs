const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

code = code.replace(
  `interface PlayerProps {\n  currentTrack: YTSong | null;`,
  `interface PlayerProps {\n  currentTrack: YTSong | null;\n  onArtistClick?: (id: string) => void;`
);

code = code.replace(
  `export function Player({ \n  currentTrack, `,
  `export function Player({ \n  currentTrack, \n  onArtistClick, `
);

// find where artist name is rendered in Player.tsx
code = code.replace(
  `<div className="text-[10px] md:text-sm text-zinc-400 font-medium truncate">{currentTrack.artist.name}</div>`,
  `<div className="text-[10px] md:text-sm text-zinc-400 font-medium truncate hover:underline cursor-pointer" onClick={(e) => { e.stopPropagation(); if (onArtistClick && currentTrack.artist.artistId) onArtistClick(currentTrack.artist.artistId); }}>{currentTrack.artist.name}</div>`
);

fs.writeFileSync('src/components/Player.tsx', code);
