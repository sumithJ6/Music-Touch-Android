import fs from 'fs';

const code = fs.readFileSync('src/App.tsx', 'utf8');
const searchStr = `onArtistClick={(id) => { setSelectedArtistId(id); setViewMode('artist'); }}`;

// We will split the file line by line and if a line contains it multiple times, we replace.
// Actually, it might be across multiple lines. Let's just find tags and dedup properties.

let newCode = code;
while (newCode.includes(searchStr + '\n            ' + searchStr)) {
  newCode = newCode.replace(searchStr + '\n            ' + searchStr, searchStr);
}

fs.writeFileSync('src/App.tsx', newCode);
