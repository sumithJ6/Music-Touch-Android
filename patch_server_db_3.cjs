const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

// The replacement was duplicated:
// activeDevices: account.activeDevices || []
// got replaced twice, so there are two blocks.
// Let's just fix it by replacing the block of 4 lines with a regex.
content = content.replace(/searchHistory: account\.searchHistory \|\| \[\],\s*followedArtists: account\.followedArtists \|\| \[\],\s*savedAlbums: account\.savedAlbums \|\| \[\],\s*searchHistory: account\.searchHistory \|\| \[\],\s*followedArtists: account\.followedArtists \|\| \[\],\s*savedAlbums: account\.savedAlbums \|\| \[\]/g, 
  "searchHistory: account.searchHistory || [],\n          followedArtists: account.followedArtists || [],\n          savedAlbums: account.savedAlbums || []");

fs.writeFileSync('server.ts', content);
