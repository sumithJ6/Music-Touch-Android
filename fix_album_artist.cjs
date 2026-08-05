const fs = require('fs');

['src/components/AlbumView.tsx', 'src/components/ArtistView.tsx'].forEach(file => {
  let code = fs.readFileSync(file, 'utf8');
  code = code.replace(/downloadedIds=\{.*?\}\n/g, '');
  code = code.replace(/onDownload=\{.*?\}\n/g, '');
  fs.writeFileSync(file, code);
});
