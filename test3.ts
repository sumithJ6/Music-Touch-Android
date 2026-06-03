import axios from "axios";
async function run() {
  try {
    const res = await axios.get("https://pipedapi.kavin.rocks/streams/dQw4w9WgXcQ");
    console.log("Audio streams:", res.data.audioStreams.length);
    console.log("First stream url:", res.data.audioStreams[0].url.substring(0, 50) + "...");
  } catch (e: any) {
    console.log("Error:", e.message);
  }
}
run();
