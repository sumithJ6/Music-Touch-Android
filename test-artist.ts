import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const artist = await yt.getArtist("UCRw0x9_EfawqmgDI2IgQLLg");
  console.log(artist.topSongs.slice(0, 2).map((s:any) => s.duration));
}
run();
