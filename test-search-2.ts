import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.search("adele");
  const s = res.find(r => r.type === "SONG");
  console.log("Keys:", Object.keys(s || {}));
  console.log("Song:", s);
}
run();
