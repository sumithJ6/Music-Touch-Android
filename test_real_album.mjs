import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  // Trying to get Eminem's "The Eminem Show" or similar
  const search = await ytmusic.search("The Eminem Show", "albums");
  console.log("Album search:", search[0]);
  if(search[0]) {
    try {
      const album = await ytmusic.getAlbum(search[0].albumId);
      console.log("getAlbum songs length:", album.songs.length);
    } catch(e) {
      console.log("getAlbum with albumId failed:", e.message);
    }
  }
})();
