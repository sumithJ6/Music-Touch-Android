const YTMusic = require('ytmusic-api').default;
const ytmusic = new YTMusic();
ytmusic.initialize().then(async () => {
  const searchQ = 'Blinding Lights The Weeknd';
  const res = await ytmusic.searchAlbums(searchQ);
  console.log(res);
});
