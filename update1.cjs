const fs = require('fs');

// 1. Update App.tsx Loader & name
let appBody = fs.readFileSync('src/App.tsx', 'utf8');
appBody = appBody.replace(
  '{/* Pristine high-end progress loader bar following standard terracotta gradients */}\n          <div className="w-56 h-[3px] bg-zinc-900 rounded-full overflow-hidden relative border border-zinc-900/40">\n            <div className="absolute left-0 top-0 bottom-0 bg-gradient-to-r from-[#ca5a42] via-[#f43f5e] to-[#ea580c] rounded-full animate-[premium-loading_2s_infinite_cubic-bezier(0.4,0,0.2,1)]" />\n          </div>',
  ''
);

appBody = appBody.replace(
  '<AppLogo size="xl" animate={true} />\n          <div className="text-center space-y-2">\n            <h1 className="text-3xl font-black text-white tracking-tight leading-tight font-display">Music Touch</h1>\n            <p className="text-zinc-500 text-[10px] tracking-widest font-mono uppercase">Initializing High-Fidelity Audio Engine</p>\n          </div>',
  '<div className="text-center mt-8">\n            <h1 className="text-5xl font-black text-white tracking-tighter leading-tight font-display mb-1">Music Touch</h1>\n            <p className="text-zinc-500 text-[10px] tracking-widest font-mono uppercase">Starting...</p>\n          </div>'
);
fs.writeFileSync('src/App.tsx', appBody);


// 2. PlaylistsView - Create AI Playlist button & modal wiring
let playlistBody = fs.readFileSync('src/components/PlaylistsView.tsx', 'utf8');

playlistBody = playlistBody.replace(
  '<Plus className="w-4 h-4" />\n <span>Create Local Playlist</span>\n </button>\n </div>',
  '<Plus className="w-4 h-4" />\n <span className="hidden sm:inline">Create Local Playlist</span><span className="sm:hidden">Create</span>\n </button>\n <button\n onClick={() => setShowAIModal(true)}\n className="flex items-center gap-2 bg-gradient-to-r from-indigo-500 to-purple-600 hover:opacity-90 text-white font-bold text-xs tracking-wide rounded-xl py-2.5 px-4 cursor-pointer shadow-sm-tone transition"\n>\n <Sparkles className="w-4 h-4" />\n <span className="hidden sm:inline">AI Playlist</span><span className="sm:hidden">AI</span>\n </button>\n </div>\n </div>'
);

// We need to render the AI modal
const aiModalStr = `
 {/* AI Playlist Modal Popover */}
 {showAIModal && (
 <div className="fixed inset-x-0 top-0 bottom-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6" style={{ animation: 'fadeUp 0.15s ease-out backwards' }}>
 <form
 onSubmit={handleCreateAIPlaylist}
 className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl p-6 max-w-sm w-full shadow-lg-tone space-y-4 transform scale-100 opacity-100" style={{ animation: 'modalSpring 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)' }}
 >
 <h3 className="text-lg font-black text-white flex items-center gap-2">
 <Sparkles className="w-5 h-5 text-purple-400" />
 AI Generated Playlist
 </h3>
 <p className="text-xs text-zinc-400">Describe the mood, vibe, or genre and Gemini AI will curate 10 tracks.</p>
 <div className="space-y-4 mt-2">
 <textarea
 required
 value={aiPrompt}
 onChange={(e) => setAiPrompt(e.target.value)}
 placeholder="e.g. Late night driving vibes, mostly dark synthwave..."
 className="w-full bg-[var(--surface)] text-[var(--text-primary)] px-4 py-3 rounded-xl border border-[var(--border-subtle)] focus:border-purple-500/50 outline-none transition text-sm min-h-[100px] resize-none"
 />
 <div className="flex gap-3 pt-2">
 <button
 type="button"
 onClick={() => setShowAIModal(false)}
 className="flex-1 bg-[var(--surface-elevated)] hover:bg-[var(--surface-highlight)] text-[var(--text-primary)] font-bold text-xs py-3 rounded-xl transition cursor-pointer"
 >
 Cancel
 </button>
 <button
 type="submit"
 disabled={isGeneratingAI}
 className="flex-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold text-xs py-3 rounded-xl hover:opacity-90 transition disabled:opacity-50 flex justify-center items-center cursor-pointer shadow-md-tone"
 >
 {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : "Generate"}
 </button>
 </div>
 </div>
 </form>
 </div>
 )}
`;

// Insert the modal after Create Playlist Modal
playlistBody = playlistBody.replace(
  '</div>\n </div>\n )}\n\n {/* Local Playlists Grid */}',
  '</div>\n </div>\n )}\n' + aiModalStr + '\n {/* Local Playlists Grid */}'
);

fs.writeFileSync('src/components/PlaylistsView.tsx', playlistBody);

// 3. TrackActionsMenu opacity & z-index
let trackActionsMenuBody = fs.readFileSync('src/components/TrackActionsMenu.tsx', 'utf8');

// Replace the absolute container class (z-50 -> z-[99] + !bg-zinc-950)
trackActionsMenuBody = trackActionsMenuBody.replace(
  'className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-900 border border-zinc-800 shadow-2xl z-50 py-1.5 text-left animate-in fade-in slide-in-from-top-2 duration-100"',
  'className="absolute right-0 mt-2 w-56 rounded-xl bg-zinc-950 !bg-opacity-100 border border-zinc-800 shadow-[0_20px_50px_rgba(0,0,0,0.9)] z-[999] py-1.5 text-left animate-in fade-in slide-in-from-top-2 duration-100"'
);

// We should also replace the hover states for items inside to be consistent
trackActionsMenuBody = trackActionsMenuBody.replace(/hover:bg-zinc-800/g, 'hover:bg-zinc-800/80');
fs.writeFileSync('src/components/TrackActionsMenu.tsx', trackActionsMenuBody);

console.log('App updates applied successfully');
