const fs = require('fs');
const path = require('path');
const filePath = path.join(__dirname, 'node_modules', 'ytmusic-api', 'dist', 'index.js');
if (!fs.existsSync(filePath)) {
  console.log("ytmusic-api not found");
  process.exit(0);
}
let code = fs.readFileSync(filePath, 'utf-8');
if (code.includes('PATCHED_PAGINATION_v4')) {
  console.log("Already patched v4");
  process.exit(0);
}

// 1. Fix getPlaylistVideos
code = code.replace(
  'while (!(continuation instanceof Array)) {',
  'while (typeof continuation === "string" && continuation) {'
);

// 2. Fix all search methods to use pagination
const searchMethods = ['search', 'searchSongs', 'searchVideos', 'searchArtists', 'searchAlbums', 'searchPlaylists'];
for (const method of searchMethods) {
  const methodRegex = new RegExp(`async ${method}\\(query\\) \\{\\s*const searchData = await this\\.constructRequest\\("search", \\{\\s*query,\\s*params: (.*)\\s*\\}\\);\\s*return traverseList\\(searchData, "musicResponsiveListItemRenderer"\\)\\.map\\(([\\s\\S]*?)\\)(.*?);\\s*\\}`);
  code = code.replace(methodRegex, `async ${method}(query) {
    const searchData = await this.constructRequest("search", {
      query,
      params: $1
    });
    const results = traverseList(searchData, "musicResponsiveListItemRenderer").map($2)$3;
    let continuation = traverse(searchData, "continuation");
    if (continuation instanceof Array) continuation = continuation[0];
    let pages = 0;
    while (typeof continuation === "string" && continuation && pages < 10) {
      pages++;
      try {
        const moreData = await this.constructRequest("search", {}, { continuation });
        results.push(...traverseList(moreData, "musicResponsiveListItemRenderer").map($2)$3);
        continuation = traverse(moreData, "continuation");
        if (continuation instanceof Array) continuation = continuation[0];
      } catch(e) { break; }
    }
    return results;
  }`);
}

// 3. Fix getArtistSongs
code = code.replace(
  /async getArtistSongs\(artistId\) \{[\s\S]*?\}\s*\)\s*;\s*\}/,
  `async getArtistSongs(artistId) {
    const artistData = await this.constructRequest("browse", {
      browseId: artistId
    });
    const browseToken = traverse(artistData, "musicShelfRenderer", "title", "browseId");
    if (browseToken instanceof Array) return [];
    const songsData = await this.constructRequest("browse", {
      browseId: browseToken
    });
    const songs = traverseList(songsData, "musicResponsiveListItemRenderer");
    let continueToken = traverse(songsData, "continuation");
    if (continueToken instanceof Array) continueToken = continueToken[0];
    let pages = 0;
    while (typeof continueToken === "string" && continueToken && pages < 10) {
      pages++;
      try {
        const moreSongsData = await this.constructRequest("browse", {}, { continuation: continueToken });
        songs.push(...traverseList(moreSongsData, "musicResponsiveListItemRenderer"));
        continueToken = traverse(moreSongsData, "continuation");
        if (continueToken instanceof Array) continueToken = continueToken[0];
      } catch(e) { break; }
    }
    return songs.map((s) => SongParser.parseArtistSong(s, { artistId, name: traverseString(artistData, "header", "title", "text") }));
  }`
);

// 4. Fix generic parsing where artist captures duration (e.g. "4:11")
// We replace 'const artist = columns.find(isArtist) || columns[3];' with:
code = code.replace(
  /const artist = columns\.find\(isArtist\) \|\| columns\[3\];/g,
  'let artist = columns.find(isArtist) || columns[3]; if (artist && traverseString(artist, "text").match(/^\\d{1,2}:\\d{2}(:\\d{2})?$/)) { artist = null; }'
);
code = code.replace(
  /const artist = columns\.find\(isArtist\) \|\| columns\[1\];/g,
  'let artist = columns.find(isArtist) || columns[1]; if (artist && traverseString(artist, "text").match(/^\\d{1,2}:\\d{2}(:\\d{2})?$/)) { artist = null; }'
);

code = "// PATCHED_PAGINATION_v4\n" + code;
fs.writeFileSync(filePath, code, 'utf-8');
console.log("Patched ytmusic-api successfully v4");
