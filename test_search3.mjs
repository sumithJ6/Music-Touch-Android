import YTMusic from 'ytmusic-api';
const ytmusic = new YTMusic();
await ytmusic.initialize();
const res = await ytmusic.searchAlbums('Blinding Lights The Weeknd');
const single = res.find(r => r.name.toLowerCase() === 'blinding lights' && r.artist.name.toLowerCase() === 'the weeknd');
if (single) console.log(single);
else console.log('Not found in top results. Total results:', res.length);
