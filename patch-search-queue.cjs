const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const searchViewRegex = /<SearchView[\s\S]*?onPlay=\{\(track\) => handlePlayTrack\(track\)\}/;
const searchViewRepl = `<SearchView 
              query={searchQuery}
              activeTab={searchActiveTab}
              setActiveTab={setSearchActiveTab}
              onSearch={(q) => setSearchQuery(q)}
              onPlay={(track, idx) => {
                 handlePlayTrack(track);
                 if (searchResults.songs) {
                    const remaining = searchResults.songs.slice(idx + 1);
                    setQueue(remaining);
                 }
              }}`;
code = code.replace(searchViewRegex, searchViewRepl);

fs.writeFileSync('src/App.tsx', code);
console.log("Search queue patched");
