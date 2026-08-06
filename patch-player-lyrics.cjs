const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const useMemoInsert = "const [lyricsLoading, setLyricsLoading] = useState(false);";
const parsedLyricsCode = `
  const parsedLyrics = useMemo(() => {
    if (!lyrics) return [];
    const lines = lyrics.split('\\n');
    const result = [];
    lines.forEach(line => {
       const match = line.match(/^\\[(\\d+):(\\d+(?:\\.\\d+)?)\\](.*)/);
       if (match) {
          const mins = parseInt(match[1]);
          const secs = parseFloat(match[2]);
          result.push({ time: mins * 60 + secs, text: match[3].trim() });
       }
    });
    return result;
  }, [lyrics]);

  const activeLyricIndex = useMemo(() => {
    if (parsedLyrics.length === 0) return -1;
    let active = -1;
    for (let i = 0; i < parsedLyrics.length; i++) {
      if (played >= parsedLyrics[i].time - 0.5) {
        active = i;
      } else {
        break;
      }
    }
    return active;
  }, [parsedLyrics, played]);

  const lyricContainerRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    if (activeLyricIndex !== -1 && lyricContainerRef.current) {
       const activeEl = lyricContainerRef.current.querySelector(\`[data-index="\${activeLyricIndex}"]\`);
       if (activeEl) {
          activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
       }
    }
  }, [activeLyricIndex]);
`;
if (!code.includes("parsedLyrics")) {
  code = code.replace(useMemoInsert, useMemoInsert + "\n" + parsedLyricsCode);
}

const startMatch = '<div';
const classNameMatch = 'className="text-xl md:text-3xl font-bold leading-relaxed tracking-tight text-[var(--text-primary)] whitespace-pre-wrap max-h-[50vh] overflow-y-auto px-4 lyrics-scroll"';
const startIndex = code.indexOf(classNameMatch);
if (startIndex !== -1) {
  const divStart = code.lastIndexOf('<div', startIndex);
  const divEndStr = "requestAnimationFrame(step), 2000);\n    }\n  }}\n>";
  const endIndex = code.indexOf(divEndStr, startIndex) + divEndStr.length;
  // wait, the actual text is inside {lyrics}</div>
  const finalEndIndex = code.indexOf('</div>', endIndex) + 6;
  
  const newLyricsRender = `
                        <div 
                          className="w-full max-w-2xl text-center mx-auto space-y-4 max-h-[50vh] overflow-y-auto px-4 lyrics-scroll" 
                          ref={lyricContainerRef}
                        >
                           {parsedLyrics.length > 0 ? parsedLyrics.map((line, i) => (
                              <p key={i} data-index={i} className={\`text-xl md:text-3xl font-bold leading-relaxed tracking-tight transition-all duration-300 \${activeLyricIndex === i ? 'text-[var(--accent)] scale-105' : 'text-[var(--text-primary)] opacity-50'}\`}>
                                 {line.text || ' '}
                              </p>
                           )) : (
                              <p className="text-xl md:text-3xl font-bold leading-relaxed tracking-tight text-[var(--text-primary)] whitespace-pre-wrap">
                                {lyrics}
                              </p>
                           )}
                        </div>
`;
  
  code = code.substring(0, divStart) + newLyricsRender + code.substring(finalEndIndex);
}

fs.writeFileSync('src/components/Player.tsx', code);
console.log("Player lyrics patched via substring");
