const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

// We already added a syncHook that posts data when playlists/history etc change.
// Now let's add a polling hook to pull data periodically.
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
             // Only update if there are more items to prevent race conditions 
             // overriding local optimistic updates, or just blindly replace?
             // Since it's a simple app, we can just replace or merge.
             // Actually, the sync endpoint right now will update the server WITH whatever we send.
             // Wait, our previous patch did: \`if (data) { if (data.playlists) account.playlists = data.playlists; ... }\`
             // If we send an empty data object or no data object in the poll, the server will just return the current data.
             
             // We can check if server array length is different, to avoid constant re-renders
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
          }
        } catch(e) {}
      }, 10000); // 10 seconds
      
      return () => clearInterval(interval);
    }
  }, [userProfile, appInitLoading, playlists.length, history.length, downloadedSongs.length, activeDevices.length]);
`;

content = content.replace(
  '// Service Worker Update',
  pollHook + '\n  // Service Worker Update'
);

fs.writeFileSync('src/App.tsx', content);
