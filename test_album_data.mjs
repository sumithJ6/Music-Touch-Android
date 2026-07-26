import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("Eminem");
  const artist = search.find(x => x.type === "ARTIST");
  if(artist && artist.artistId) {
    const albums = await ytmusic.getArtistAlbums(artist.artistId);
    console.log("Found albums:", albums.length);
    if(albums.length > 0) {
      console.log("First album:", albums[0].name, "albumId:", albums[0].albumId, "playlistId:", albums[0].playlistId);
      try {
        const albumById = await ytmusic.getAlbum(albums[0].albumId);
        console.log("getAlbum songs length:", albumById.songs.length);
        console.log("First song:", albumById.songs[0].name);
      } catch(e) {
        console.log("getAlbum with albumId Failed!", e.message);
      }
      try {
        const albumByPlaylist = await ytmusic.getPlaylist(albums[0].playlistId);
        console.log("getPlaylist songs length:", albumByPlaylist.songs.length);
        console.log("First song:", albumByPlaylist.songs[0].name);
      } catch (e) {
        console.log("getPlaylist failed", e.message);
      }
    }
  }
})();
