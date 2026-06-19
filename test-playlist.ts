import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const lists = await yt.searchPlaylists("chill");
  if(lists.length > 0) {
    const list = await yt.getPlaylistVideos(lists[0].playlistId);
    console.log("playlist video duration:", list[0]?.duration, typeof list[0]?.duration);
  }
}
run();
