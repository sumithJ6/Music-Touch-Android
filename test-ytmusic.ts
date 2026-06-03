import YTMusic from "ytmusic-api";
async function run() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const songs = await ytmusic.searchSongs("Never gonna give you up");
  console.log("Found", songs.length, "songs");
  console.log("First song videoId:", songs[0]?.videoId);
}
run().catch(console.error);
