import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const search = await ytmusic.search("The Death of Slim Shady (Coup De Grâce)", "albums");
  if(search.length > 0) {
    console.log("Found:", search[0].albumId);
  } else {
    console.log("Not found");
  }
})();
