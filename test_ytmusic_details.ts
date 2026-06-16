import YTMusic from "ytmusic-api";
async function main() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  
  try {
    const album = await ytmusic.getAlbum("MPREb_nHbCAGX6uUL");
    console.log("Album:", album.name, album.songs?.length);
  } catch (e: any) {
    console.error("Album error:", e.message);
  }
  
  try {
    const artist = await ytmusic.getArtist("UCO6LS_5W7vqG9mALDNzSFug");
    console.log("Artist:", artist.name, artist.topSongs?.length);
  } catch (e: any) {
    console.error("Artist error:", e.message);
  }
}
main();
