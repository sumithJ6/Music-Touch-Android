const fs = require('fs');

let typesCode = fs.readFileSync('src/types.ts', 'utf8');
typesCode = typesCode.replace(
  /export interface YTArtist \{[^}]+\}/,
  `export interface YTArtist { name: string; browseId?: string; artistId?: string; }`
);
fs.writeFileSync('src/types.ts', typesCode);
