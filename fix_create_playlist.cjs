const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const stateVar = `  const [createPlaylistTrack, setCreatePlaylistTrack] = useState<YTSong | null>(null);`;
if (!appCode.includes('setCreatePlaylistTrack')) {
  appCode = appCode.replace(/const \[playlists, setPlaylists\] = useState\<YTPlaylist\[\]\>\(\[\]\)\;/, "const [playlists, setPlaylists] = useState<YTPlaylist[]>([]);\n" + stateVar);
}

const replaceFunc = `  const handleCreatePlaylistWithTrack = (t: YTSong) => {
    setCreatePlaylistTrack(t);
  };

  const submitCreatePlaylistWithTrack = (name: string, description?: string) => {
    if (!createPlaylistTrack) return;
    const id = 'local_' + Date.now().toString();
    setPlaylists(prev => [...prev, { id, name: name || 'New Playlist', description, songs: [createPlaylistTrack], createdAt: Date.now(), isLocal: true }]);
    showToast(\`Playlist "\${name}" created with \${createPlaylistTrack.name}\`);
    setCreatePlaylistTrack(null);
  };`;

appCode = appCode.replace(/const handleCreatePlaylistWithTrack \= \(t\: YTSong\) \=\> \{[\s\S]*?\}\;/m, replaceFunc);

const modalHtml = `
      {createPlaylistTrack && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[var(--surface-base)] border border-[var(--border-str)] w-full max-w-sm rounded-3xl p-6 shadow-2xl relative">
            <button
              onClick={() => setCreatePlaylistTrack(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-raised)] transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold mb-4">Create Playlist</h3>
            <p className="text-xs text-[var(--text-muted)] mb-4">Add "{createPlaylistTrack.name}" to a new playlist.</p>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              submitCreatePlaylistWithTrack(fd.get('name') as string, fd.get('description') as string);
            }}>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Playlist Name</label>
                  <input
                    name="name"
                    required
                    autoFocus
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--accent)] text-[var(--text-primary)]"
                    placeholder="e.g., Summer Vibes"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Description (optional)</label>
                  <input
                    name="description"
                    className="w-full bg-[var(--surface-raised)] border border-[var(--border-str)] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--accent)] text-[var(--text-primary)]"
                    placeholder="A cool mix..."
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-[var(--accent)] text-[var(--text-on-accent)] font-bold py-3 rounded-xl hover:bg-[var(--accent-hover)] transition cursor-pointer active:scale-95"
                >
                  Create & Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
`;

if (!appCode.includes('submitCreatePlaylistWithTrack(')) {
  appCode = appCode.replace(/\{\/\* Mobile Bottom Tab Bar \*\/\}/, modalHtml + "\n      {/* Mobile Bottom Tab Bar */}");
}

fs.writeFileSync('src/App.tsx', appCode);

