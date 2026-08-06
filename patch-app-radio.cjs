const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regex = /const handleAddToQueue = \(track: YTSong\) => \{[\s\S]*?showToast\("Added to queue"\);\s*\};/;

const radioCode = `
  const handleStartRadio = async (track: YTSong) => {
    showToast('Starting radio for ' + track.name + '...');
    try {
      const artistName = getArtistName(track.artist);
      const res = await fetch(\`/api/radio?track=\${encodeURIComponent(track.name)}&artist=\${encodeURIComponent(artistName)}\`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        setQueue(data.results);
        handlePlayTrack(track); // Start playing the track, the queue acts as "Up Next"
        showToast('Radio started');
      } else {
        showToast('Could not find radio tracks');
      }
    } catch (e) {
      showToast('Failed to start radio');
    }
  };

  const handleMoreLikeThis = (track: YTSong) => {
    const artistName = getArtistName(track.artist);
    setSearchQuery(artistName);
    setViewMode('search');
    showToast(\`Finding more from \${artistName}\`);
  };
`;

code = code.replace(regex, (match) => match + "\n" + radioCode);

// Replace placeholders in render
code = code.replace(/onStartRadio=\{\(t\) => showToast\('Radio started for ' \+ t\.name\)\}/g, "onStartRadio={handleStartRadio}");
code = code.replace(/onMoreLikeThis=\{\(t\) => showToast\('Finding more like ' \+ t\.name\)\}/g, "onMoreLikeThis={handleMoreLikeThis}");

fs.writeFileSync('src/App.tsx', code);
console.log("App radio patched with regex");
