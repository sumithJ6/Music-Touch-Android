import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.searchAlbums('sparks (ambient version) stillsilent.');
console.log(res[0]);
