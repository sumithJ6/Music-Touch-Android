import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const result = await yt.searchAlbums("Dark Side of the Moon");
  const albumId = result[0].albumId;
  const album = await yt.getAlbum(albumId);
  console.log(album.songs.map((s, idx) => `Song ${idx+1}: duration is ${s.duration} (type: ${typeof s.duration})`));
}
run();
