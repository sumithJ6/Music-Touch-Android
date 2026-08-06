const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// We want to add an effect that watches queue.length and auto-adds
const effectCode = `
  useEffect(() => {
    let active = true;
    const fetchAutoQueue = async () => {
      if (queue.length < 2 && currentTrack) {
        try {
          const actions = getActions();
          const res = await fetch('/api/recommend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              aiEnabled,
              history,
              queue,
              currentTrack,
              recentActions: actions
            })
          });
          const data = await res.json();
          if (active && data.song) {
            // only add if it's not already in the queue recently
            if (!queue.some(q => q.videoId === data.song.videoId)) {
               setQueue(prev => [...prev, data.song]);
            }
          }
        } catch (e) {
          console.error("Auto queue failed", e);
        }
      }
    };
    
    // debounce slightly to avoid multiple calls
    const timeout = setTimeout(fetchAutoQueue, 1500);
    return () => { active = false; clearTimeout(timeout); };
  }, [queue.length, currentTrack, aiEnabled]);
`;

const insertIndex = code.indexOf("useEffect(() => {", code.indexOf("logAction('tab'"));
code = code.substring(0, insertIndex) + effectCode + code.substring(insertIndex);

// Also remove the "fetch recommendation in handleNext" logic since it will be in the queue now.
const handleNextRegex = /const handleNext = async \(\) => \{[\s\S]*?\n  \};\n/;
const newHandleNext = `
  const handleNext = async () => {
    if (queue.length > 0) {
      const next = queue[0];
      setQueue(prev => prev.slice(1));
      handlePlayTrack(next);
    }
  };
`;
code = code.replace(handleNextRegex, newHandleNext);

fs.writeFileSync('src/App.tsx', code);
console.log("Auto-queue effect added");
