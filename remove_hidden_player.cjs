const fs = require('fs');

let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// 1. Remove isVideoHidden state
code = code.replace(/const \[isVideoHidden, setIsVideoHidden\] = useState\(false\);\n/, '');

// 2. Remove from className logic
code = code.replace(/\: \(isVideoHidden \? \'opacity\-0 pointer\-events\-none fixed \-left\-\[9999px\] w\-\[300px\] aspect\-video\' \: \'bottom\-40 md\:bottom\-28 right\-4 w\-56 md\:w\-72 aspect\-video rounded\-lg shadow\-xl opacity\-100 pointer\-events\-auto border border\-\[var\(\-\-border\-str\)\] bg\-black overflow\-hidden\'\)/g,
    ": 'bottom-40 md:bottom-28 right-4 w-56 md:w-72 aspect-video rounded-lg shadow-xl opacity-100 pointer-events-auto border border-[var(--border-str)] bg-black overflow-hidden'");

// 3. Remove from style
code = code.replace(/style=\{\!isNowPlayingOpen \&\& \!isVideoHidden \? /g, "style={!isNowPlayingOpen ? ");

// 4. Remove from conditional rendering
code = code.replace(/\{\!isNowPlayingOpen \&\& \!isVideoHidden \&\& \(/g, "{!isNowPlayingOpen && (");

// 5. Remove the hide button
code = code.replace(/<button onClick=\{\(\) \=\> setIsVideoHidden\(true\)\} className=\"absolute right\-1 p\-1 text\-white\/50 hover\:text\-white rounded\-full bg\-black\/20 hover\:bg\-black\/50\">[\s\S]*?<\/button>/, '');

// 6. Fix onClick on album art
code = code.replace(/onClick=\{\(\) \=\> \{ if \(isVideoHidden\) \{ setIsVideoHidden\(false\)\; \} else \{ setIsNowPlayingOpen\(true\)\; \} \}\}/g, "onClick={() => setIsNowPlayingOpen(true)}");

fs.writeFileSync('src/components/Player.tsx', code);
