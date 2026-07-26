const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

code = code.replace(
  `const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(null);\n  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string | null>(null);`,
  `const [selectedAlbumTitle, setSelectedAlbumTitle] = useState<string | null>(searchParams.get("albumTitle") || null);\n  const [selectedAlbumArtist, setSelectedAlbumArtist] = useState<string | null>(searchParams.get("albumArtist") || null);`
);

code = code.replace(
  `const currentAlbum = params.get('album') || '';\n    const currentArtist = params.get('artist') || '';`,
  `const currentAlbum = params.get('album') || '';\n    const currentAlbumTitle = params.get('albumTitle') || '';\n    const currentAlbumArtist = params.get('albumArtist') || '';\n    const currentArtist = params.get('artist') || '';`
);

code = code.replace(
  `if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedArtistId||'') !== currentArtist || isSettingsOpen !== currentSettings) {`,
  `if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedAlbumTitle||'') !== currentAlbumTitle || (selectedAlbumArtist||'') !== currentAlbumArtist || (selectedArtistId||'') !== currentArtist || isSettingsOpen !== currentSettings) {`
);

code = code.replace(
  `if (selectedAlbumId) newParams.set('album', selectedAlbumId);\n      if (selectedArtistId) newParams.set('artist', selectedArtistId);`,
  `if (selectedAlbumId) newParams.set('album', selectedAlbumId);\n      if (selectedAlbumTitle) newParams.set('albumTitle', selectedAlbumTitle);\n      if (selectedAlbumArtist) newParams.set('albumArtist', selectedAlbumArtist);\n      if (selectedArtistId) newParams.set('artist', selectedArtistId);`
);

code = code.replace(
  `}, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedArtistId, isSettingsOpen]);`,
  `}, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedAlbumTitle, selectedAlbumArtist, selectedArtistId, isSettingsOpen]);`
);

fs.writeFileSync('src/App.tsx', code);
