const fs = require('fs');
let code = fs.readFileSync('src/components/Player.tsx', 'utf-8');

// Now Playing Artwork
code = code.replace(
  /\$\{\s*lyricsMode === 'maximized' \? 'hidden md:flex md:flex-1' \:/g,
  "${lyricsMode === 'maximized' ? 'hidden' :"
);

// Now Playing Lyrics
code = code.replace(
  /\$\{\s*lyricsMode === 'maximized' \? 'flex-1 flex h-full' \:/g,
  "${lyricsMode === 'maximized' ? 'w-full flex h-full' :"
);

// Video Artwork
code = code.replace(
  /\$\{\s*lyricsMode === 'maximized' \? 'hidden md:flex md:flex-1' \:/g,
  "${lyricsMode === 'maximized' ? 'hidden' :"
);

// Video Lyrics
code = code.replace(
  /\$\{\s*lyricsMode === 'maximized' \? 'flex-1 flex h-full' \:/g,
  "${lyricsMode === 'maximized' ? 'w-full flex h-full' :"
);

fs.writeFileSync('src/components/Player.tsx', code);
