const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf8');

code = code.replace(
  /onClick=\{\(\) => onAlbumClick && album\.albumId \? onAlbumClick\(album\.albumId\) : onSearch\(\`\$\{album\.name\} \$\{album\.artist\?\.name \|\| ''\}\`\)\}/g,
  `onClick={() => onAlbumClick && album.albumId ? onAlbumClick(album.albumId, album.name, album.artist?.name) : onSearch(\`\${album.name} \${album.artist?.name || ''}\`)}`
);

fs.writeFileSync('src/components/SearchView.tsx', code);
