import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const searchPl = await yt.searchPlaylists("adele");
  const pl = await yt.getPlaylistVideos(searchPl[0].playlistId);
  console.log(pl.slice(0, 2).map((s:any) => s.duration));
}
run();
