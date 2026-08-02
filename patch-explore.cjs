const fs = require('fs');
let code = fs.readFileSync('src/components/ExploreView.tsx', 'utf-8');

code = code.replace(/>Browse<\/h2>/, '>Your Personal Arena</h2>');
code = code.replace(/>Recently Played<\/h3>/, '>Recent Echoes</h3>');
code = code.replace(/>Listen Now<\/h3>/, '>Curated For You</h3>');
code = code.replace(/>Recommended For You<\/h3>/, '>Artisan Recommendations</h3>');
code = code.replace(/>Top Songs<\/h3>/, '>Global Soundscapes</h3>');

fs.writeFileSync('src/components/ExploreView.tsx', code);
