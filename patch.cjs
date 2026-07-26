const fs = require('fs');
const code = fs.readFileSync('src/App.tsx', 'utf8');

const injection = `
  // URL Sync
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const currentView = params.get('view') || 'explore';
    const currentQ = params.get('q') || '';
    const currentTab = params.get('tab') || 'all';
    const currentAlbum = params.get('album') || '';
    const currentArtist = params.get('artist') || '';
    
    if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedArtistId||'') !== currentArtist) {
      const newParams = new URLSearchParams();
      if (viewMode !== 'explore') newParams.set('view', viewMode);
      if (currentSearchQuery) newParams.set('q', currentSearchQuery);
      if (activeSearchTab !== 'all') newParams.set('tab', activeSearchTab);
      if (selectedAlbumId) newParams.set('album', selectedAlbumId);
      if (selectedArtistId) newParams.set('artist', selectedArtistId);
      
      const newUrl = window.location.pathname + (newParams.toString() ? '?' + newParams.toString() : '');
      window.history.pushState(null, '', newUrl);
    }
  }, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedArtistId]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      setViewMode((params.get('view') as any) || 'explore');
      setCurrentSearchQuery(params.get('q') || "");
      setActiveSearchTab(params.get('tab') || "all");
      setSelectedAlbumId(params.get('album') || null);
      setSelectedArtistId(params.get('artist') || null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);
`;

const updatedCode = code.replace('// Internet connectivity monitor', injection + '\n  // Internet connectivity monitor');
fs.writeFileSync('src/App.tsx', updatedCode);
