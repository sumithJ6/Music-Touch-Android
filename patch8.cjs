const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

const injection = `
  // URL Sync for Now Playing
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlFullscreen = params.get('video') === 'true';
    if (isNowPlayingOpen !== urlFullscreen) {
      const newParams = new URLSearchParams(window.location.search);
      if (isNowPlayingOpen) newParams.set('video', 'true');
      else newParams.delete('video');
      
      const newUrl = window.location.pathname + (newParams.toString() ? '?' + newParams.toString() : '');
      window.history.pushState(null, '', newUrl);
    }
  }, [isNowPlayingOpen]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setIsNowPlayingOpen(params.get('video') === 'true');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
`;

// Insert after state initialization
code = code.replace(
  `const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(false);`,
  `const searchParams = new URLSearchParams(window.location.search);\n  const [isNowPlayingOpen, setIsNowPlayingOpen] = useState(searchParams.get('video') === 'true');\n${injection}`
);

fs.writeFileSync('src/components/Player.tsx', code);
