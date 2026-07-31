const fs = require('fs');
let css = fs.readFileSync('src/index.css', 'utf-8');

// Add to Light Theme
css = css.replace(/--accent-hover: #4d6655;/, '--accent-hover: #4d6655;\n    --text-on-accent: #ffffff;');

// Add to Dark Theme
css = css.replace(/--accent-hover: #b5ccaa;/, '--accent-hover: #b5ccaa;\n    --text-on-accent: #11100f;');

fs.writeFileSync('src/index.css', css);
