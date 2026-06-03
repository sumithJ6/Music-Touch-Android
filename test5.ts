import axios from "axios";
async function run() {
  try {
      const res = await axios.get(`https://api.piped.projectsegfau.lt/streams/dQw4w9WgXcQ`, { timeout: 5000 });
      console.log("Data:", res.data);
  } catch (e: any) {
      console.log("Error:", e.message);
  }
}
run();
