const fs = require('fs');

const files = [
  'src/components/PlaylistsView.tsx',
  'src/components/SearchView.tsx',
  'src/components/SettingsView.tsx',
  'src/components/AlbumView.tsx',
  'src/components/ArtistView.tsx'
];

files.forEach(file => {
  if (fs.existsSync(file)) {
    let code = fs.readFileSync(file, 'utf8');

    // Replace header 2 tags
    code = code.replace(
      /<h2 className="text-2xl font-black tracking-tight text-white m-0 leading-none">/g,
      '<h2 className="text-[34px] font-bold tracking-tight text-white m-0 leading-none">'
    );
    code = code.replace(
      /<h2 className="text-2xl font-black tracking-tight text-white">/g,
      '<h2 className="text-[34px] font-bold tracking-tight text-white">'
    );

    // Some places use smaller headers
    code = code.replace(
      /<h3 className="text-lg font-bold text-white mb-4">/g,
      '<h3 className="text-xl font-bold tracking-tight text-white mb-4">'
    );
    
    // Specifically fix header layouts that have icons
    code = code.replace(
      /<div className="w-10 h-10 rounded-xl bg-\[var\(--surface-raised\)\] border border-\[var\(--border-subtle\)\] flex items-center justify-center shadow-sm-tone">[\s\S]*?<\/div>\s*<div(?: className=".*?")?>\s*<h2/g,
      '<div>\n <h2'
    );

    code = code.replace(
      /<div className="flex items-center gap-3 mb-6 px-2 md:px-0">/g,
      '<div className="mb-6 mt-2 px-2 md:px-0 border-b border-[var(--border-subtle)] pb-4">'
    );
    
    code = code.replace(
      /<div className="flex items-center gap-3 mb-8 px-2 md:px-0 mt-8 md:mt-0">/g,
      '<div className="mb-6 mt-8 md:mt-2 px-2 md:px-0 border-b border-[var(--border-subtle)] pb-4">'
    );

    fs.writeFileSync(file, code);
  }
});
