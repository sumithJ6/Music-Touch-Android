import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.getAlbum('MPREb_4U7yfKKFZLv');
console.log(res.name, res.songs.length);
