import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const albums = await ytmusic.getArtistAlbums("UCedvOgsKFvrp3NcXc3zLUbg"); // Eminem
  console.log("Found albums:", albums.length);
  if(albums.length > 0) {
    console.log("Album 1:", albums[0]);
  }
})();
