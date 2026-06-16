import YTMusic from "ytmusic-api";

async function run() {
  const ytmusic = new YTMusic();
  await ytmusic.initialize();
  const res = await ytmusic.search("taylor");
  console.log(JSON.stringify(res.slice(0, 2), null, 2));
}

run();
