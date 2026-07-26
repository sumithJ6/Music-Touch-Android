const fs = require('fs');

function replaceFile(path) {
  let code = fs.readFileSync(path, 'utf8');
  code = code.replace(
    /onAlbumClick\?: \(id: string\) => void;/g,
    `onAlbumClick?: (id: string, title?: string, artist?: string) => void;`
  );
  fs.writeFileSync(path, code);
}

replaceFile('src/components/SearchView.tsx');
replaceFile('src/components/PlaylistsView.tsx');
