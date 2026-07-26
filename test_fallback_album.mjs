import YTMusic from "ytmusic-api";
(async () => {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const searchQ = "STANS (The Official Soundtrack) Eminem";
  const searchRes = await ytmusic.search(searchQ, "albums");
  console.log("Search results:", searchRes.length);
  if (searchRes.length > 0) {
    console.log("Found:", searchRes[0]);
  }
})();
