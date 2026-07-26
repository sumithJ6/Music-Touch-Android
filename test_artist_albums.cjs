const YTMusic = require("ytmusic-api").default;
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const artist = await ytmusic.search("Eminem");
  if(artist && artist[0] && artist[0].artistId) {
    const albums = await ytmusic.getArtistAlbums(artist[0].artistId);
    console.log(JSON.stringify(albums[0], null, 2));
  }
})();
