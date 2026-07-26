import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const artist = await ytmusic.getArtist("UCedvOgsKFzcK3hA5taf3KoQ");
  console.log("Description:", artist.description ? artist.description.substring(0, 100) : "None");
})();
