import YTMusic from "ytmusic-api";
async function main() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const albums = await ytmusic.searchAlbums("Dark Side of the Moon");
  console.log("Album item:");
  console.log(albums[0]);
  const artists = await ytmusic.searchArtists("Pink Floyd");
  console.log("Artist item:");
  console.log(artists[0]);
}
main();
