const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const prevImpl = `
  const handlePrevious = () => {
    if (history.length > 1) {
      const prevTrack = history[1].song;
      if (currentTrack) {
        setQueue(prevQueue => [currentTrack, ...prevQueue]);
      }
      setHistory(prev => prev.slice(2));
      handlePlayTrack(prevTrack);
    }
  };
`;

code = code.replace(/const handlePrevious = \(\) => \{\s*\/\/\s*Basic impl\s*\};/, prevImpl.trim());
fs.writeFileSync('src/App.tsx', code);
