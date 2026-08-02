const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf-8');

code = code.replace(/Explore Global Playlist Catalog/g, 'Explore Global Artisan Catalog');
code = code.replace(/Search millions of public playlists from the global music catalog curated by curators and users\./g, 'Discover hand-crafted collections curated by global enthusiasts.');
code = code.replace(/Global Playlist Catalog/g, 'Global Artisan Catalog');
code = code.replace(/Personal Collection/g, 'Personal Vault');
code = code.replace(/Import to My Playlists/g, 'Import to Vault');
code = code.replace(/Imported to Library/g, 'Imported to Vault');

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
