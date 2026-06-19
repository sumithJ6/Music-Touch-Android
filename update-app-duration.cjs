const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf8');

content = content.replace(
  'const handlePositionChange = (videoId: string, time: number) => {',
  `const handleDurationUpdate = (duration: number) => {
    if (!currentTrack) return;
    if (currentTrack.duration !== duration) {
      // update queue
      setQueue(prev => {
        const newQueue = [...prev];
        if (currentTrackIndex !== null && newQueue[currentTrackIndex]) {
          newQueue[currentTrackIndex] = { ...newQueue[currentTrackIndex], duration };
        }
        return newQueue;
      });
      // update history
      setHistory(prev => prev.map(t => t.videoId === currentTrack.videoId ? { ...t, duration } : t));
    }
  };

  const handlePositionChange = (videoId: string, time: number) => {`
);

content = content.replace(
  'onPositionChange={(time) => currentTrack && handlePositionChange(currentTrack.videoId, time)}',
  'onPositionChange={(time) => currentTrack && handlePositionChange(currentTrack.videoId, time)}\n        onDurationUpdate={handleDurationUpdate}'
);

fs.writeFileSync('src/App.tsx', content);
