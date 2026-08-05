import ytSearch from 'yt-search';

async function test() {
  const r = await ytSearch('taylor swift cruel summer audio');
  console.log(r.videos.slice(0, 3).map(v => ({ title: v.title, videoId: v.videoId, author: v.author.name })));
}
test();
