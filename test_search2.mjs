import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.searchAlbums('After Hours The Weeknd');
console.log(JSON.stringify(res.slice(0, 1), null, 2));
