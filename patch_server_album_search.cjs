const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const replacement = `let albumId = req.params.id;
      const title = req.query.title as string;
      const artist = req.query.artist as string;

      if ((albumId.startsWith("OLAK") || albumId.startsWith("VL") || albumId.startsWith("UC")) && title) {
         try {
            const searchQ = title + (artist ? " " + artist : "");
            console.log("Fallback search for album:", searchQ);
            const searchRes = await ytmusic.search(searchQ, "albums");
            if (searchRes && searchRes.length > 0 && searchRes[0].albumId) {
               console.log("Found real albumId:", searchRes[0].albumId);
               albumId = searchRes[0].albumId;
            }
         } catch (e) {
            console.warn("Fallback search failed", e);
         }
      }

      let album;
      try {
        album = await ytmusic.getAlbum(albumId);
      } catch (err) {
        console.warn("getAlbum failed, trying getPlaylist for:", albumId);
        album = await ytmusic.getPlaylist(albumId);
      }`;

code = code.replace(
  `const albumId = req.params.id;\n      console.log("Fetching album with ID:", albumId);\n      if (!albumId) throw new Error("No album ID provided");\n      let album;\n      try {\n        album = await ytmusic.getAlbum(albumId);\n      } catch (err) {\n        console.warn("getAlbum failed, trying getPlaylist for:", albumId);\n        album = await ytmusic.getPlaylist(albumId);\n      }`,
  replacement
);

fs.writeFileSync('server.ts', code);
