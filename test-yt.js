import ytSearch from 'yt-search';
ytSearch({ videoId: 'dQw4w9WgXcQ' }).then(res => console.log(res.title)).catch(e => console.error(e));
