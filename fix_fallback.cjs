const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf8');

const oldFallback = `      if ((albumId.startsWith("OLAK") || albumId.startsWith("VL") || albumId.startsWith("UC")) && title) {
         try {
            const searchQ = title + (artist ? " " + artist : "");
            console.log("Fallback search for album:", searchQ);
            const searchRes = await ytmusic.search(searchQ);
            const albumRes = searchRes.find(r => r.type === 'ALBUM') as any;
            if (albumRes && albumRes.albumId) {
               console.log("Found real albumId:", albumRes.albumId);
               albumId = albumRes.albumId;
            }
         } catch (e) {
            console.warn("Fallback search failed", e);
         }
      }`;

const newFallback = `      if (!albumId.startsWith("MPREb_") && title) {
         try {
            const searchQ = title + (artist ? " " + artist : "");
            console.log("Fallback search for album:", searchQ);
            const searchRes = await ytmusic.searchAlbums(searchQ);
            
            // 1. Try to find an exact match for both title and artist
            let bestMatch = searchRes.find(a => 
                a.name.toLowerCase() === title.toLowerCase() && 
                (artist ? a.artist.name.toLowerCase() === artist.toLowerCase() : true)
            );
            
            // 2. Try exact title match
            if (!bestMatch) {
               bestMatch = searchRes.find(a => a.name.toLowerCase() === title.toLowerCase());
            }
            
            // 3. Fallback to first
            if (!bestMatch && searchRes.length > 0) {
               bestMatch = searchRes[0];
            }

            if (bestMatch && bestMatch.albumId) {
               console.log("Found real albumId:", bestMatch.albumId, "for", bestMatch.name);
               albumId = bestMatch.albumId;
            }
         } catch (e) {
            console.warn("Fallback search failed", e);
         }
      }`;

serverCode = serverCode.replace(oldFallback, newFallback);
fs.writeFileSync('server.ts', serverCode);

