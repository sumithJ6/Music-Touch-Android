const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Also sync isSettingsOpen
code = code.replace(
  `const [isSettingsOpen, setIsSettingsOpen] = useState(false);`,
  `const [isSettingsOpen, setIsSettingsOpen] = useState(searchParams.get("settings") === "true");`
);

// Add it to URL Sync effect
code = code.replace(
  `const currentArtist = params.get('artist') || '';`,
  `const currentArtist = params.get('artist') || '';\n    const currentSettings = params.get('settings') === 'true';`
);

code = code.replace(
  `if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedArtistId||'') !== currentArtist) {`,
  `if (viewMode !== currentView || currentSearchQuery !== currentQ || activeSearchTab !== currentTab || (selectedAlbumId||'') !== currentAlbum || (selectedArtistId||'') !== currentArtist || isSettingsOpen !== currentSettings) {`
);

code = code.replace(
  `if (selectedArtistId) newParams.set('artist', selectedArtistId);`,
  `if (selectedArtistId) newParams.set('artist', selectedArtistId);\n      if (isSettingsOpen) newParams.set('settings', 'true');`
);

code = code.replace(
  `}, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedArtistId]);`,
  `}, [viewMode, currentSearchQuery, activeSearchTab, selectedAlbumId, selectedArtistId, isSettingsOpen]);`
);

code = code.replace(
  `setSelectedArtistId(params.get('artist') || null);`,
  `setSelectedArtistId(params.get('artist') || null);\n      setIsSettingsOpen(params.get('settings') === 'true');`
);

fs.writeFileSync('src/App.tsx', code);
