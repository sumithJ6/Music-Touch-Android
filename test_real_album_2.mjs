import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  try {
     const album = await ytmusic.getAlbum("OLAK5uy_mOqnA9c4p9dcWT15-cV4K0W37Q-BLDh50");
     console.log("Success with OLAK:", album.songs.length);
  } catch (e) {
     console.log("Failed with OLAK:", e.message);
  }
})();
