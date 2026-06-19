async function testPiped() {
  const videoId = "XqoanTj5pNY";
  const instances = [
    "https://pipedapi.kavin.rocks",
    "https://pipedapi.syncpundit.io",
    "https://api.piped.privacydev.net",
    "https://pipedapi.lunar.icu",
    "https://piped-api.garudalinux.org"
  ];
  
  for (const api of instances) {
    try {
      console.log("Testing:", api);
      const res = await fetch(`${api}/streams/${videoId}`);
      if (!res.ok) {
        console.log("Status:", res.status);
        continue;
      }
      const data = await res.json();
      console.log("Audio formats:", data.audioStreams?.length);
      console.log("Working api:", api);
      break;
    } catch (e) {
      console.log("Error:", e.message);
    }
  }
}
testPiped();
