import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const songs = await yt.searchSongs("hello adele");
  console.log("SearchSongs:");
  console.log(songs.map((s, idx) => `Song ${idx+1}: duration is ${s.duration} (type: ${typeof s.duration})`));
  const result = await yt.search("adele");
  console.log("Search:");
  console.log(result.filter(r => r.type === "SONG").map((s, idx) => `Song ${idx+1}: duration is ${s.duration} (type: ${typeof s.duration})`));
}
run();
