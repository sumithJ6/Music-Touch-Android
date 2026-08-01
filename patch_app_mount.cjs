const fs = require('fs');
let content = fs.readFileSync('src/App.tsx', 'utf-8');

const pullSyncOnMount = `
  useEffect(() => {
    if (userProfile && appInitLoading) {
      const pullSync = async () => {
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
             handleSyncComplete({ ...data.data, fromMount: true });
          }
        } catch(e) {}
      };
      pullSync();
    }
  }, [userProfile, appInitLoading]);
`;

content = content.replace(
  'export default function App() {',
  'export default function App() {\n' + pullSyncOnMount
);

fs.writeFileSync('src/App.tsx', content);
