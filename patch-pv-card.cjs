const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

const regex = /\{playlist\.id !== 'liked_songs' && \(\s*<button\s*onClick=\{\(e\) => \{\s*e\.stopPropagation\(\);\s*onDeletePlaylist\(playlist\.id\);\s*\}\}\s*className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 p-2 text-\[var\(--text-muted\)\] hover:text-red-400 hover:bg-red-500\/10 rounded-full transition-all cursor-pointer"\s*title="Delete Playlist"\s*>\s*<Trash2 className="w-4 h-4" \/>\s*<\/button>\s*\)\}/;

const newHTML = `{playlist.id !== 'liked_songs' && (
      <div className="absolute right-3 top-3 opacity-0 group-hover:opacity-100 flex gap-1">
         <button
           onClick={(e) => {
             e.stopPropagation();
             handleOpenPlaylist(playlist);
             setIsEditing(true);
             setEditPlaylistName(playlist.name);
             setEditPlaylistDesc(playlist.description || '');
           }}
           className="p-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-highlight)] rounded-full transition-all cursor-pointer"
           title="Edit Playlist"
         >
           <FolderOpen className="w-4 h-4" />
         </button>
         <button
           onClick={(e) => {
             e.stopPropagation();
             onDeletePlaylist(playlist.id);
           }}
           className="p-2 text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-full transition-all cursor-pointer"
           title="Delete Playlist"
         >
           <Trash2 className="w-4 h-4" />
         </button>
      </div>
    )}`;

code = code.replace(regex, newHTML);
fs.writeFileSync('src/components/PlaylistsView.tsx', code);
