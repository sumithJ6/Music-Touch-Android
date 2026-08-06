const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const effectCode = `
  useEffect(() => {
    if (privacyMode && !['search', 'settings', 'private'].includes(viewMode)) {
      setViewMode('search');
    }
  }, [privacyMode, viewMode]);
`;

code = code.replace(/const \[viewPlaylistsMode/g, effectCode + '\n  const [viewPlaylistsMode');

fs.writeFileSync('src/App.tsx', code);
console.log("App privacy effect patched");
