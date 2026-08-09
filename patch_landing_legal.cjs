const fs = require('fs');

let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf8');

code = code.replace(/setRoute\('terms'\)/g, "window.location.href = '/terms'");
code = code.replace(/setRoute\('privacy'\)/g, "window.location.href = '/privacy'");

fs.writeFileSync('src/components/LandingPages.tsx', code);
