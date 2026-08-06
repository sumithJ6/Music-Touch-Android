const fs = require('fs');
let code = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

// Move let mobileNavItems up
code = code.replace(/let mobileNavItems = \[\n    \{ id: 'explore', label: 'Explore', icon: Compass \},\n    \{ id: 'search', label: 'Search', icon: Search \},\n    \{ id: 'playlists', label: 'Library', icon: Library \},\n    \{ id: 'queue', label: 'Queue', icon: Disc, badge: queueLength > 0 \? queueLength : undefined \},\n    \{ id: 'settings', label: 'Settings', icon: Settings \},\n  \];/g, '');

const insertBefore = '  if (privacyMode) {';
code = code.replace(insertBefore, `  let mobileNavItems = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'search', label: 'Search', icon: Search },
    { id: 'playlists', label: 'Library', icon: Library },
    { id: 'queue', label: 'Queue', icon: Disc, badge: queueLength > 0 ? queueLength : undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];\n` + insertBefore);

fs.writeFileSync('src/components/Sidebar.tsx', code);
console.log("Sidebar patched");
