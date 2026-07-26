import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.searchSongs('Blinding Lights');
console.log(JSON.stringify(res[0], null, 2));
