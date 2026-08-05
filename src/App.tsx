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
  const [downloadedIds, setDownloadedIds] = useState<string[]>([]);
  const [playlists, setPlaylists] = useState<YTPlaylist[]>([]);
  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [volume, setVolume] = useState(1);
  const [sleepSecondsLeft, setSleepSecondsLeft] = useState<number | null>(null);
  const [sleepTimerOption, setSleepTimerOption] = useState<number>(0);
  const [aiEnabled, setAiEnabled] = useState(false);
  
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchActiveTab, setSearchActiveTab] = useState('all');
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [selectedAlbumId, setSelectedAlbumId] = useState<string | null>(null);

  // Initialize from localStorage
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
    localStorage.setItem('music_queue', JSON.stringify(queue));
  }, [queue]);
  
  useEffect(() => {
    localStorage.setItem('music_history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('music_playlists', JSON.stringify(playlists));
  }, [playlists]);

  const handleEnterApp = () => {
    setEnteredApp(true);
    localStorage.setItem('enteredApp', 'true');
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
    setCurrentTrack(track);
    setIsPlaying(true);
    
    // Add to history
    setHistory(prev => {
      const newItem: ActivityLogItem = { song: track, playedDuration: 0, totalDuration: track.duration, skipped: false, timestamp: Date.now() };
      return [newItem, ...prev].slice(0, 50);
    });
  };

  const handleAddToQueue = (track: YTSong) => {
    setQueue(prev => [...prev, track]);
    showToast("Added to queue");
  };
  
  const handleNext = () => {
    if (queue.length > 0) {
      const next = queue[0];
      setQueue(prev => prev.slice(1));
      handlePlayTrack(next);
    }
  };

  const handlePrevious = () => {
    // Basic impl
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
      <Sidebar 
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
        
        <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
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
              currentTrackId={currentTrack?.videoId}
              onPlay={handlePlayTrack}
              onAddToQueue={handleAddToQueue}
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
              onCreatePlaylistWithTrack={(t) => {}}
              hasSearched={searchQuery.length > 0}
            />
          )}
          
          {viewMode === 'playlists' && (
            <PlaylistsView 
              playlists={playlists}
              onPlayPlaylist={(p) => {
                if (p.songs.length > 0) {
                  setQueue(p.songs.slice(1));
                  handlePlayTrack(p.songs[0]);
                }
              }}
              onCreatePlaylist={(n, d) => {
                const newPl: YTPlaylist = {
                  id: 'local_' + Date.now(),
                  name: n,
                  description: d,
                  songs: [],
                  createdAt: Date.now(),
                  isLocal: true
                };
                setPlaylists([...playlists, newPl]);
              }}
              onDeletePlaylist={(id) => {
                setPlaylists(playlists.filter(p => p.id !== id));
              }}
              onRemoveTrackFromPlaylist={(track, playlistId) => {}}
              onPlayTrack={(track) => handlePlayTrack(track)}
              onAddToQueue={handleAddToQueue}
              onAddToPlaylist={(track, playlistId) => {}}
              viewPlaylistsMode="list"
              setViewPlaylistsMode={() => {}}
            />
          )}
          
          {viewMode === 'settings' && (
            <SettingsView 
              aiEnabled={aiEnabled}
              setAiEnabled={setAiEnabled}
              sleepSecondsLeft={sleepSecondsLeft}
              sleepTimerOption={sleepTimerOption}
              handleSetSleepTimer={setSleepTimerOption}
              onClearHistory={() => setHistory([])}
              onClearPlaylists={() => setPlaylists([])}
              showToast={showToast}
              activityLog={history}
            />
          )}
          
          {viewMode === 'private' && (
            <PrivateServerView 
              userProfile={userProfile}
              showToast={showToast}
            />
          )}
          
          {viewMode === 'admin' && (
            <AdminView 
              showToast={showToast}
            />
          )}
          
          {viewMode === 'artist' && selectedArtistId && (
            <ArtistView 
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
