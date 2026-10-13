const fs = require('fs');

// --- App.tsx ---
let appCode = fs.readFileSync('src/App.tsx', 'utf8');

// viewMode 'downloads'
appCode = appCode.replace(/ \| \'downloads\'/g, '');

// downloadedIds state
appCode = appCode.replace(/  const \[downloadedIds\, setDownloadedIds\] \= useState\<string\[\]\>\(\[\]\)\;\n/g, '');

// localStorage read
appCode = appCode.replace(/      const stD \= localStorage\.getItem\(\'music_downloadedIds\'\)\;\n/g, '');
appCode = appCode.replace(/      if \(stD\) setDownloadedIds\(JSON\.parse\(stD\)\)\;\n/g, '');

// props
appCode = appCode.replace(/downloadedIds=\{downloadedIds\}/g, '');

fs.writeFileSync('src/App.tsx', appCode);


// --- Sidebar.tsx ---
let sideCode = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');

// imports
sideCode = sideCode.replace(/, Download/, '');

// viewMode types
sideCode = sideCode.replace(/ \| \'downloads\'/g, '');

// link
sideCode = sideCode.replace(/          <button onClick=\{\(\) \=\> setViewMode\('downloads'\)\} className=\{\`w\-full flex items\-center gap\-3 px\-4 py\-3 rounded\-xl text\-sm font\-medium transition\-colors \$\{viewMode \=\=\= 'downloads' \? 'bg\-\[var\(\-\-surface\-elevated\)\] text\-\[var\(\-\-accent\)\]' \: 'text\-\[var\(\-\-text\-secondary\)\] hover\:bg\-\[var\(\-\-surface\-raised\)\] hover\:text\-\[var\(\-\-text\-primary\)\]'\}\`\}>\n            <Download className="w\-5 h\-5" \/>\n            Downloads\n          <\/button>\n/g, '');

fs.writeFileSync('src/components/Sidebar.tsx', sideCode);


// --- Privacy Policy (AuthModal, LandingPages, LegalViews) ---
const ppText = "listening history, downloaded tracks, and playlists";
const newPpText = "listening history, and playlists";

const replaceInFile = (file) => {
    if (!fs.existsSync(file)) return;
    let text = fs.readFileSync(file, 'utf8');
    text = text.replace(new RegExp(ppText, 'g'), newPpText);
    fs.writeFileSync(file, text);
};

replaceInFile('src/components/AuthModal.tsx');
replaceInFile('src/components/LandingPages.tsx');
replaceInFile('src/components/LegalViews.tsx');


// --- DeviceSyncModal ---
let dsmCode = fs.readFileSync('src/components/DeviceSyncModal.tsx', 'utf8');
dsmCode = dsmCode.replace(/, Download/g, '');
dsmCode = dsmCode.replace(/                <Download className=\"w\-3\.5 h\-3\.5 text\-\[var\(\-\-accent\)\]\" \/>\n/g, '');
dsmCode = dsmCode.replace(/                <span\>Downloads<\/span>\n/g, '');
fs.writeFileSync('src/components/DeviceSyncModal.tsx', dsmCode);


// --- SearchBar ---
let sbCode = fs.readFileSync('src/components/SearchBar.tsx', 'utf8');
sbCode = sbCode.replace(/ \| \'downloads\'/g, '');
fs.writeFileSync('src/components/SearchBar.tsx', sbCode);

// --- ArtistView & AlbumView ---
replaceInFile('src/components/ArtistView.tsx');
replaceInFile('src/components/AlbumView.tsx');


