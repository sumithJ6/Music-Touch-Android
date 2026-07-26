import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.getPlaylist('VLOLAK5uy_nl-XrT4Q4vuhtuzHGfIuY5a0Rao4J8LdM');
console.log(res.name, res.songs.length);
