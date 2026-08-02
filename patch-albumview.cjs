const fs = require('fs');
let code = fs.readFileSync('src/components/AlbumView.tsx', 'utf-8');

if (!code.includes("const [limit, setLimit] = useState(20);")) {
  code = code.replace(
    /const \[loading, setLoading\] = useState\(true\);/,
    "const [loading, setLoading] = useState(true);\n  const [limit, setLimit] = useState(20);"
  );

  code = code.replace(
    /tracks=\{album\.songs \|\| \[\]\}/,
    "tracks={(album.songs || []).slice(0, limit)}"
  );

  const loadMoreBtn = `
          {(album.songs && album.songs.length > limit) && (
            <button onClick={() => setLimit(l => l + 20)} className="mt-4 w-full py-3 bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] rounded-xl text-[var(--text-secondary)] font-bold text-sm transition">
              Load More
            </button>
          )}
  `;

  code = code.replace(
    /<\/TrackList>\s*<\/div>/,
    "</TrackList>" + loadMoreBtn + "</div>"
  );

  fs.writeFileSync('src/components/AlbumView.tsx', code);
}
