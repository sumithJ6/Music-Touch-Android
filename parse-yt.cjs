const YTMusic = require('ytmusic-api');
async function run() {
  const yt = new YTMusic();
  await yt.initialize();
  const res = await yt.search('eminem');
  console.log(JSON.stringify(res.find(r => r.name === 'Mockingbird'), null, 2));
}
run();
