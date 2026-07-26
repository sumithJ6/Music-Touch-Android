import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  try {
     const album = await ytmusic.getAlbum("UCedvOgsKFzcK3hA5taf3KoQ");
     console.log("Success getAlbum on UC!", Object.keys(album));
     console.log("Songs:", album.songs.length);
  } catch(e) {
     console.log("Failed getAlbum on UC:", e.message);
  }
})();
