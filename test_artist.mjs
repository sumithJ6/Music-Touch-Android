import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artist = await ytmusic.getArtist('UClYV6hHlupm_S_ObS1W-DYw');
console.log(artist.albums.map(a => a.name + " - " + a.browseId + " - " + a.playlistId).slice(0, 3));
