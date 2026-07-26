import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  try {
     const playlist = await ytmusic.getPlaylist("UCedvOgsKFzcK3hA5taf3KoQ");
     console.log("Success! Songs length:", playlist.songs ? playlist.songs.length : (playlist.videos ? playlist.videos.length : 0));
     console.log("Playlist name:", playlist.name);
  } catch (e) {
     console.log("Failed:", e.message);
  }
})();
