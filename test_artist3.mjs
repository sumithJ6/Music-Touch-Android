import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artist = await ytmusic.getArtist('UClYV6hHlupm_S_ObS1W-DYw');
for (let album of artist.topAlbums) {
  if (!album.albumId) {
    console.log("Missing albumId for", album.name, album.playlistId);
  }
}
for (let single of (artist.topSingles || [])) {
  if (!single.albumId) {
    console.log("Missing albumId for single", single.name, single.playlistId);
  }
}
console.log("Done checking");
