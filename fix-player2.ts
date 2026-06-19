import fs from 'fs';
let content = fs.readFileSync('src/components/Player.tsx', 'utf8');

const regexDiv = /<div className="fixed bottom-2 md:bottom-4 left-1\/2 -translate-x-1\/2 w-\[98%\] sm:w-\[94%\] max-w-5xl bg-\[var\(--surface-raised\)\]\/95 backdrop-blur-2xl border border-\[var\(--border-subtle\)\] rounded-2xl shadow-lg-tone z-\[60\] flex flex-col p-2 sm:p-3 transition duration-300 hover:border-\[var\(--border-str\)\] hover:shadow-xl-tone">/;

content = content.replace(regexDiv, `<div className="fixed bottom-2 md:bottom-4 left-1/2 -translate-x-1/2 w-[98%] sm:w-[94%] max-w-5xl bg-[var(--surface-raised)]/95 backdrop-blur-2xl border border-[var(--border-subtle)] rounded-2xl shadow-lg-tone z-[60] flex flex-col p-2 sm:p-3 transition duration-300 hover:border-[var(--border-str)] hover:shadow-xl-tone overflow-hidden">`);

const hookInjection = `  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [isLoadingCached, setIsLoadingCached] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let urlToRevoke: string | null = null;
    
    if (!currentTrack) return;
    const loadCached = async () => {
      try {
        const { getCachedAudio } = await import('../lib/cache');
        const blob = await getCachedAudio(currentTrack.videoId);
        if (blob && isMounted) {
          urlToRevoke = URL.createObjectURL(blob);
          setBlobUrl(urlToRevoke);
        } else if (isMounted) {
          setBlobUrl(null);
        }
      } catch(e) { }
    };
    loadCached();
    
    return () => {
      isMounted = false;
      if (urlToRevoke) URL.revokeObjectURL(urlToRevoke);
    }
  }, [currentTrack?.videoId]);`;

content = content.replace(/  const \[visualizerTheme, setVisualizerTheme\] = useState/, hookInjection + '\n\n  const [visualizerTheme, setVisualizerTheme] = useState');

content = content.replace(/url=\{\`https:\/\/www\.youtube\.com\/watch\?v=\$\{currentTrack\.videoId\}\`\}/, `url={blobUrl || \`https://www.youtube.com/watch?v=\${currentTrack.videoId}\`}`);

content = content.replace(/config=\{PLAYER_CONFIG\}/, `config={blobUrl ? { file: { forceAudio: true } } : PLAYER_CONFIG}`);

const regexCanvas = /className="absolute inset-x-0 bottom-0 w-full h-\[120%\] pointer-events-none opacity-80 -z-10 translate-y-1\/4 "/;
content = content.replace(regexCanvas, `className="absolute inset-x-0 bottom-0 w-full h-[60%] pointer-events-none opacity-40 -z-10 blur-[4px]"`);

fs.writeFileSync('src/components/Player.tsx', content);
