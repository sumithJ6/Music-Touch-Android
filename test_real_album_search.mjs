import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("The Eminem Show");
  const album = search.find(x => x.type === "ALBUM");
  console.log("Found album:", album);
  if(album && album.albumId) {
    try {
      const albumData = await ytmusic.getAlbum(album.albumId);
      console.log("getAlbum success! Songs:", albumData.songs.length);
    } catch(e) {
      console.log("getAlbum failed:", e.message);
    }
  }
})();
