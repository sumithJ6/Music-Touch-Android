const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const createModalState = `
  const [showCreateWithTrackModal, setShowCreateWithTrackModal] = useState<YTSong | null>(null);
  const [createWithTrackName, setCreateWithTrackName] = useState('');
  const [createWithTrackDesc, setCreateWithTrackDesc] = useState('');

  const submitCreateWithTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!showCreateWithTrackModal) return;
    const name = createWithTrackName.trim();
    if (name) {
      const newPlaylist: YTPlaylist = {
        id: \`local_\${Date.now()}\`,
        name,
        description: createWithTrackDesc.trim() || undefined,
        songs: [showCreateWithTrackModal],
        createdAt: Date.now(),
        isLocal: true,
      };
      setPlaylists(prev => [newPlaylist, ...prev]);
      showToast(\`Playlist "\${name}" created with track\`);
      setShowCreateWithTrackModal(null);
      setCreateWithTrackName('');
      setCreateWithTrackDesc('');
    }
  };

  const handleCreatePlaylistWithTrack = (track: YTSong) => {
    setCreateWithTrackName('');
    setCreateWithTrackDesc(\`Custom playlist initialized with \${track.name}\`);
    setShowCreateWithTrackModal(track);
  };
`;

code = code.replace(
  /const handleCreatePlaylistWithTrack = \(track: YTSong\) => \{[\s\S]*?\};\n/g,
  ""
);

if (!code.includes('showCreateWithTrackModal')) {
  code = code.replace(
    'const handleAddToPlaylist =',
    createModalState + '\n  const handleAddToPlaylist ='
  );
}

const modalJSX = `
      {showCreateWithTrackModal && (
        <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100000] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
          <form
            onSubmit={submitCreateWithTrack}
            className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 transform scale-100 opacity-100" style={{ animation: 'modalFadeIn 0.35s cubic-bezier(0.4, 0, 0.2, 1)' }}
          >
            <h3 className="text-lg font-black text-[var(--text-primary)] flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-[var(--accent)]" />
              New Playlist
            </h3>
            <div className="space-y-4 mt-2">
              <input
                type="text"
                required
                placeholder="Playlist Name"
                value={createWithTrackName}
                onChange={(e) => setCreateWithTrackName(e.target.value)}
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring shadow-sm"
              />
              <textarea
                placeholder="Description (Optional)"
                value={createWithTrackDesc}
                onChange={(e) => setCreateWithTrackDesc(e.target.value)}
                rows={3}
                className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus-ring resize-none shadow-sm"
              />
            </div>
            <div className="flex gap-3 pt-3">
              <button
                type="button"
                onClick={() => setShowCreateWithTrackModal(null)}
                className="flex-1 bg-[var(--surface-elevated)] hover:bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm hover:border-[var(--border-str)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] font-bold py-3 rounded-xl transition text-xs cursor-pointer shadow-sm-tone hover:-translate-y-px"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
`;

code = code.replace(
  /<DeviceSyncModal/g,
  modalJSX + '\n <DeviceSyncModal'
);

if (!code.includes("FolderOpen")) {
  code = code.replace(
    /import \{ Search, /g,
    "import { FolderOpen, Search, "
  );
}

fs.writeFileSync('src/App.tsx', code);
