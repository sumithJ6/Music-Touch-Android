const fs = require('fs');
let content = fs.readFileSync('server.ts', 'utf-8');

content = content.replace(
  'activeDevices?: string[];',
  'activeDevices?: string[];\n  searchHistory?: any[];\n  followedArtists?: any[];\n  savedAlbums?: any[];'
);

content = content.replace(
  'if (data.userAiConfig) account.userAiConfig = data.userAiConfig;',
  `if (data.userAiConfig) account.userAiConfig = data.userAiConfig;
        if (data.searchHistory) account.searchHistory = data.searchHistory;
        if (data.followedArtists) account.followedArtists = data.followedArtists;
        if (data.savedAlbums) account.savedAlbums = data.savedAlbums;`
);

content = content.replace(
  'activeDevices: account.activeDevices || []',
  `activeDevices: account.activeDevices || [],
          searchHistory: account.searchHistory || [],
          followedArtists: account.followedArtists || [],
          savedAlbums: account.savedAlbums || []`
);

content = content.replace(
  'activeDevices: account.activeDevices || []',
  `activeDevices: account.activeDevices || [],
          searchHistory: account.searchHistory || [],
          followedArtists: account.followedArtists || [],
          savedAlbums: account.savedAlbums || []`
);

fs.writeFileSync('server.ts', content);
