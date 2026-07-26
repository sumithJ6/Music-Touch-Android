import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const artist = await ytmusic.getArtist("UCedvOgsKFzcK3hA5taf3KoQ");
  console.log(Object.keys(artist));
  console.log("Singles array:", artist.singles ? artist.singles.length : 0);
  console.log("Albums array:", artist.albums ? artist.albums.length : 0);
  console.log(artist);
})();
