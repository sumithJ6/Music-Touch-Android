import axios from "axios";
async function run() {
  const instances = [
    "https://pipedapi.kavin.rocks",
    "https://piped-api.lunar.icu",
    "https://api.piped.projectsegfau.lt",
    "https://pipedapi.syncpundit.io"
  ];
  for (const url of instances) {
    try {
      console.log("Trying", url);
      const res = await axios.get(`${url}/streams/dQw4w9WgXcQ`, { timeout: 5000 });
      console.log("Audio streams:", res.data.audioStreams.length);
      console.log("SUCCESS on", url);
      return;
    } catch (e: any) {
      console.log("Error:", e.message);
    }
  }
}
run();
