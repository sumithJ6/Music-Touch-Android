import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const playlist = await ytmusic.getPlaylist("RDCLAK5uy_nDL8KeBrUagwyISwNmyEiSfYgz1gVCesg");
  console.log(Object.keys(playlist));
  console.log(playlist.songs.length);
})();
