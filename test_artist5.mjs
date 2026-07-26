import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artist = await ytmusic.getArtist('UCNmpySxMDAMSUnUw1yYpgXQ'); // stillsilent.
console.log(artist.topSingles);
