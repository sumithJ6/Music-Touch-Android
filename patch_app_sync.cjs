const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const syncHook = `
  useEffect(() => {
    if (userProfile && !appInitLoading) {
      const syncToServer = async () => {
        try {
          function getDeviceName() {
            const ua = navigator.userAgent;
            if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
            if (/android/i.test(ua)) return 'Android Device';
            if (/Macintosh/i.test(ua)) return 'Mac';
            if (/Windows/i.test(ua)) return 'Windows PC';
            if (/Linux/i.test(ua)) return 'Linux PC';
            return 'Web Browser';
          }
          await fetch('/api/user/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: userProfile.username,
              pin: userProfile.pin,
              deviceName: getDeviceName(),
              data: {
                playlists,
                history,
                downloadedSongs,
                userAiConfig,
                searchHistory: JSON.parse(localStorage.getItem('searchHistory') || '[]'),
                followedArtists: JSON.parse(localStorage.getItem('followedArtists') || '[]'),
                savedAlbums: JSON.parse(localStorage.getItem('savedAlbums') || '[]')
              }
            })
          });
        } catch (err) {}
      };
      const timeoutId = setTimeout(syncToServer, 2000);
      return () => clearTimeout(timeoutId);
    }
  }, [playlists, history, downloadedSongs, userAiConfig, userProfile, appInitLoading]);
`;

const pollHook = `
  useEffect(() => {
    if (userProfile && !appInitLoading) {
      const interval = setInterval(async () => {
        try {
          function getDeviceName() {
            const ua = navigator.userAgent;
            if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
            if (/android/i.test(ua)) return 'Android Device';
            if (/Macintosh/i.test(ua)) return 'Mac';
            if (/Windows/i.test(ua)) return 'Windows PC';
            if (/Linux/i.test(ua)) return 'Linux PC';
            return 'Web Browser';
          }
          const res = await fetch('/api/user/sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              username: userProfile.username,
              pin: userProfile.pin,
              deviceName: getDeviceName(),
            })
          });
          const data = await res.json();
          if (data.success && data.data) {
             if (data.data.playlists && data.data.playlists.length !== playlists.length) {
               setPlaylists(data.data.playlists);
             }
             if (data.data.history && data.data.history.length !== history.length) {
               setHistory(data.data.history);
             }
             if (data.data.downloadedSongs && data.data.downloadedSongs.length !== downloadedSongs.length) {
               setDownloadedSongs(data.data.downloadedSongs);
             }
             if (data.data.activeDevices && data.data.activeDevices.length !== activeDevices.length) {
               setActiveDevices(data.data.activeDevices);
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
             }
          }
        } catch(e) {}
      }, 10000); // 10 seconds
      return () => clearInterval(interval);
    }
  }, [userProfile, appInitLoading, playlists.length, history.length, downloadedSongs.length, activeDevices.length]);
`;

content = content.replace(
  'export default function App() {',
  'export default function App() {\n' + syncHook + '\n' + pollHook
);

fs.writeFileSync('src/App.tsx', content);
