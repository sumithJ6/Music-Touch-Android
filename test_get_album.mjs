import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("Eminem");
  const artist = search.find(x => x.type === "ARTIST");
  console.log("Artist Eminem:", artist);
  const albums = await ytmusic.getArtistAlbums(artist.artistId);
  console.log("Albums 0:", albums[0]);
})();
