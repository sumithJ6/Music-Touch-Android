import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const artist = await ytmusic.getArtist("UCedvOgsKFzcK3hA5taf3KoQ");
  console.log("Artist name:", artist.name);
  console.log("Top Songs:", artist.topSongs ? artist.topSongs.length : 0);
  if (artist.albums) {
     console.log("Albums array length:", artist.albums.length);
     console.log("Album 1:", artist.albums[0]);
  } else {
     console.log("No albums array");
  }
})();
