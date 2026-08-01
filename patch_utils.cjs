const fs = require('fs');

let content = fs.readFileSync('src/utils.ts', 'utf-8');

content = `export function getArtistName(artist: any): string {
  if (!artist) return "Unknown Artist";
  if (typeof artist === "string") {
    if (/^\\d+:\\d+$/.test(artist)) return "Unknown Artist";
    return artist;
  }
  if (Array.isArray(artist)) {
    if (artist.length === 0) return "Unknown Artist";
    const mapped = artist
      .map((a: any) => {
        if (!a) return "";
        if (typeof a === "string") {
          if (/^\\d+:\\d+$/.test(a)) return "";
          return a;
        }
        if (typeof a === "object" && a.name) {
          if (/^\\d+:\\d+$/.test(a.name)) return ""; // skip time string
          return a.name;
        }
        return "";
      })
      .filter(Boolean)
      .join(", ");
    return mapped || "Unknown Artist";
  }
  if (typeof artist === "object") {
    if (artist.name) {
      if (/^\\d+:\\d+$/.test(artist.name)) return "Unknown Artist";
      return artist.name;
    }
    return "Unknown Artist";
  }
  return "Unknown Artist";
}

export function cleanSongTitle(title: string): string {
  if (!title) return '';
  let cleaned = title.replace(/\\s*[\\(\\[][^\\)\\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq|restored|high definition|4k|feat|ft\\.)[\\)\\]]\\s*/gi, '');
  cleaned = cleaned.replace(/\\s*-\\s*(?:remastered|remaster|live|official|restored|hd).*/gi, '');
  cleaned = cleaned.replace(/\\s+(remastered( \\d{4})?|restored|hd|hq|4k)$/gi, '');
  return cleaned.trim() || title;
}
`;

fs.writeFileSync('src/utils.ts', content);
