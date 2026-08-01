const fs = require('fs');

let content = fs.readFileSync('server.ts', 'utf-8');

// Update interface
content = content.replace(
  /export interface DBUserAccount \{([\s\S]*?)\}/,
  `export interface DBUserAccount {\n  username: string;\n  pin: string;\n  createdAt: number;\n  playlists?: any[];\n  history?: any[];\n  downloadedSongs?: any[];\n  userAiConfig?: any;\n  activeDevices?: string[];\n}`
);

// Add sync endpoint
const syncEndpoint = `
  app.post("/api/user/sync", express.json(), (req, res) => {
    try {
      const { username, pin, data, deviceName } = req.body;
      if (!username || !pin) return res.status(400).json({ error: "Missing credentials" });
      const lookupKey = username.trim().toLowerCase();
      const account = dbData.userAccounts[lookupKey];
      if (!account || account.pin !== pin) return res.status(401).json({ error: "Unauthorized" });

      // Update data
      if (data) {
        if (data.playlists) account.playlists = data.playlists;
        if (data.history) account.history = data.history;
        if (data.downloadedSongs) account.downloadedSongs = data.downloadedSongs;
        if (data.userAiConfig) account.userAiConfig = data.userAiConfig;
      }

      // Update devices
      if (deviceName) {
        if (!account.activeDevices) account.activeDevices = [];
        if (!account.activeDevices.includes(deviceName)) {
          account.activeDevices.push(deviceName);
        }
      }

      saveDatabase();
      res.json({
        success: true,
        data: {
          playlists: account.playlists || [],
          history: account.history || [],
          downloadedSongs: account.downloadedSongs || [],
          userAiConfig: account.userAiConfig || null,
          activeDevices: account.activeDevices || []
        }
      });
    } catch (err) {
      res.status(500).json({ error: "Sync failed" });
    }
  });
`;

content = content.replace(
  '// USER STATUS & REQUEST PROGRESS ENDPOINT',
  syncEndpoint + '\n  // USER STATUS & REQUEST PROGRESS ENDPOINT'
);

// In login endpoint, add device to active devices and return data
content = content.replace(
  /res\.json\(\{\s*success: true,\s*message: `Welcome back, @\$\{account\.username\}! Verified in database\.`,\s*userProfile: \{ username: account\.username, pin: account\.pin \},\s*\}\);/g,
  `
      const deviceName = req.body.deviceName;
      if (deviceName) {
        if (!account.activeDevices) account.activeDevices = [];
        if (!account.activeDevices.includes(deviceName)) account.activeDevices.push(deviceName);
        saveDatabase();
      }
      res.json({
        success: true,
        message: \`Welcome back, @\${account.username}! Verified in database.\`,
        userProfile: { username: account.username, pin: account.pin },
        syncData: {
          playlists: account.playlists || [],
          history: account.history || [],
          downloadedSongs: account.downloadedSongs || [],
          userAiConfig: account.userAiConfig || null,
          activeDevices: account.activeDevices || []
        }
      });
  `
);

fs.writeFileSync('server.ts', content);
