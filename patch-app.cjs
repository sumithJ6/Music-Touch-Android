const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// Also make sure History and Disc icons are imported
if (!code.includes('import {') || (!code.includes('History') && !code.includes('Disc'))) {
    code = code.replace(/import \{.*?\} from 'lucide-react';/, match => {
        if (!match.includes('History')) match = match.replace('}', ', History }');
        if (!match.includes('Disc')) match = match.replace('}', ', Disc }');
        return match;
    });
}

const historyQueueCode = `
          {viewMode === 'queue' && (
             <div className="p-6 md:p-10 max-w-5xl mx-auto w-full animate-in fade-in">
               <div className="flex items-center justify-between mb-8">
                 <div>
                   <h1 className="text-4xl font-black tracking-tight text-[var(--text-primary)] mb-2">Up Next</h1>
                   <p className="text-[var(--text-secondary)]">{queue.length} {queue.length === 1 ? 'track' : 'tracks'} in queue</p>
                 </div>
                 {queue.length > 0 && (
                   <button onClick={() => setQueue([])} className="px-4 py-2 bg-[var(--surface-elevated)] hover:bg-[var(--surface-raised)] text-[var(--text-primary)] rounded-full text-sm font-bold transition">
                     Clear Queue
                   </button>
                 )}
               </div>
               
               {queue.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <Disc className="w-16 h-16 text-[var(--text-muted)] mx-auto mb-4" />
                   <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Your queue is empty</h3>
                   <p className="text-[var(--text-secondary)]">Add some tracks to get the party started.</p>
                   <button onClick={() => setViewMode('explore')} className="mt-6 px-6 py-2 bg-[var(--accent)] text-[var(--text-on-accent)] rounded-full font-bold">Explore Music</button>
                 </div>
               ) : (
                 <QueueList 
                    queue={queue}
                    currentTrackIndex={null}
                    onPlay={(i) => {
                      const track = queue[i];
                      setQueue(prev => prev.filter((_, idx) => idx !== i));
                      handlePlayTrack(track);
                    }}
                    onReorder={setQueue}
                    onRemove={(i) => setQueue(prev => prev.filter((_, idx) => idx !== i))}
                    playlists={playlists}
                    onAddToPlaylist={(t, pId) => {
                      setPlaylists(prev => prev.map(p => {
                        if (p.id === pId) {
                          return { ...p, songs: [...p.songs, t] };
                        }
                        return p;
                      }));
                      showToast(\`Added to playlist\`);
                    }}
                 />
               )}
             </div>
          )}

          {viewMode === 'history' && (
             <div className="p-6 md:p-10 max-w-5xl mx-auto w-full animate-in fade-in">
               <div className="flex items-center justify-between mb-8">
                 <div>
                   <h1 className="text-4xl font-black tracking-tight text-[var(--text-primary)] mb-2">Listening History</h1>
                   <p className="text-[var(--text-secondary)]">Your recently played tracks</p>
                 </div>
                 {history.length > 0 && (
                   <button onClick={() => setHistory([])} className="px-4 py-2 bg-[var(--surface-elevated)] hover:bg-[var(--surface-raised)] text-[var(--text-primary)] rounded-full text-sm font-bold transition">
                     Clear History
                   </button>
                 )}
               </div>
               
               {history.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <History className="w-16 h-16 text-[var(--text-muted)] mx-auto mb-4" />
                   <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">No history yet</h3>
                   <p className="text-[var(--text-secondary)]">Tracks you play will appear here.</p>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] overflow-hidden">
                   <TrackList 
                     tracks={history.map(h => h.song)}
                     currentTrackId={currentTrack?.videoId}
                     onPlay={(track) => handlePlayTrack(track)}
                     onAddToQueue={handleAddToQueue}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) {
                            return { ...p, songs: [...p.songs, t] };
                          }
                          return p;
                        }));
                        showToast(\`Added to playlist\`);
                     }}
                   />
                 </div>
               )}
             </div>
          )}
`;

const insertIndex = code.indexOf("{viewMode === 'private' && (");
if (insertIndex > -1) {
    code = code.substring(0, insertIndex) + historyQueueCode + '\n          ' + code.substring(insertIndex);
    fs.writeFileSync('src/App.tsx', code);
    console.log("Patched successfully");
} else {
    console.log("Could not find insert index");
}
