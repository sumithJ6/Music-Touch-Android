import fs from 'fs';
let content = fs.readFileSync('src/App.tsx', 'utf8');

const replacement = `  const handleDownload = (track: YTSong) => {
    // Add to local state/storage
    setDownloadedSongs(prev => {
      if (prev.find(t => t.videoId === track.videoId)) return prev;
      return [track, ...prev];
    });

    showToast(\`Downloading "\${track.name}"...\`);

    const downloadUrl = \`/api/download?videoId=\${track.videoId}&title=\${encodeURIComponent(track.name)}\`;
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = \`\${track.name}.mp3\`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    
    showToast(\`Added "\${track.name}" to Library!\`);
  };`;

content = content.replace(/const handleDownload = \(track: YTSong\) => \{[\s\S]*?showToast\(\`Saved"\$\{track\.name\}" to Library!\`\);\s*\};/, replacement);

fs.writeFileSync('src/App.tsx', content);
