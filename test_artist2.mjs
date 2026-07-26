import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artist = await ytmusic.getArtist('UClYV6hHlupm_S_ObS1W-DYw');
console.log(JSON.stringify(artist, null, 2).slice(0, 500));
console.log('topAlbums:', artist.topAlbums ? artist.topAlbums.length : 'none');
console.log('topSingles:', artist.topSingles ? artist.topSingles.length : 'none');
if (artist.topAlbums) console.log(artist.topAlbums[0]);
