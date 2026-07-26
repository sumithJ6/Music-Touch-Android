import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
// Some single's playlistId
const res = await ytmusic.getPlaylist('OLAK5uy_nl-XrT4Q4vuhtuzHGfIuY5a0Rao4J8LdM');
console.log(res.name, res.songs.length);
