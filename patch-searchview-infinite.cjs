const fs = require('fs');
let code = fs.readFileSync('src/components/SearchView.tsx', 'utf-8');

// Replace limit with infinite scroll limit
code = code.replace(
  /const \[limit, setLimit\] = useState\(20\);/,
  "const [limit, setLimit] = useState(20);\n  const observerTarget = useRef<HTMLDivElement>(null);\n\n  useEffect(() => {\n    const observer = new IntersectionObserver((entries) => {\n      if (entries[0].isIntersecting) {\n        setLimit((prev) => prev + 20);\n      }\n    }, { threshold: 0.1 });\n    if (observerTarget.current) observer.observe(observerTarget.current);\n    return () => observer.disconnect();\n  }, []);"
);

// Remove the explicit TrackList slicing in SearchView because TrackList does it internally now!
// Let's replace the track slicing logic:
code = code.replace(
  /let songsAndVideos = results\.filter\(r => r\.type === 'SONG' \|\| r\.type === 'VIDEO'\);\s*const hasMoreSongs = songsAndVideos\.length > limit;\s*songsAndVideos = songsAndVideos\.slice\(0, limit\);/g,
  "let songsAndVideos = results.filter(r => r.type === 'SONG' || r.type === 'VIDEO');"
);

code = code.replace(
  /let songs = results\.filter\(r => r\.type === 'SONG'\);\s*const hasMoreSongs = songs\.length > limit;\s*songs = songs\.slice\(0, limit\);/g,
  "let songs = results.filter(r => r.type === 'SONG');"
);

code = code.replace(
  /let videos = results\.filter\(r => r\.type === 'VIDEO'\);\s*const hasMoreSongs = videos\.length > limit;\s*videos = videos\.slice\(0, limit\);/g,
  "let videos = results.filter(r => r.type === 'VIDEO');"
);

// Replace artist and album button logic with an infinite scroll target
code = code.replace(
  /\{hasMoreArtists && <button onClick=\{[^}]+\} className="col-span-full[^"]+">Load More<\/button>\}/g,
  "{hasMoreArtists && <div ref={observerTarget} className=\"col-span-full h-10\"></div>}"
);

code = code.replace(
  /\{hasMoreAlbums && <button onClick=\{[^}]+\} className="col-span-full[^"]+">Load More<\/button>\}/g,
  "{hasMoreAlbums && <div ref={observerTarget} className=\"col-span-full h-10\"></div>}"
);

// We need to also replace the track Load More buttons (though they might not exist, but just in case)
code = code.replace(
  /\{hasMoreSongs && <button onClick=\{[^}]+\} className="mt-4[^"]+">Load More<\/button>\}/g,
  ""
);

fs.writeFileSync('src/components/SearchView.tsx', code);
