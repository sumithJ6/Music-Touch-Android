import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  try {
     const p = await ytmusic.getPlaylist("OLAK5uy_m1hLxam4h2SyERguYUm9_wXx_RxgBVBJg");
     console.log("Success getPlaylist! Songs:", p.songs ? p.songs.length : (p.videos ? p.videos.length : 0));
  } catch (e) {
     console.log("Failed getPlaylist:", e.message);
  }
})();
