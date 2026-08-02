const fs = require('fs');

function replaceFile(path, replacements) {
  let code = fs.readFileSync(path, 'utf-8');
  let hasImport = false;
  
  if (code.includes('import { LoadingState }')) hasImport = true;
  
  if (!hasImport) {
    // Add import right after the first import or react import
    code = code.replace(/(import .*?;)/, "$1\nimport { LoadingState } from './LoadingState';");
  }

  for (const [target, replacement] of replacements) {
    code = code.replace(target, replacement);
  }
  
  fs.writeFileSync(path, code);
}

replaceFile('src/components/SearchView.tsx', [
  [
    /<div className="flex-1 flex items-center justify-center py-20">\s*<Loader2 className="w-8 h-8 text-\[var\(--accent\)\] animate-spin" \/>\s*<\/div>/g,
    '<LoadingState className="flex-1 py-20" />'
  ]
]);

replaceFile('src/components/ArtistView.tsx', [
  [
    /return <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-\[var\(--accent\)\]" \/><\/div>;/g,
    'return <LoadingState className="flex-1" />;'
  ],
  [
    /<div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-\[var\(--accent\)\]" \/><\/div>/g,
    '<LoadingState className="py-12" />'
  ]
]);

replaceFile('src/components/AlbumView.tsx', [
  [
    /return <div className="flex-1 flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-\[var\(--accent\)\]" \/><\/div>;/g,
    'return <LoadingState className="flex-1" />;'
  ]
]);

replaceFile('src/components/PlaylistsView.tsx', [
  [
    /<div className="flex-1 flex items-center justify-center">\s*<Loader2 className="w-8 h-8 text-\[var\(--accent\)\] animate-spin" \/>\s*<\/div>/g,
    '<LoadingState className="flex-1" />'
  ]
]);

