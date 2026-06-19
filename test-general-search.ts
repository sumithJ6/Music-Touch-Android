import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.search("adele songs");
  const songs = res.filter(r => r.type === "SONG");
  console.log(songs.slice(0, 5).map((s:any) => s.duration));
}
run();
