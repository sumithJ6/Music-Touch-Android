import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("STANS (The Official Soundtrack) Eminem", "albums");
  if(search.length > 0) {
    const id = search[0].albumId;
    console.log("search[0] albumId:", id);
    const album = await ytmusic.getAlbum(id);
    console.log("getAlbum songs:", album.songs.length);
  }
})();
