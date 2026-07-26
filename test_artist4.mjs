import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const artists = ['UCIOzVH6F6iE_qpzIBDkJAyA', 'UC2XyG7mP-cK9-Tf8WbI-30g'];
for (let id of artists) {
  const artist = await ytmusic.getArtist(id);
  console.log('Checking artist', artist.name);
  for (let a of (artist.topAlbums || [])) {
    if (!a.albumId) console.log("Missing albumId for", a.name, a.playlistId);
  }
  for (let s of (artist.topSingles || [])) {
    if (!s.albumId) console.log("Missing albumId for", s.name, s.playlistId);
  }
}
