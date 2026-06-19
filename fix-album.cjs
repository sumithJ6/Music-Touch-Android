const fs = require('fs');
let content = fs.readFileSync('src/components/TrackList.tsx', 'utf8');

content = content.replace(
  /\{\/\* Album \*\/\}\s*<div className="w-\[20%\] sm:w-\[25%\] md:w-1\/3 text-\[var\(--text-secondary\)\] text-\[10px\] sm:text-xs md:text-sm truncate pr-2 sm:pr-4 font-medium group-hover:text-\[var\(--text-primary\)\] transition">\s*\{track\.album\?\.name \|\| ''\}\s*<\/div>/,
  ''
);

fs.writeFileSync('src/components/TrackList.tsx', content);
