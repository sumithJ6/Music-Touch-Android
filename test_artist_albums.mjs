import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("Eminem");
  const artist = search.find(x => x.type === "ARTIST");
  if(artist && artist.artistId) {
    const albums = await ytmusic.getArtistAlbums(artist.artistId);
    console.log(JSON.stringify(albums[0], null, 2));
  }
})();
