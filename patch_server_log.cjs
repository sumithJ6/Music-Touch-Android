const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

code = code.replace(
  `const albumId = req.params.id;\n      if (!albumId) throw new Error("No album ID provided");\n      const album = await ytmusic.getAlbum(albumId);`,
  `const albumId = req.params.id;\n      console.log("Fetching album with ID:", albumId);\n      if (!albumId) throw new Error("No album ID provided");\n      const album = await ytmusic.getAlbum(albumId);`
);

fs.writeFileSync('server.ts', code);
