import fs from 'fs';
import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.searchAlbums("adele 21");
  const pl = await yt.getAlbum(res[0].albumId);
  console.log(pl.songs.slice(0, 5).map((s:any) => s.duration));
  
  const searchPl = await yt.searchPlaylists("adele");
  const plVids = await yt.getPlaylistVideos(searchPl[0].playlistId);
  console.log("playlist", plVids.slice(0, 5).map((s:any) => s.duration));
  
  const searchSongs = await yt.search("adele songs");
  const filtered = searchSongs.filter(r => r.type === "SONG");
  console.log("general search", filtered.slice(0, 5).map((s:any) => s.duration));
}
run();
