import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("Eminem");
  const artist = search.find(x => x.type === "ARTIST");
  if(artist && artist.artistId) {
    const albums = await ytmusic.getArtistAlbums(artist.artistId);
    console.log("Fetching album:", albums[0].albumId);
    try {
      const albumById = await ytmusic.getAlbum(albums[0].albumId);
      console.log("Tracks:", albumById.songs.length);
      console.log(albumById.songs[0].name);
    } catch(e) {
      console.log("Error:", e.message);
    }
  }
})();
