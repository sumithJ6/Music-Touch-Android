const fs = require('fs');
let code = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

const heroRegex = /<h1 className="text-2xl sm:text-3xl font-black text-\[var\(--text-primary\)\] tracking-tight">\{selectedPlaylist\.name\}<\/h1>\s*\{selectedPlaylist\.description && \(\s*<p className="text-\[var\(--text-secondary\)\] text-xs sm:text-sm mt-2 leading-relaxed font-normal">\{selectedPlaylist\.description\}<\/p>\s*\)\}/;

const editedHero = `
  {isEditing ? (
    <div className="flex-1 flex flex-col justify-end text-center md:text-left min-w-0 mt-2 space-y-3 w-full max-w-xl">
        <input 
            type="text" 
            value={editPlaylistName} 
            onChange={e => setEditPlaylistName(e.target.value)} 
            className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-xl font-black text-[var(--text-primary)]" 
            placeholder="Playlist Name"
        />
        <textarea 
            value={editPlaylistDesc} 
            onChange={e => setEditPlaylistDesc(e.target.value)} 
            className="w-full bg-[var(--surface-elevated)] border border-[var(--border-subtle)] rounded-xl px-4 py-2 text-sm text-[var(--text-secondary)] resize-none" 
            rows={2} 
            placeholder="Description"
        />
        <div className="flex gap-2 justify-center md:justify-start">
            <button onClick={() => { setIsEditing(false); setEditPlaylistName(selectedPlaylist.name); setEditPlaylistDesc(selectedPlaylist.description || ''); }} className="px-4 py-2 text-xs font-bold bg-[var(--surface-elevated)] rounded-xl border border-[var(--border-subtle)] cursor-pointer">Cancel</button>
            <button onClick={(e) => { handleEditSubmit(e as any); setIsEditing(false); }} className="px-4 py-2 text-xs font-bold bg-[var(--accent)] text-white rounded-xl cursor-pointer">Save Changes</button>
        </div>
    </div>
  ) : (
    <>
      <h1 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] tracking-tight">{selectedPlaylist.name}</h1>
      
      {selectedPlaylist.description && (
      <p className="text-[var(--text-secondary)] text-xs sm:text-sm mt-2 leading-relaxed font-normal">{selectedPlaylist.description}</p>
      )}
    </>
  )}
`;

code = code.replace(heroRegex, editedHero);

const editButtonRegex = /\{selectedPlaylist\.isLocal && onUpdatePlaylist && \(\s*<button\s*onClick=\{openEditModal\}\s*className="flex items-center gap-1\.5 p-3 text-\[var\(--text-secondary\)\] hover:text-\[var\(--text-primary\)\] bg-\[var\(--surface-elevated\)\] hover:bg-\[var\(--surface-highlight\)\] border border-\[var\(--border-subtle\)\] rounded-xl cursor-pointer shadow-sm"\s*title="Edit Playlist Details"\s*>\s*<FolderOpen className="w-4 h-4" \/>\s*<\/button>\s*\)\}/;

const newEditToggle = `{selectedPlaylist.isLocal && onUpdatePlaylist && (
                <button
                  onClick={() => { setIsEditing(!isEditing); if(!isEditing) { setEditPlaylistName(selectedPlaylist.name); setEditPlaylistDesc(selectedPlaylist.description || ''); } }}
                  className={\`flex items-center gap-1.5 px-4 py-3 \${isEditing ? 'bg-[var(--accent)] text-white shadow-lg' : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-highlight)]'} border border-[var(--border-subtle)] rounded-xl cursor-pointer transition-all\`}
                  title={isEditing ? "Finish Editing" : "Edit Playlist"}
                >
                  <FolderOpen className={\`w-4 h-4 \${isEditing ? 'text-white' : ''}\`} />
                  <span className="font-bold text-xs">{isEditing ? "Done" : ""}</span>
                </button>
              )}`;

code = code.replace(editButtonRegex, newEditToggle);

const tracklistRegex = /onRemove=\{selectedPlaylist\.isLocal !== false \? \(track\) => onRemoveTrackFromPlaylist\(track, selectedPlaylist\.id\) : undefined\}/;

const newTracklistCode = `onRemove={isEditing && selectedPlaylist.isLocal !== false ? (track) => onRemoveTrackFromPlaylist(track, selectedPlaylist.id) : undefined}
 onMoveUp={isEditing && selectedPlaylist.isLocal !== false ? handleMoveUp : undefined}
 onMoveDown={isEditing && selectedPlaylist.isLocal !== false ? handleMoveDown : undefined}`;

code = code.replace(tracklistRegex, newTracklistCode);

fs.writeFileSync('src/components/PlaylistsView.tsx', code);
