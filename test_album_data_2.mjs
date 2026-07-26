import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  
  // Eminem's artist ID is UCfM3nnHXQnAGsWeRywKzkhw
  const albums = await ytmusic.getArtistAlbums("UCfM3nnHXQnAGsWeRywKzkhw");
  console.log("Found albums:", albums.length);
  if(albums.length > 0) {
    console.log("First album name:", albums[0].title || albums[0].name, "albumId:", albums[0].albumId, "playlistId:", albums[0].playlistId);
    try {
      const albumById = await ytmusic.getAlbum(albums[0].albumId || albums[0].playlistId);
      console.log("getAlbum songs length:", albumById.songs ? albumById.songs.length : "undefined");
      if(albumById.songs) {
         console.log("First song:", albumById.songs[0].name);
      }
    } catch(e) {
      console.log("getAlbum Failed!", e.message);
    }
  }
})();
