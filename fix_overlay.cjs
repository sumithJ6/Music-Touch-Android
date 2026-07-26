const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf8');

// We want to replace the `Left Side: Artwork and Controls` block up to `Right Side: Lyrics`
// in the `isNowPlayingOpen` block.

const leftSideRegex = /\{\/\* Left Side: Artwork and Controls \*\/\}(.|\n)*?\{\/\* Right Side: Lyrics \*\/\}/m;

const replacement = `{/* Left Side: Artwork ONLY */}
          <div className="flex-[1.2] flex flex-col items-center justify-center p-8 md:p-12 relative z-10 min-w-0 max-h-[100dvh]">
            <div className="flex-1 w-full flex items-center justify-center min-h-0">
               <img src={currentThumbnail} alt={currentTrack.name} className="w-full max-w-[500px] aspect-square rounded-2xl shadow-2xl object-cover border border-white/10" />
            </div>
          </div>

          {/* Right Side: Lyrics */}`;

code = code.replace(leftSideRegex, replacement);

fs.writeFileSync('src/components/Player.tsx', code);
