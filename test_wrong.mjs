import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();

const albums = await ytmusic.searchAlbums('Hurry Up Tomorrow');
const firstAlbum = albums[0];
console.log("Search Result:");
console.log("Name:", firstAlbum.name, "ID:", firstAlbum.albumId, "Playlist:", firstAlbum.playlistId);

const fetchedAlbum = await ytmusic.getAlbum(firstAlbum.albumId);
console.log("\nFetched Album:");
console.log("Name:", fetchedAlbum.name);
