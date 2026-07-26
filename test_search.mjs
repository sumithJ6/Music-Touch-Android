import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.searchAlbums('Blinding Lights The Weeknd');
console.log(JSON.stringify(res.slice(0, 3), null, 2));
