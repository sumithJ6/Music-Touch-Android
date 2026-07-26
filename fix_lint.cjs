const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf8');
serverCode = serverCode.replace(
  `const searchRes = await ytmusic.search(searchQ, "albums");
            if (searchRes && searchRes.length > 0 && searchRes[0].albumId) {
               console.log("Found real albumId:", searchRes[0].albumId);
               albumId = searchRes[0].albumId;
            }`,
  `const searchRes = await ytmusic.search(searchQ);
            const albumRes = searchRes.find(r => r.type === 'ALBUM') as any;
            if (albumRes && albumRes.albumId) {
               console.log("Found real albumId:", albumRes.albumId);
               albumId = albumRes.albumId;
            }`
);
fs.writeFileSync('server.ts', serverCode);

let typesCode = fs.readFileSync('src/types.ts', 'utf8');
typesCode = typesCode.replace(
  `export interface YTArtist { name: string; browseId?: string;}`,
  `export interface YTArtist { name: string; browseId?: string; artistId?: string; }`
);
fs.writeFileSync('src/types.ts', typesCode);

let appCode = fs.readFileSync('src/App.tsx', 'utf8');
appCode = appCode.replace(
  `  onAlbumClick={(id, title, artist) => { setSelectedAlbumId(id); setSelectedAlbumTitle(title || null); setSelectedAlbumArtist(artist || null); setViewMode('album'); }}\n />\n ) : viewMode === 'history'`,
  ` />\n ) : viewMode === 'history'`
);
fs.writeFileSync('src/App.tsx', appCode);

