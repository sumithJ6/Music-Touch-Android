const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// Add isCheckingCache state
code = code.replace(
  `const [blobUrl, setBlobUrl] = useState<string | null>(null);`,
  `const [blobUrl, setBlobUrl] = useState<string | null>(null);\n  const [isCheckingCache, setIsCheckingCache] = useState(true);`
);

// Set isCheckingCache to true when currentTrack changes
code = code.replace(
  `useEffect(() => {
    let isMounted = true;
    let urlToRevoke: string | null = null;
    
    if (!currentTrack) return;`,
  `useEffect(() => {
    let isMounted = true;
    let urlToRevoke: string | null = null;
    
    if (!currentTrack) return;
    setIsCheckingCache(true);`
);

// Set isCheckingCache to false after check
code = code.replace(
  `} else if (isMounted) {
          setBlobUrl(null);
        }
      } catch(e) { }
    };`,
  `} else if (isMounted) {
          setBlobUrl(null);
        }
      } catch(e) { }
      if (isMounted) setIsCheckingCache(false);
    };`
);

// Don't render ReactPlayer if checking cache
code = code.replace(
  `{/* Hidden ReactPlayer inside player */}
      <div className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}>
        <ReactPlayer`,
  `{/* Hidden ReactPlayer inside player */}
      <div className={isNowPlayingOpen ? "fixed inset-0 w-full h-full z-[40] bg-black pointer-events-none" : "w-0 h-0 overflow-hidden absolute opacity-0 pointer-events-none"}>
        {!isCheckingCache && <ReactPlayer`
);

// Close the conditional rendering of ReactPlayer
code = code.replace(
  `config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}
        />
      </div>`,
  `config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}
        />}
      </div>`
);


fs.writeFileSync('src/components/Player.tsx', code);
