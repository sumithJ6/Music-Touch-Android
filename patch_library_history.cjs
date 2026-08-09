const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

// We need to pass onOpenHistory to PlaylistsView.
const targetApp = `<PlaylistsView
              playlists={playlists}
              onPlayPlaylist={(playlist) => {
                setQueue(playlist.songs);
                if (playlist.songs.length > 0) {
                  handlePlayTrack(playlist.songs[0]);
                }
              }}`;

const replacementApp = `<PlaylistsView
              onOpenHistory={() => setViewMode('history')}
              playlists={playlists}
              onPlayPlaylist={(playlist) => {
                setQueue(playlist.songs);
                if (playlist.songs.length > 0) {
                  handlePlayTrack(playlist.songs[0]);
                }
              }}`;

appCode = appCode.replace(targetApp, replacementApp);
fs.writeFileSync('src/App.tsx', appCode);

let pvCode = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

const targetProps = `interface PlaylistsViewProps {`;
const replacementProps = `interface PlaylistsViewProps {\n onOpenHistory?: () => void;`;

pvCode = pvCode.replace(targetProps, replacementProps);

const targetHeader = `<button
 onClick={() => setShowCreateModal(true)}
 className="flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] hover:-translate-y-px text-[var(--text-on-accent)] font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm-tone active:-translate-y-0 transition"
 >
 <Plus className="w-4 h-4" />
 <span className="hidden sm:inline">Create Local Playlist</span><span className="sm:hidden">Create</span>
 </button>`;

const replacementHeader = `<div className="flex items-center gap-2">
 {onOpenHistory && (
   <button
     onClick={onOpenHistory}
     className="md:hidden flex items-center gap-2 bg-[var(--surface-raised)] border border-[var(--border-str)] hover:bg-[var(--border-subtle)] text-[var(--text-primary)] font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm active:-translate-y-0 transition"
   >
     <History className="w-4 h-4" />
     <span>History</span>
   </button>
 )}
 <button
 onClick={() => setShowCreateModal(true)}
 className="flex items-center gap-2 bg-[var(--accent)] hover:bg-[var(--accent-hover)] hover:-translate-y-px text-[var(--text-on-accent)] font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm-tone active:-translate-y-0 transition"
 >
 <Plus className="w-4 h-4" />
 <span className="hidden sm:inline">Create Local Playlist</span><span className="sm:hidden">Create</span>
 </button>
 </div>`;

pvCode = pvCode.replace(targetHeader, replacementHeader);

const pvSignature = `export function PlaylistsView({
 playlists,`;
const replacementPvSignature = `export function PlaylistsView({
 onOpenHistory,
 playlists,`;

pvCode = pvCode.replace(pvSignature, replacementPvSignature);

fs.writeFileSync('src/components/PlaylistsView.tsx', pvCode);

