async function test() {
  const res = await fetch("http://localhost:3000/api/ytmusic/related-songs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentSong: { videoId: "SzJXikN_4wA" } })
  });
  console.log(res.status);
  console.log(await res.text());
}
test();
