const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `const album = await ytmusic.getAlbum(albumId);\n      res.json(album);`,
  `let album;\n      try {\n        album = await ytmusic.getAlbum(albumId);\n      } catch (err) {\n        console.warn("getAlbum failed, trying getPlaylist for:", albumId);\n        album = await ytmusic.getPlaylist(albumId);\n      }\n      res.json(album);`
);

fs.writeFileSync('server.ts', code);
