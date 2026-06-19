import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.searchAlbums("adele 21");
  const pl = await yt.getAlbum(res[0].albumId);
  console.log(pl.songs.slice(0, 5).map((s:any) => s.duration));
}
run();
