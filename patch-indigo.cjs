const fs = require('fs');
let adminCode = fs.readFileSync('src/components/AdminView.tsx', 'utf-8');
adminCode = adminCode.replace(/text-indigo-300/g, 'text-[var(--accent)]');
fs.writeFileSync('src/components/AdminView.tsx', adminCode);

let sidebarCode = fs.readFileSync('src/components/Sidebar.tsx', 'utf-8');
sidebarCode = sidebarCode.replace(/text-indigo-300/g, 'text-[var(--accent-hover)]');
fs.writeFileSync('src/components/Sidebar.tsx', sidebarCode);

let privateServerCode = fs.readFileSync('src/components/PrivateServerView.tsx', 'utf-8');
privateServerCode = privateServerCode.replace(/text-indigo-300/g, 'text-[var(--accent)]');
fs.writeFileSync('src/components/PrivateServerView.tsx', privateServerCode);
