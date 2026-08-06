const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const insertAfter = "{viewMode === 'history' && (";
const newQueueView = `
          {viewMode === 'queue' && (
             <div className="max-w-4xl mx-auto pb-24">
               <div className="flex items-center justify-between mb-8">
                 <h2 className="text-3xl font-black text-[var(--text-primary)]">Queue</h2>
               </div>
               {queue.length === 0 ? (
                 <div className="text-center py-20 bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)]">
                   <div className="text-[var(--text-muted)]">Queue is empty</div>
                 </div>
               ) : (
                 <div className="bg-[var(--surface-raised)] rounded-2xl border border-[var(--border-str)] p-4">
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
                   />
                 </div>
               )}
             </div>
          )}
`;

if (!code.includes("viewMode === 'queue'")) {
    const splitIndex = code.indexOf(insertAfter);
    code = code.substring(0, splitIndex) + newQueueView + code.substring(splitIndex);
    fs.writeFileSync('src/App.tsx', code);
    console.log("Added queue view mode");
}
