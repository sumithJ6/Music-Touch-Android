import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artist = await ytmusic.getArtist('UClYV6hHlupm_S_ObS1W-DYw');
console.log(artist.topSingles[0]);
