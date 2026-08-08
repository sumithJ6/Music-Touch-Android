const fs = require('fs');
let code = fs.readFileSync('src/components/TrackList.tsx', 'utf8');

const regex = /\{onRemove && \(\s*<button\s*onClick=\{\(e\) => \{\s*e\.stopPropagation\(\);\s*onRemove\(track\);\s*\}\}\s*className="text-\[var\(--text-muted\)\] hover:text-red-400 p-2 sm:p-2\.5 rounded-full hover:bg-red-400\/10 transition-colors"\s*title="Remove"\s*>\s*<Trash2 className="w-3 h-3 sm:w-4 sm:h-4" \/>\s*<\/button>\s*\)\}/;

const newButtons = `
              {onMoveUp && idx > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveUp(track, idx);
                  }}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-full hover:bg-[var(--surface-highlight)] transition-colors"
                  title="Move Up"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m18 15-6-6-6 6"/></svg>
                </button>
              )}
              {onMoveDown && idx < tracks.length - 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onMoveDown(track, idx);
                  }}
                  className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-full hover:bg-[var(--surface-highlight)] transition-colors"
                  title="Move Down"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
                </button>
              )}
              {onRemove && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove(track);
                  }}
                  className="text-[var(--text-muted)] hover:text-red-400 p-2 sm:p-2.5 rounded-full hover:bg-red-400/10 transition-colors"
                  title="Remove"
                >
                  <Trash2 className="w-3 h-3 sm:w-4 sm:h-4" />
                </button>
              )}
`;

code = code.replace(regex, newButtons);
fs.writeFileSync('src/components/TrackList.tsx', code);
