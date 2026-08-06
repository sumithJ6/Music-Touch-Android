const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const startIdx = code.indexOf("{viewMode === 'search' && (");
const endIdx = code.indexOf("{viewMode === 'private' && (");

const newCode = `{viewMode === 'search' && (
            <SearchView 
              query={searchQuery}
              activeTab={searchActiveTab}
              setActiveTab={setSearchActiveTab}
              onSearch={(q) => setSearchQuery(q)}
              onPlay={(track, idx) => {
                 handlePlayTrack(track);
              }}
              onAddToQueue={handleAddToQueue}
              onStartRadio={handleStartRadio}
              onMoreLikeThis={handleMoreLikeThis}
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

          {viewMode === 'playlists' && (
            <PlaylistsView
               playlists={playlists}
               onPlay={(t) => handlePlayTrack(t)}
               onAddToQueue={handleAddToQueue}
               onCreatePlaylist={handleCreatePlaylist}
               onDeletePlaylist={(id) => setPlaylists(prev => prev.filter(p => p.id !== id))}
               onRemoveFromPlaylist={(tId, pId) => setPlaylists(prev => prev.map(p => {
                 if (p.id === pId) return { ...p, songs: p.songs.filter(s => s.videoId !== tId) };
                 return p;
               }))}
               currentTrackId={currentTrack?.videoId}
            />
          )}

          {viewMode === 'settings' && (
             <SettingsView 
               userProfile={userProfile} 
               onSaveProfile={handleSaveProfile}
               showToast={showToast}
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
             />
          )}

          {viewMode === 'history' && (
             <div className="max-w-4xl mx-auto pb-24">
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">History</h2>
               </div>
               
               {history.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">No listening history yet</div>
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

code = code.substring(0, startIdx) + newCode + code.substring(endIdx);
fs.writeFileSync('src/App.tsx', code);
console.log("App fixed");
