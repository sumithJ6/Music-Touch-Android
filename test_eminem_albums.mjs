import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const albums = await ytmusic.getArtistAlbums("UCedvOgsKFzcK3hA5taf3KoQ");
  console.log("Albums:", albums.slice(0, 5).map(a => `${a.name} (albumId: ${a.albumId}, playlistId: ${a.playlistId})`));
})();
