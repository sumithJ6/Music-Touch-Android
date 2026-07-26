const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf8');

if (!code.includes('biography')) {
  code = code.replace(
    `const [loading, setLoading] = useState(true);`,
    `const [loading, setLoading] = useState(true);\n  const [biography, setBiography] = useState<string | null>(null);`
  );

  code = code.replace(
    `setArtist(data);`,
    `setArtist(data);\n        if (data.name) {\n          fetch(\`https://en.wikipedia.org/api/rest_v1/page/summary/\${encodeURIComponent(data.name)}\`)\n            .then(res => res.json())\n            .then(wiki => {\n              if (wiki.extract) {\n                setBiography(wiki.extract);\n              }\n            })\n            .catch(console.error);\n        }`
  );
  
  // Now add biography UI below the artist name
  code = code.replace(
    `<div className="flex gap-4">`,
    `{biography && (\n                <p className="text-zinc-300 text-sm md:text-base leading-relaxed max-w-2xl mt-4 line-clamp-3 hover:line-clamp-none transition-all">\n                  {biography}\n                </p>\n              )}\n              <div className="flex gap-4 mt-6">`
  );
  
  code = code.replace(
    `className="text-4xl md:text-6xl font-black text-white tracking-tight mb-6"`,
    `className="text-4xl md:text-6xl font-black text-white tracking-tight mb-2"`
  );

  fs.writeFileSync('src/components/ArtistView.tsx', code);
}
