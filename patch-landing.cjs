const fs = require('fs');
let code = fs.readFileSync('src/components/LandingPages.tsx', 'utf-8');

code = code.replace(/to-blue-500/g, 'to-[var(--accent-hover)]');
code = code.replace(/>Welcome Back<\/h2>/, '>Enter Your Arena</h2>');
code = code.replace(/>Listen to any track, cache it offline for seamless playback, and synchronize your playlists across devices with absolute privacy\.<\/p>/, '>An artisan-crafted personal music sanctuary. Cache tracks offline for seamless playback, and synchronize your collection across devices with absolute privacy.</p>');

fs.writeFileSync('src/components/LandingPages.tsx', code);
