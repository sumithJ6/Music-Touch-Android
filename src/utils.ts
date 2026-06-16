export function getArtistName(artist: any): string {
  if (!artist) return "Unknown Artist";
  if (typeof artist === "string") return artist;
  if (Array.isArray(artist)) {
    if (artist.length === 0) return "Unknown Artist";
    return artist
      .map((a: any) => {
        if (!a) return "";
        if (typeof a === "string") return a;
        if (typeof a === "object" && a.name) return a.name;
        return "";
      })
      .filter(Boolean)
      .join(", ") || "Unknown Artist";
  }
  if (typeof artist === "object") {
    if (artist.name) return artist.name;
    return "Unknown Artist";
  }
  return "Unknown Artist";
}

export function cleanSongTitle(title: string): string {
  if (!title) return '';
  const cleaned = title.replace(/\s*[\(\[][^\)\]]*(official|music|lyric|video|audio|visualizer|live|remaster|hd|hq)[\)\]]\s*/gi, '').trim();
  return cleaned || title;
}
