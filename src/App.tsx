import { getArtistName } from './utils';
import { logAction, getActions } from './tracking';
import { TrackList } from './components/TrackList';
import { Disc, History, Sparkles } from 'lucide-react';
import React, { useState, useEffect, useRef } from 'react';
import { SearchBar } from './components/SearchBar';
import { Sidebar } from './components/Sidebar';
import { Player } from './components/Player';
import { QueueList } from './components/QueueList';
import { PlaylistsView } from './components/PlaylistsView';
import { ExploreView } from './components/ExploreView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { AlbumView } from './components/AlbumView';
import { ArtistView } from './components/ArtistView';
import { ShareDialog } from './components/ShareDialog';
import { PrivateServerView } from './components/PrivateServerView';
import { AdminView } from './components/AdminView';
import { EntrancePolicyModal } from './components/EntrancePolicyModal';
import { DeviceSyncModal } from './components/DeviceSyncModal';
import { AuthModal } from './components/AuthModal';
import { LandingPages } from './components/LandingPages';
import { YTSearchResult, YTSong, YTPlaylist, ActivityLogItem } from './types';

export default function App() {
  const [enteredApp, setEnteredApp] = useState(false);
  const [userProfile, setUserProfile] = useState<{ username: string; pin: string } | null>(null);

  const [viewMode, setViewMode] = useState<'explore' | 'search' | 'queue' | 'history' | 'downloads' | 'playlists' | 'settings' | 'album' | 'artist' | 'private' | 'admin'>('explore');
  const [currentTrack, setCurrentTrack] = useState<YTSong | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [queue, setQueue] = useState<YTSong[]>([]);
  const [history, setHistory] = useState<ActivityLogItem[]>([]);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<YTPlaylist[]>([]);
  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [volume, setVolume] = useState(1);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
  const [aiEnabled, setAiEnabled] = useState(false);
  
  useEffect(() => {
    let interval: any;
    if (sleepSecondsLeft !== null && sleepSecondsLeft > 0) {
      interval = setInterval(() => {
        setSleepSecondsLeft(prev => {
          if (prev !== null && prev <= 1) {
            setIsPlaying(false);
            setSleepTimerOption(0);
            return null;
          }
          return prev !== null ? prev - 1 : null;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [sleepSecondsLeft]);

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActiveTab, setSearchActiveTab] = useState('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  
  useEffect(() => {
    if (privacyMode && !['search', 'settings', 'private'].includes(viewMode)) {
      setViewMode('search');
    }
  }, [privacyMode, viewMode]);

  const [viewPlaylistsMode, setViewPlaylistsMode] = useState<'list' | 'detail'>('list');
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  // Initialize from localStorage
  
  useEffect(() => {
    logAction('tab', viewMode);
  }, [viewMode]);

  
  useEffect(() => {
    let active = true;
    const fetchAutoQueue = async () => {
      if (queue.length < 2 && currentTrack) {
        try {
          const actions = getActions();
          const res = await fetch('/api/recommend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              aiEnabled,
              history,
              queue,
              currentTrack,
              recentActions: actions
            })
          });
          const data = await res.json();
          if (active && data.song) {
            // only add if it's not already in the queue recently
            if (!queue.some(q => q.videoId === data.song.videoId)) {
               setQueue(prev => [...prev, data.song]);
            }
          }
        } catch (e) {
          console.error("Auto queue failed", e);
        }
      }
    };
    
    // debounce slightly to avoid multiple calls
    const timeout = setTimeout(fetchAutoQueue, 1500);
    return () => { active = false; clearTimeout(timeout); };
  }, [queue.length, currentTrack, aiEnabled]);
useEffect(() => {
    if (searchQuery) logAction('search', searchQuery);
  }, [searchQuery]);

useEffect(() => {
    try {
      const storedProfile = localStorage.getItem('userProfile');
      if (storedProfile) {
        setUserProfile(JSON.parse(storedProfile));
        setEnteredApp(true);
      }
      const storedEntered = localStorage.getItem('enteredApp');
      if (storedEntered === 'true') {
        setEnteredApp(true);
      }
      
      const stQ = localStorage.getItem('music_queue');
      if (stQ) setQueue(JSON.parse(stQ));
      const stH = localStorage.getItem('music_history');
      if (stH) setHistory(JSON.parse(stH));
      const stP = localStorage.getItem('music_playlists');
      if (stP) setPlaylists(JSON.parse(stP));
      const stD = localStorage.getItem('music_downloadedIds');
      if (stD) setDownloadedIds(JSON.parse(stD));
    } catch (e) {}
  }, []);

  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_queue', JSON.stringify(queue));
  }, [queue]);
  
  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    if (!privacyMode) localStorage.setItem('music_playlists', JSON.stringify(playlists));
  }, [playlists]);

  const handleEnterApp = () => {
    setEnteredApp(true);
    localStorage.setItem('enteredApp', 'true');
  };

  
  const getLocalStateData = () => {
    return {
      queue,
      history,
      playlists,
      userProfile,
      privacyMode,
      aiEnabled,
      sleepTimerOption
    };
  };

  const handleSyncComplete = (data: any) => {
    if (data.queue) setQueue(data.queue);
    if (data.history) setHistory(data.history);
    if (data.playlists) setPlaylists(data.playlists);
    if (data.userProfile !== undefined) setUserProfile(data.userProfile);
    if (data.privacyMode !== undefined) setPrivacyMode(data.privacyMode);
    if (data.aiEnabled !== undefined) setAiEnabled(data.aiEnabled);
    if (data.sleepTimerOption !== undefined) setSleepTimerOption(data.sleepTimerOption);
    
    showToast("Device sync completed successfully!");
    setIsSyncModalOpen(false);
  };

  const handleSaveProfile = (profile: any) => {
    setUserProfile(profile);
    if (profile) {
      localStorage.setItem('userProfile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('userProfile');
    }
  };

  const showToast = (msg: string) => {
    console.log("Toast:", msg);
  };

  const handlePlayTrack = (track: YTSong) => {
    logAction('play', { name: track.name, artistName: getArtistName(track.artist), videoId: track.videoId });
    setCurrentTrack(track);
    setIsPlaying(true);
    
    // Add to history
    if (!privacyMode) {
      setHistory(prev => {
        const newItem: ActivityLogItem = { song: track, playedDuration: 0, totalDuration: track.duration, skipped: false, timestamp: Date.now() };
        return [newItem, ...prev].slice(0, 50);
      });
    }
  };

  const handleAddToQueue = (track: YTSong) => {
    setQueue(prev => [...prev, track]);
    showToast("Added to queue");
  };

  const handleStartRadio = async (track: YTSong) => {
    showToast('Starting radio for ' + track.name + '...');
    try {
      const artistName = getArtistName(track.artist);
      const res = await fetch(`/api/radio?track=${encodeURIComponent(track.name)}&artist=${encodeURIComponent(artistName)}`);
      const data = await res.json();
      if (data.results && data.results.length > 0) {
        setQueue(data.results);
        handlePlayTrack(track); // Start playing the track, the queue acts as "Up Next"
        showToast('Radio started');
      } else {
        showToast('Could not find radio tracks');
      }
    } catch (e) {
      showToast('Failed to start radio');
    }
  };

  const handleMoreLikeThis = (track: YTSong) => {
    const artistName = getArtistName(track.artist);
    setSearchQuery(artistName);
    setViewMode('search');
    showToast(`Finding more from ${artistName}`);
  };

  
  
  const handleNext = async () => {
    if (queue.length > 0) {
      const next = queue[0];
      setQueue(prev => prev.slice(1));
      handlePlayTrack(next);
    }
  };

  const handlePrevious = () => {
    if (history.length > 1) {
      const prevTrack = history[1].song;
      if (currentTrack) {
        setQueue(prevQueue => [currentTrack, ...prevQueue]);
      }
      setHistory(prev => prev.slice(2));
      handlePlayTrack(prevTrack);
    }
  };
  
  const handleArtistClick = (id: string) => {
    setSelectedArtistId(id);
    setViewMode('artist');
  };

  if (!enteredApp) {
    return <LandingPages onEnterApp={handleEnterApp} onSaveProfile={handleSaveProfile} showToast={showToast} />;
  }

  return (
    <div className="flex h-screen bg-[var(--surface-base)] text-[var(--text-primary)] font-sans overflow-hidden">
      <Sidebar privacyMode={privacyMode} 
        viewMode={viewMode}
        setViewMode={setViewMode}
        queueLength={queue.length}
        onOpenSettings={() => setViewMode('settings')}
        sleepSecondsLeft={sleepSecondsLeft}
        sleepTimerOption={sleepTimerOption}
        handleSetSleepTimer={setSleepTimerOption}
        aiEnabled={aiEnabled}
        setAiEnabled={setAiEnabled}
         onOpenSyncModal={() => setIsSyncModalOpen(true)}
        userProfile={userProfile}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
      />
      
      <div className="flex-1 flex flex-col min-w-0">
        <SearchBar 
          currentQuery={searchQuery}
          activeTab={searchActiveTab}
          onSearch={(q) => { setSearchQuery(q); setViewMode('search'); }}
          isLoading={false}
          onOpenSettings={() => setViewMode('settings')}
          viewMode={viewMode}
          setViewMode={setViewMode}
          userProfile={userProfile}
        />
        
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-8 relative">
          {privacyMode && (
            <div className="mb-6 bg-[var(--accent)]/10 border border-[var(--accent)]/30 rounded-xl p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3 text-[var(--text-primary)]">
                <Sparkles className="w-5 h-5 text-[var(--accent)]" />
                <p className="text-sm font-medium">You are currently in <strong className="text-[var(--accent)]">Private Mode</strong>. Tracking is off.</p>
              </div>
              <button 
                onClick={() => setViewMode('settings')}
                className="text-xs font-bold bg-[var(--surface-elevated)] hover:bg-[var(--surface-raised)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                Turn off in Settings
              </button>
            </div>
          )}

          {viewMode === 'explore' && (
            <ExploreView 
              onPlayTrack={handlePlayTrack}
              onAddToQueue={handleAddToQueue}
              history={history.map(h => h.song)}
              activityLog={history}
              onArtistClick={handleArtistClick}
            />
          )}
          
          {viewMode === 'search' && (
            <SearchView 
              query={searchQuery}
              activeTab={searchActiveTab}
              setActiveTab={setSearchActiveTab}
              onSearch={(q) => setSearchQuery(q)}
              onPlay={(track, remaining) => {
                 handlePlayTrack(track);
                 if (remaining && remaining.length > 0) {
                     setQueue(remaining);
                 }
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
                showToast(`Added to playlist`);
              }}
              onCreatePlaylistWithTrack={(t) => showToast('Created playlist with ' + t.name)}
              hasSearched={true}
            />
          )}

          {viewMode === 'playlists' && (
            <PlaylistsView
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis}
               playlists={playlists}
               onPlayPlaylist={(p) => { if (p.songs.length) handlePlayTrack(p.songs[0]); }}
               onAddToQueue={handleAddToQueue}
               onCreatePlaylist={(name) => { setPlaylists(prev => [...prev, {id: 'local_' + Date.now().toString(), name, songs: [], createdAt: Date.now(), isLocal: true}]); showToast('Playlist created'); }}
               onDeletePlaylist={(id) => setPlaylists(prev => prev.filter(p => p.id !== id))}
               onRemoveTrackFromPlaylist={(t, pId) => setPlaylists(prev => prev.map(p => {
                 if (p.id === pId) return { ...p, songs: p.songs.filter(s => s.videoId !== t.videoId) };
                 return p;
               }))}
               onPlayTrack={(t) => handlePlayTrack(t)}
               onAddToPlaylist={(t, pId) => {
                 setPlaylists(prev => prev.map(p => {
                   if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                   return p;
                 }));
                 showToast('Added to playlist');
               }}
               viewPlaylistsMode={viewPlaylistsMode}
               setViewPlaylistsMode={setViewPlaylistsMode}
            />
          )}

          {viewMode === 'settings' && (
             <SettingsView 
               aiEnabled={aiEnabled}
               setAiEnabled={setAiEnabled}
               sleepSecondsLeft={sleepSecondsLeft}
               sleepTimerOption={sleepTimerOption}
               handleSetSleepTimer={(mins) => {
                 setSleepTimerOption(mins);
                 if (mins > 0) setSleepSecondsLeft(mins * 60);
                 else setSleepSecondsLeft(null);
               }}
               onClearHistory={() => setHistory([])}
               onClearPlaylists={() => setPlaylists([])}
               showToast={showToast}
               activityLog={history}
               privacyMode={privacyMode}
               setPrivacyMode={setPrivacyMode}
               userProfile={userProfile}
               onSaveProfile={setUserProfile}
               onOpenAuthModal={() => setIsAuthModalOpen(true)}
               onOpenSyncModal={() => setIsSyncModalOpen(true)}
               onOpenPrivateServer={() => setViewMode('private')}
             />
          )}

          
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
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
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
                          if (p.id === pId) return { ...p, songs: [...p.songs, t] };
                          return p;
                        }));
                        showToast('Added to playlist');
                     }}
                   />
                 </div>
               )}
             </div>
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
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
                     tracks={history.map(h => h.song)}
                     currentTrackId={currentTrack?.videoId}
                     onPlay={(track) => handlePlayTrack(track)}
                     onAddToQueue={handleAddToQueue}
                     onRemove={(track) => {
                       setHistory(prev => prev.filter(h => h.song.videoId !== track.videoId));
                       showToast("Removed from history");
                     }}
                     playlists={playlists}
                     onAddToPlaylist={(t, pId) => {
                        setPlaylists(prev => prev.map(p => {
                          if (p.id === pId) {
                            return { ...p, songs: [...p.songs, t] };
                          }
                          return p;
                        }));
                        showToast(`Added to playlist`);
                     }}
                   />
                 </div>
               )}
             </div>
          )}
          
          {viewMode === 'private' && (
            <PrivateServerView userProfile={userProfile} showToast={showToast} onSaveAiConfig={(config) => { localStorage.setItem('ai_provider', config.provider); localStorage.setItem('ai_base_url', config.baseUrl); localStorage.setItem('ai_model', config.model); localStorage.setItem('ai_api_key', config.apiKey); localStorage.setItem('ai_custom_dns', config.customDns); showToast('Private Server config saved locally'); }} />
          )}
          
          {viewMode === 'admin' && (
            <AdminView 
              showToast={showToast}
            />
          )}
          
          {viewMode === 'artist' && selectedArtistId && (
            <ArtistView
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
               artistId={selectedArtistId}
               onPlay={(t) => handlePlayTrack(t)}
               onAddToQueue={handleAddToQueue}
               currentTrackId={currentTrack?.videoId}
               onBack={() => setViewMode('explore')}
               onAlbumClick={(id) => { setSelectedAlbumId(id); setViewMode('album'); }}
            />
          )}

          {viewMode === 'album' && selectedAlbumId && (
            <AlbumView
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
               albumId={selectedAlbumId}
               onPlay={(t) => handlePlayTrack(t)}
               onAddToQueue={handleAddToQueue}
               currentTrackId={currentTrack?.videoId}
               onBack={() => setViewMode('explore')}
               onArtistClick={handleArtistClick}
            />
          )}
          
        </main>
        
        {currentTrack && (
          <Player 
            currentTrack={currentTrack}
            isPlaying={isPlaying}
            onPlayPause={() => setIsPlaying(!isPlaying)}
            onSetIsPlaying={setIsPlaying}
            onNext={handleNext}
            onPrevious={handlePrevious}
            onToggleQueue={() => setIsQueueVisible(!isQueueVisible)}
            isQueueVisible={isQueueVisible}
            queue={queue}
            volume={volume}
            onVolumeChange={(vol) => setVolume(vol)}
            onPositionChange={(time) => {}}
            onArtistClick={handleArtistClick}
          />
        )}
      </div>
      
      {isQueueVisible && (
        <div className="w-80 border-l border-[var(--border-str)] bg-[var(--surface-raised)] flex flex-col">
          <div className="p-4 border-b border-[var(--border-str)] font-bold text-lg">Queue</div>
          <div className="flex-1 overflow-y-auto p-4">
             <QueueList
               onStartRadio={handleStartRadio}
               onMoreLikeThis={handleMoreLikeThis} 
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
        </div>
      )}
      
      
      {isSyncModalOpen && (
        <DeviceSyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
          userProfile={userProfile}
          onSyncComplete={handleSyncComplete}
          showToast={showToast}
          getLocalStateData={getLocalStateData}
        />
      )}

      {isAuthModalOpen && (
        <AuthModal 
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)} 
          userProfile={userProfile}
          onSaveProfile={handleSaveProfile} 
          showToast={showToast} 
        />
      )}
    </div>
  );
}
