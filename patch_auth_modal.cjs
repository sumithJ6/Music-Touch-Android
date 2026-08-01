const fs = require('fs');

let content = fs.readFileSync('src/components/AuthModal.tsx', 'utf-8');

// Update login request
content = content.replace(
  'body: JSON.stringify({ username: cleanName, pin: loginPin }),',
  'body: JSON.stringify({ username: cleanName, pin: loginPin, deviceName: getDeviceName() }),'
);

// Add getDeviceName function inside or outside
content = content.replace(
  'export function AuthModal({',
  `function getDeviceName() {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
  if (/android/i.test(ua)) return 'Android Device';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Web Browser';
}

export function AuthModal({`
);

// Process syncData
content = content.replace(
  'const signedProfile = data.userProfile || { username: cleanName, pin: loginPin };',
  `const signedProfile = data.userProfile || { username: cleanName, pin: loginPin };
      if (data.syncData) {
        onSyncComplete({ userProfile: signedProfile, ...data.syncData });
      }`
);

fs.writeFileSync('src/components/AuthModal.tsx', content);

let psvContent = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');
psvContent = psvContent.replace(
  'body: JSON.stringify({ username: cleanName, pin: loginPin }),',
  'body: JSON.stringify({ username: cleanName, pin: loginPin, deviceName: getDeviceName() }),'
);
psvContent = psvContent.replace(
  'export function PrivateServerView({',
  `function getDeviceName() {
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return 'iOS Device';
  if (/android/i.test(ua)) return 'Android Device';
  if (/Macintosh/i.test(ua)) return 'Mac';
  if (/Windows/i.test(ua)) return 'Windows PC';
  if (/Linux/i.test(ua)) return 'Linux PC';
  return 'Web Browser';
}

export function PrivateServerView({`
);
// We don't have onSyncComplete in PrivateServerView, but we can call it if it exists. Wait, PrivateServerView is just for admin/status. We can ignore sync in PrivateServerView since it doesn't need to sync music data.

fs.writeFileSync('src/components/PrivateServerView.tsx', psvContent);

