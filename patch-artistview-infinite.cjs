const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf-8');

// For ArtistView, we already have `songsLimit` and `albumsLimit`.
code = code.replace(
  /const \[songsLimit, setSongsLimit\] = useState\(20\);/,
  "const [songsLimit, setSongsLimit] = useState(20);\n  const observerTargetSongs = useRef<HTMLDivElement>(null);\n\n  useEffect(() => {\n    const observer = new IntersectionObserver((entries) => {\n      if (entries[0].isIntersecting) {\n        setSongsLimit((prev) => prev + 20);\n      }\n    }, { threshold: 0.1 });\n    if (observerTargetSongs.current) observer.observe(observerTargetSongs.current);\n    return () => observer.disconnect();\n  }, []);"
);

code = code.replace(
  /const \[albumsLimit, setAlbumsLimit\] = useState\(20\);/,
  "const [albumsLimit, setAlbumsLimit] = useState(20);\n  const observerTargetAlbums = useRef<HTMLDivElement>(null);\n\n  useEffect(() => {\n    const observer = new IntersectionObserver((entries) => {\n      if (entries[0].isIntersecting) {\n        setAlbumsLimit((prev) => prev + 20);\n      }\n    }, { threshold: 0.1 });\n    if (observerTargetAlbums.current) observer.observe(observerTargetAlbums.current);\n    return () => observer.disconnect();\n  }, []);"
);

// We want to stop slicing songs since TrackList handles it natively!
code = code.replace(
  /const filteredSongsBase = useMemo\(\(\) => \{[\s\S]*?\}, \[allSongs, songSearchQuery\]\);\s*const hasMoreSongs = filteredSongsBase\.length > songsLimit;\s*const filteredSongs = filteredSongsBase\.slice\(0, songsLimit\);/g,
  "const filteredSongs = useMemo(() => { return allSongs.filter(s => (s.title || s.name)?.toLowerCase().includes(songSearchQuery.toLowerCase())); }, [allSongs, songSearchQuery]);"
);

// Remove the songs load more button entirely
code = code.replace(
  /\{hasMoreSongs && <button onClick=\{[^}]+\} className="mt-4 w-full[^"]+">Load More<\/button>\}/g,
  ""
);

// Change the albums button to infinite scroll element
code = code.replace(
  /\{hasMoreAlbums && <button onClick=\{[^}]+\} className="mt-4 w-full[^"]+">Load More<\/button>\}/g,
  "{hasMoreAlbums && <div ref={observerTargetAlbums} className=\"col-span-full h-10\"></div>}"
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
