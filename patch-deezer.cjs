const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

// Replace the Deezer logic in artists search map
code = code.replace(
  /const deezerRes = await fetch\(\`https:\/\/api\.deezer\.com\/search\/artist\?q=\$\{encodeURIComponent\(a\.artistName\)\}&limit=1\`\)\.then\(r => r\.json\(\)\);\n\s*if \(deezerRes\.data && deezerRes\.data\.length > 0 && deezerRes\.data\[0\]\.picture_medium\) \{\n\s*thumbnailUrl = deezerRes\.data\[0\]\.picture_medium;\n\s*\} else \{\n\s*const lookup = await fetch\(\`https:\/\/itunes\.apple\.com\/lookup\?id=\$\{a\.artistId\}&entity=album&limit=1\`\)\.then\(r => r\.json\(\)\);\n\s*const album = lookup\.results\?\.find\(\(r: any\) => r\.wrapperType === 'collection'\);\n\s*if \(album && album\.artworkUrl100\) \{\n\s*thumbnailUrl = album\.artworkUrl100\.replace\('100x100bb', '300x300bb'\);\n\s*\}\n\s*\}/g,
  `const lookup = await fetch(\`https://itunes.apple.com/lookup?id=\${a.artistId}&entity=album&limit=1\`).then(r => r.json());
        const album = lookup.results?.find((r: any) => r.wrapperType === 'collection');
        if (album && album.artworkUrl100) {
           thumbnailUrl = album.artworkUrl100.replace('100x100bb', '300x300bb');
        }`
);

// Replace the Deezer logic in artist info lookup
code = code.replace(
  /const deezerRes = await fetch\(\`https:\/\/api\.deezer\.com\/search\/artist\?q=\$\{encodeURIComponent\(artistInfo\.artistName\)\}&limit=1\`\)\.then\(r => r\.json\(\)\);\n\s*if \(deezerRes\.data && deezerRes\.data\.length > 0 && deezerRes\.data\[0\]\.picture_medium\) \{\n\s*thumbnailUrl = deezerRes\.data\[0\]\.picture_medium;\n\s*\} else \{\n\s*const lookup = await fetch\(\`https:\/\/itunes\.apple\.com\/lookup\?id=\$\{id\}&entity=album&limit=1\`\)\.then\(r => r\.json\(\)\);\n\s*const album = lookup\.results\?\.find\(\(r: any\) => r\.wrapperType === 'collection'\);\n\s*if \(album && album\.artworkUrl100\) \{\n\s*thumbnailUrl = album\.artworkUrl100\.replace\('100x100bb', '300x300bb'\);\n\s*\}\n\s*\}/g,
  `const lookup = await fetch(\`https://itunes.apple.com/lookup?id=\${id}&entity=album&limit=1\`).then(r => r.json());
         const album = lookup.results?.find((r: any) => r.wrapperType === 'collection');
         if (album && album.artworkUrl100) {
            thumbnailUrl = album.artworkUrl100.replace('100x100bb', '300x300bb');
         }`
);

fs.writeFileSync('server.ts', code);
