const fs = require('fs');
let code = fs.readFileSync('src/components/ArtistView.tsx', 'utf8');

code = code.replace(
  `<div className="mt-8 flex flex-wrap gap-3 items-center justify-center sm:justify-start">`,
  `{biography && (
              <div className="mt-4 text-left max-w-3xl">
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed line-clamp-3 hover:line-clamp-none transition-all cursor-pointer" title="Click to expand">
                  {biography}
                </p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3 items-center justify-center sm:justify-start">`
);

fs.writeFileSync('src/components/ArtistView.tsx', code);
