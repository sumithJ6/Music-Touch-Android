const fs = require('fs');

let sidebar = fs.readFileSync('src/components/Sidebar.tsx', 'utf8');
sidebar = sidebar.replace("label: 'Explore'", "label: 'Browse'");
sidebar = sidebar.replace("label: 'My Playlists'", "label: 'Playlists'");
sidebar = sidebar.replace("label: 'Play Queue'", "label: 'Queue'");
sidebar = sidebar.replace("label: 'Listening History'", "label: 'History'");
sidebar = sidebar.replace("label: 'Offline Downloads'", "label: 'Downloaded'");
fs.writeFileSync('src/components/Sidebar.tsx', sidebar);

let explore = fs.readFileSync('src/components/ExploreView.tsx', 'utf8');
explore = explore.replace("Discover", "Browse");
explore = explore.replace("Analyzing your taste...", "Listen Now");
explore = explore.replace("Trending Picks", "Top Songs");
explore = explore.replace("Jump Back In", "Recently Played");
fs.writeFileSync('src/components/ExploreView.tsx', explore);

let app = fs.readFileSync('src/App.tsx', 'utf8');
app = app.replace("Music Touch", "Music");
app = app.replace("Music Touch", "Music"); 
fs.writeFileSync('src/App.tsx', app);

let pview = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');
pview = pview.replace(/className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-90 text-white font-bold text-xs tracking-wide rounded-xl py-2\.5 px-4 cursor-pointer shadow-sm-tone transition"/, 
'className="flex items-center gap-2 bg-[var(--surface-elevated)] hover:bg-[var(--surface-highlight)] text-[var(--accent)] font-medium text-[13px] rounded-lg py-1.5 px-3 cursor-pointer transition"');
pview = pview.replace(/<span className="hidden sm:inline">AI Playlist<\/span><span className="sm:hidden">AI<\/span>/g, '<span className="hidden sm:inline">Smart Playlist</span><span className="sm:hidden">Smart</span>');
pview = pview.replace(/AI Generated Playlist/g, 'Smart Playlist');
pview = pview.replace(/<Sparkles className="w-5 h-5 text-purple-400" \/>/g, '<Sparkles className="w-5 h-5 text-[var(--accent)]" />');
pview = pview.replace(/bg-gradient-to-r from-indigo-500 to-purple-600/g, 'bg-[var(--accent)]');
fs.writeFileSync('src/components/PlaylistsView.tsx', pview);
