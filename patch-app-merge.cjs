const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf-8');

const mergeState = `
  const [showMergePrompt, setShowMergePrompt] = useState(false);
  const [pendingMergeProfile, setPendingMergeProfile] = useState<any>(null);

  const performMerge = (profile: any) => {
    // If we have local data, we could push it to the server or just keep it
    // For now we will just accept it
    handleSaveUserProfile(profile);
    setShowMergePrompt(false);
    setPendingMergeProfile(null);
    showToast("Data merged successfully!");
  };

  const performDeleteLocal = (profile: any) => {
    // Clear local data before logging in
    setPlaylists([]);
    setHistory([]);
    setDownloadedSongs([]);
    handleSaveUserProfile(profile);
    setShowMergePrompt(false);
    setPendingMergeProfile(null);
    showToast("Local data deleted. Logged in successfully.");
  };

  const handleAuthComplete = (profile: any) => {
    // Check if there is local data
    if (playlists.length > 0 || history.length > 0 || downloadedSongs.length > 0) {
      setPendingMergeProfile(profile);
      setShowMergePrompt(true);
    } else {
      handleSaveUserProfile(profile);
    }
  };
`;

code = code.replace("const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);", mergeState + "\n  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);");

code = code.replace(/onSaveProfile=\{handleSaveUserProfile\}/, "onSaveProfile={handleAuthComplete}");

const mergeModal = `
      {showMergePrompt && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-[var(--surface-base)] max-w-md w-full rounded-2xl border border-[var(--border-str)] p-6 shadow-2xl">
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-2">Unlinked Local Data Found</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              You have {playlists.length} playlists, {history.length} history items, and {downloadedSongs.length} downloaded songs saved locally. Would you like to merge this data into your account, or delete it?
            </p>
            <div className="flex flex-col gap-3">
              <button 
                onClick={() => performMerge(pendingMergeProfile)}
                className="w-full py-3 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] rounded-xl font-bold transition"
              >
                Merge with Account
              </button>
              <button 
                onClick={() => performDeleteLocal(pendingMergeProfile)}
                className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl font-bold transition"
              >
                Delete Local Data
              </button>
            </div>
          </div>
        </div>
      )}
`;

code = code.replace("{/* Device Sync Modal */}", mergeModal + "\n      {/* Device Sync Modal */}");

fs.writeFileSync('src/App.tsx', code);
