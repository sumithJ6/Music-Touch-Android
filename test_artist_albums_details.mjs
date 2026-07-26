import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("Eminem");
  const artist = search.find(x => x.type === "ARTIST");
  const albums = await ytmusic.getArtistAlbums(artist.artistId);
  console.log("Albums:");
  for (let i = 0; i < 5; i++) {
    console.log(`- ${albums[i].name} (albumId: ${albums[i].albumId}, playlistId: ${albums[i].playlistId})`);
  }
})();
