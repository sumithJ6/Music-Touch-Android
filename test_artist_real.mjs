import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const artist = await ytmusic.getArtist("UCfM3nnHXQnAGsWeRywKzkhw");
  console.log("Albums:");
  if (artist.albums) {
     for (const a of artist.albums) {
       console.log(" -", a.name, a.albumId, a.playlistId);
     }
  }
})();
