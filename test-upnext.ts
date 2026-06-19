import YTMusic from "ytmusic-api";
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.searchSongs("hello adele");
  if(res.length > 0) {
    const vId = res[0].videoId;
    console.log("Using videoId", vId);
    try {
        const upNexts = await yt.getUpNexts(vId);
        console.log("UpNexts keys:", Object.keys(upNexts[0] || {}));
        console.log("duration:", upNexts[0]?.duration);
        console.log("duration string:", typeof upNexts[0]?.duration);
        console.log((upNexts[0] as any).length);
    } catch(e) {
        console.error("upnext error", e);
    }
  }
}
run();
