import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const searchQ = "The Marshall Mathers LP (25th Anniversary) Eminem";
  const searchRes = await ytmusic.search(searchQ, "albums");
  if (searchRes.length > 0) {
    console.log("Found:", searchRes[0]);
  }
})();
