import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf8');

const replacement = `  const handleRemoveDownload = async (track: YTSong) => {
    setDownloadedSongs(prev => prev.filter(t => t.videoId !== track.videoId));
    try {
      const { removeCachedAudio } = await import('./lib/cache');
      await removeCachedAudio(track.videoId);
      showToast(\`Removed "\${track.name}" from cache\`);
    } catch(e) {}
  };`;

content = content.replace(/const handleRemoveDownload = \(track: YTSong\) => \{[\s\S]*?\};/, replacement);

fs.writeFileSync('src/App.tsx', content);
