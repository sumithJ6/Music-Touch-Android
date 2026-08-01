const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// In handleSyncComplete:
content = content.replace(
  'if (syncedData.downloadedSongs) {',
  `if (syncedData.searchHistory) localStorage.setItem('searchHistory', JSON.stringify(syncedData.searchHistory));
    if (syncedData.followedArtists) {
      localStorage.setItem('followedArtists', JSON.stringify(syncedData.followedArtists));
      window.dispatchEvent(new Event('followedArtistsUpdated'));
    }
    if (syncedData.savedAlbums) {
      localStorage.setItem('savedAlbums', JSON.stringify(syncedData.savedAlbums));
      window.dispatchEvent(new Event('savedAlbumsUpdated'));
    }
    if (syncedData.downloadedSongs) {`
);

// In the polling hook:
content = content.replace(
  'setActiveDevices(data.data.activeDevices);\n             }',
  `setActiveDevices(data.data.activeDevices);
             }
             if (data.data.searchHistory) {
                const local = JSON.parse(localStorage.getItem('searchHistory') || '[]');
                if (local.length !== data.data.searchHistory.length) {
                   localStorage.setItem('searchHistory', JSON.stringify(data.data.searchHistory));
                }
             }
             if (data.data.followedArtists) {
                const local = JSON.parse(localStorage.getItem('followedArtists') || '[]');
                if (local.length !== data.data.followedArtists.length) {
                   localStorage.setItem('followedArtists', JSON.stringify(data.data.followedArtists));
                   window.dispatchEvent(new Event('followedArtistsUpdated'));
                }
             }
             if (data.data.savedAlbums) {
                const local = JSON.parse(localStorage.getItem('savedAlbums') || '[]');
                if (local.length !== data.data.savedAlbums.length) {
                   localStorage.setItem('savedAlbums', JSON.stringify(data.data.savedAlbums));
                   window.dispatchEvent(new Event('savedAlbumsUpdated'));
                }
             }`
);

// In the syncHook that posts data
content = content.replace(
  'userAiConfig\n              }',
  `userAiConfig,
                searchHistory: JSON.parse(localStorage.getItem('searchHistory') || '[]'),
                followedArtists: JSON.parse(localStorage.getItem('followedArtists') || '[]'),
                savedAlbums: JSON.parse(localStorage.getItem('savedAlbums') || '[]')
              }`
);

// We need to make sure the syncHook also triggers when localStorage arrays change.
// But we don't have them in state. We can add a simple event listener in the syncHook to re-trigger, or just leave it to poll since it runs often, or add another dependency.
// It's probably easier to just rely on polling for now, or just poll more often (e.g., 5 seconds) which is fine for a small app.

fs.writeFileSync('src/App.tsx', content);
