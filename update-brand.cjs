const fs = require('fs');

// 1. Update index.html
let indexHtml = fs.readFileSync('index.html', 'utf8');
indexHtml = indexHtml.replace(/<meta name="theme-color" content="[^"]+" \/>/, '<meta name="theme-color" content="#5e7a67" />');
// add favicon if not present
if (!indexHtml.includes('<link rel="icon"')) {
    indexHtml = indexHtml.replace('</title>', '</title>\n    <link rel="icon" type="image/svg+xml" href="/icon.svg" />');
}
fs.writeFileSync('index.html', indexHtml);

// 2. Update manifest.json
let manifest = JSON.parse(fs.readFileSync('public/manifest.json', 'utf8'));
manifest.background_color = '#1e1d1a';
manifest.theme_color = '#5e7a67';
manifest.name = 'Music Touch';
manifest.short_name = 'Music Touch';
fs.writeFileSync('public/manifest.json', JSON.stringify(manifest, null, 2));

// 3. Update icon.svg
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#a3b899" />
      <stop offset="100%" stop-color="#5e7a67" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bg)" />
  <circle cx="256" cy="256" r="140" fill="none" stroke="#1e1d1a" stroke-width="24" opacity="0.3" />
  <circle cx="256" cy="256" r="90" fill="none" stroke="#1e1d1a" stroke-width="24" opacity="0.6" />
  <path d="M220 190v132l100-66z" fill="#1e1d1a" />
</svg>`;
fs.writeFileSync('public/icon.svg', iconSvg);
