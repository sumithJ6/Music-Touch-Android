import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf8');

const replacement = `  const handleDownload = async (track: YTSong) => {
    // Add to local state/storage
    setDownloadedSongs(prev => {
      if (prev.find(t => t.videoId === track.videoId)) return prev;
      return [track, ...prev];
    });

    showToast(\`Caching "\${track.name}" for offline playback...\`);

    try {
      const response = await fetch(\`/api/download?videoId=\${track.videoId}\`);
      if (!response.ok) throw new Error("Failed to fetch audio");
      const blob = await response.blob();
      
      const { cacheAudio } = await import('./lib/cache');
      await cacheAudio(track.videoId, blob);
      
      showToast(\`"\${track.name}" cached successfully!\`);
    } catch (error) {
      console.error(error);
      showToast(\`Failed to cache "\${track.name}"\`);
    }
  };`;

content = content.replace(/const handleDownload = \(track: YTSong\) => \{[\s\S]*?showToast\(\`Added "\$\{track\.name\}" to Library!\`\);\s*\};/, replacement);

fs.writeFileSync('src/App.tsx', content);
