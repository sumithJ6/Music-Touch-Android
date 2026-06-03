import YTMusic from "ytmusic-api";
import axios from "axios";

async function run() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const videos = await ytmusic.searchVideos("Never gonna give you up");
  console.log("Found", videos.length, "videos");
  
  for (let i = 0; i < 3; i++) {
    const v = videos[i];
    try {
      const res = await axios.get(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${v.videoId}&format=json`);
      console.log(`Video ${v.videoId} is embeddable:`, res.status === 200);
    } catch(e: any) {
      console.log(`Video ${v.videoId} is NOT embeddable`, e.message);
    }
  }
}
run().catch(console.error);
