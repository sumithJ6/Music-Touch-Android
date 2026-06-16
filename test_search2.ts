import YTMusic from "ytmusic-api";

async function run() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const res = await ytmusic.search("taylor");
  console.log(res.length);
  console.log(res.map(r => r.type));
}

run();
