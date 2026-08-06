const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Insert a useEffect for viewMode tracking
const insertEffectIndex = code.indexOf("useEffect(() => {");
if (insertEffectIndex > -1 && !code.includes("logAction('tab'")) {
    const trackingEffect = `
  useEffect(() => {
    logAction('tab', viewMode);
  }, [viewMode]);

  useEffect(() => {
    if (searchQuery) logAction('search', searchQuery);
  }, [searchQuery]);

`;
    code = code.substring(0, insertEffectIndex) + trackingEffect + code.substring(insertEffectIndex);
    fs.writeFileSync('src/App.tsx', code);
    console.log("Tracking effects added");
}
