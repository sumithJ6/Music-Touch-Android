import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  try {
     const playlist = await ytmusic.getPlaylist("OLAK5uy_mOqnA9c4p9dcWT15-cV4K0W37Q-BLDh50");
     console.log("Success with OLAK as Playlist! Songs:", playlist.songs ? playlist.songs.length : (playlist.videos ? playlist.videos.length : 0));
  } catch (e) {
     console.log("Failed with OLAK as Playlist:", e.message);
  }
})();
