import React, { useState, useEffect, useRef, useMemo } from 'react';
import { LoadingState } from './LoadingState';
import { Play, ArrowLeft, Loader2, Music, Check, Plus, Share, Globe, Search, Disc } from 'lucide-react';
import { TrackList } from './TrackList';
import { YTSearchResult } from '../types';

export function ArtistView({ id, name, onBack, onPlay, onAddToQueue, onStartRadio, onMoreLikeThis, onDownload, downloadedIds, playlists, onAddToPlaylist, onCreatePlaylistWithTrack, onAlbumClick, onArtistClick, currentTrackId, currentTrack, isPlaying }: any) {
  const [artist, setArtist] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [biography, setBiography] = useState<string | null>(null);
  const [isFollowed, setIsFollowed] = useState(false);

  const [activeTab, setActiveTab] = useState<'top' | 'songs' | 'albums'>('top');
  
  const [allSongs, setAllSongs] = useState<any[]>([]);
  const [loadingSongs, setLoadingSongs] = useState(false);
  const [songSearchQuery, setSongSearchQuery] = useState('');
  const [songsLimit, setSongsLimit] = useState(20);
  const observerTargetSongs = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setSongsLimit((prev) => prev + 20);
      }
    }, { threshold: 0.1 });
    if (observerTargetSongs.current) observer.observe(observerTargetSongs.current);
    return () => observer.disconnect();
  }, []);
  
  const [albums, setAlbums] = useState<any[]>([]);
  const [albumsLimit, setAlbumsLimit] = useState(20);
  const observerTargetAlbums = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        setAlbumsLimit((prev) => prev + 20);
      }
    }, { threshold: 0.1 });
    if (observerTargetAlbums.current) observer.observe(observerTargetAlbums.current);
    return () => observer.disconnect();
  }, []);
  const [loadingAlbums, setLoadingAlbums] = useState(false);

  const [shared, setShared] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setArtist(null);
    setBiography(null);
    setAllSongs([]);
    setAlbums([]);
    setActiveTab('top');

    const queryParam = name ? `?name=${encodeURIComponent(name)}` : '';
    fetch(`/api/artist/${encodeURIComponent(id)}${queryParam}`)
      .then(res => {
        if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
          return res.json();
        }
        return null;
      })
      .then(data => {
        if (!active) return;
        if (!data) {
          setLoading(false);
          return;
        }
        setArtist(data);
        const followed = JSON.parse(localStorage.getItem('followedArtists') || '[]');
        setIsFollowed(
          followed.some((a: any) =>
            a.id === id ||
            a.id === data.artistId ||
            (data.name && a.name?.toLowerCase() === data.name.toLowerCase())
          )
        );

        if (!data.topSongs || data.topSongs.length === 0) {
          fetch(`/api/artist/${encodeURIComponent(data.artistId || id)}/songs?name=${encodeURIComponent(data.name || name || '')}`)
            .then(res => (res.ok && res.headers.get('content-type')?.includes('application/json')) ? res.json() : [])
            .then(songs => {
              if (active && Array.isArray(songs) && songs.length > 0) {
                setArtist((prev: any) => prev ? ({ ...prev, topSongs: songs.slice(0, 25) }) : prev);
              }
            })
            .catch(() => {});
        }
        if (data.name) {
          fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(data.name)}`)
            .then(res => {
              if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
                return res.json();
              }
              return null;
            })
            .then(wiki => {
              if (!active || !wiki) return;
              if (wiki.extract) {
                setBiography(wiki.extract);
              }
              const wikiImg = wiki.originalimage?.source || wiki.thumbnail?.source;
              if (wikiImg) {
                setArtist((prev: any) => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    thumbnails: [{ url: wikiImg, width: 400, height: 400 }, ...(prev.thumbnails || [])]
                  };
                });
              }
            })
            .catch(() => {});
        }
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, name]);

  useEffect(() => {
    if (activeTab === 'songs' && allSongs.length === 0 && !loadingSongs) {
      setLoadingSongs(true);
      const resolvedName = artist?.name || name || '';
      fetch(`/api/artist/${encodeURIComponent(artist?.artistId || id)}/songs?name=${encodeURIComponent(resolvedName)}`)
        .then(res => {
          if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
            return res.json();
          }
          return [];
        })
        .then(data => {
          setAllSongs(Array.isArray(data) ? data : []);
          setLoadingSongs(false);
        })
        .catch(() => setLoadingSongs(false));
    }
  }, [activeTab, id, name, artist?.artistId, artist?.name, allSongs.length, loadingSongs]);

  useEffect(() => {
    if (activeTab === 'albums' && albums.length === 0 && !loadingAlbums) {
      setLoadingAlbums(true);
      const resolvedName = artist?.name || name || '';
      fetch(`/api/artist/${encodeURIComponent(artist?.artistId || id)}/albums?name=${encodeURIComponent(resolvedName)}`)
        .then(res => {
          if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
            return res.json();
          }
          return [];
        })
        .then(data => {
          setAlbums(Array.isArray(data) ? data : []);
          setLoadingAlbums(false);
        })
        .catch(() => setLoadingAlbums(false));
    }
  }, [activeTab, id, name, artist?.artistId, artist?.name, albums.length, loadingAlbums]);

  const toggleFollow = () => {
    const followedList = JSON.parse(localStorage.getItem('followedArtists') || '[]');
    const canonicalId = artist?.artistId || artist?.name || id;
    let newFollowed;
    if (isFollowed) {
      newFollowed = followedList.filter(
        (a: any) => a.id !== id && a.id !== canonicalId && a.name?.toLowerCase() !== artist?.name?.toLowerCase()
      );
    } else {
      newFollowed = [...followedList, { id: canonicalId, name: artist.name, thumbnails: artist.thumbnails }];
    }
    localStorage.setItem('followedArtists', JSON.stringify(newFollowed));
    setIsFollowed(!isFollowed);
    window.dispatchEvent(new Event('followedArtistsUpdated'));
  };

  const handleShare = () => {
    window.dispatchEvent(new CustomEvent('openShare', { detail: { type: 'artist', id, name: artist?.name } }));
    setShared(true);
    setTimeout(() => setShared(false), 2000);
  };

  const filteredSongs = useMemo(() => { return allSongs.filter(s => (s.title || s.name)?.toLowerCase().includes(songSearchQuery.toLowerCase())); }, [allSongs, songSearchQuery]);

  const artistRank = useMemo(() => {
    if (!artist || !artist.name) return 1;
    const nameLower = artist.name.toLowerCase().trim();

    // Top global artists list
    const topGlobalArtists: Record<string, number> = {
      'the weeknd': 1,
      'taylor swift': 2,
      'drake': 3,
      'bad bunny': 4,
      'rihanna': 5,
      'justin bieber': 6,
      'ed sheeran': 7,
      'ariana grande': 8,
      'bts': 9,
      'eminem': 10,
      'kanye west': 11,
      'billie eilish': 12,
      'post malone': 13,
      'bruno mars': 14,
      'coldplay': 15,
      'dua lipa': 16,
      'travis scott': 17,
      'kendrick lamar': 18,
      'beyoncé': 19,
      'beyonce': 19,
      'imagine dragons': 20,
      'maroon 5': 21,
      'david guetta': 22,
      'shakira': 23,
      'calvin harris': 24,
      'lady gaga': 25,
      'katy perry': 26,
      'sza': 27,
      'olivia rodrigo': 28,
      'miley cyrus': 29,
      'harry styles': 30,
    };

    if (topGlobalArtists[nameLower]) {
      return topGlobalArtists[nameLower];
    }

    // Parse subscriber numbers if present (e.g. "12.5M subscribers", "500K subscribers")
    if (artist.subscribers && typeof artist.subscribers === 'string') {
      const subStr = artist.subscribers.toLowerCase();
      let num = 0;
      if (subStr.includes('m')) {
        const match = subStr.match(/([\d.]+)\s*m/);
        if (match) num = parseFloat(match[1]) * 1000000;
      } else if (subStr.includes('k')) {
        const match = subStr.match(/([\d.]+)\s*k/);
        if (match) num = parseFloat(match[1]) * 1000;
      }
      if (num > 0) {
        return Math.max(31, Math.min(999, Math.floor(1000000000 / (num + 1000000))));
      }
    }

    let hash = 0;
    for (let i = 0; i < artist.name.length; i++) {
      hash = artist.name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return (Math.abs(hash) % 450) + 31;
  }, [artist]);

  if (loading) {
    return <LoadingState className="flex-1" />;
  }

  if (!artist) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="text-[var(--text-muted)] mb-4">Artist not found or failed to load.</div>
        <button onClick={onBack} className="text-[var(--accent)] text-sm font-bold flex items-center gap-2 hover:opacity-80 transition cursor-pointer">
          <ArrowLeft className="w-4 h-4" /> Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto pb-32">
      <button onClick={onBack} className="m-4 mt-6 ml-6 text-[var(--accent)] text-sm font-bold flex items-center gap-2 hover:opacity-80 transition cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Back to Search
      </button>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-4">
        <div className="flex flex-col sm:flex-row gap-6 sm:gap-10 items-center sm:items-end mb-10 pb-8 border-b border-[var(--border-subtle)]">
          <img src={artist.thumbnails?.[1]?.url || artist.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} className="w-48 h-48 sm:w-64 sm:h-64 rounded-full shadow-xl-tone object-cover" />
          <div className="text-center sm:text-left flex-1 min-w-0">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mb-2">
              <span className="uppercase text-[10px] font-bold tracking-widest text-[var(--text-secondary)]">Artist</span>
              <span className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] bg-[var(--surface-elevated)] px-3 py-1 rounded-full border border-[var(--border-subtle)]">
                <Music className="w-3.5 h-3.5 text-[var(--accent)]" /> Artist Rank #{artistRank}
              </span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-black text-[var(--text-primary)] mt-1 mb-2 tracking-tight">{artist.name}</h1>
            <p className="text-[var(--text-secondary)] text-sm sm:text-base font-bold flex items-center gap-2 justify-center sm:justify-start">
              {artist.subscribers}
            </p>
            {biography && (
              <div className="mt-4 text-left max-w-3xl">
                <p className="text-[var(--text-secondary)] text-sm leading-relaxed line-clamp-3 hover:line-clamp-none transition-all cursor-pointer" title="Click to expand">
                  {biography}
                </p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3 items-center justify-center sm:justify-start">
              <button onClick={() => {
                const songs = (artist.topSongs && artist.topSongs.length > 0) ? artist.topSongs : allSongs;
                if (songs && songs.length > 0) {
                  onPlay(songs[0], 0, songs);
                }
              }} className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--text-on-accent)] flex items-center gap-2 font-black text-sm px-8 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-lg-tone cursor-pointer">
                <Play className="w-4 h-4 fill-current" /> Play Top Songs
              </button>
              <button onClick={toggleFollow} className={`flex items-center gap-2 font-bold text-sm px-6 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-sm-tone border cursor-pointer ${isFollowed ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)]' : 'bg-transparent text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-str)]'}`}>
                {isFollowed ? <><Check className="w-4 h-4" /> Following</> : <><Plus className="w-4 h-4" /> Follow</>}
              </button>
              <button onClick={handleShare} className="flex items-center gap-2 font-bold text-sm px-5 py-3 rounded-full hover:scale-105 active:scale-95 transition shadow-sm-tone border bg-transparent text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-str)] cursor-pointer">
                {shared ? <Check className="w-4 h-4 text-green-500" /> : <Share className="w-4 h-4" />} 
                <span className="hidden sm:inline">{shared ? 'Copied' : 'Share'}</span>
              </button>
            </div>
          </div>
        </div>
        
        <div className="flex gap-2 border-b border-[var(--border-subtle)] mb-6 overflow-x-auto no-scrollbar pb-1">
          {(['top', 'songs', 'albums'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-6 py-2.5 rounded-full font-bold text-sm transition capitalize whitespace-nowrap cursor-pointer ${
                activeTab === tab
                  ? 'bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-str)] shadow-sm-tone'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-raised)] border border-transparent'
              }`}
            >
              {tab === 'top' ? 'Top Songs' : tab === 'songs' ? 'All Songs' : 'Albums'}
            </button>
          ))}
        </div>

        {activeTab === 'top' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            {artist.topSongs && (
              <TrackList onArtistClick={onArtistClick} 
                tracks={artist.topSongs || []}
                currentTrackId={currentTrackId}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onPlay={(track, idx) => onPlay(track, idx, artist.topSongs)}
                onAddToQueue={onAddToQueue}
                onStartRadio={onStartRadio}
                onMoreLikeThis={onMoreLikeThis}
                                                playlists={playlists}
                onAddToPlaylist={onAddToPlaylist}
                onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
              />
            )}
          </div>
        )}

        {activeTab === 'songs' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-6">
              <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] px-2.5">All Songs ({allSongs.length})</h2>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  placeholder="Search artist's songs..."
                  value={songSearchQuery}
                  onChange={e => setSongSearchQuery(e.target.value)}
                  className="w-full bg-[var(--surface-raised)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-sm rounded-full pl-9 pr-4 py-2 focus:outline-none focus:border-[var(--accent)] transition shadow-sm-tone"
                />
              </div>
            </div>
            
            {loadingSongs ? (
              <LoadingState className="py-12" />
            ) : filteredSongs.length > 0 ? (
              <TrackList onArtistClick={onArtistClick} 
                tracks={filteredSongs}
                currentTrackId={currentTrackId}
                currentTrack={currentTrack}
                isPlaying={isPlaying}
                onPlay={(track, idx) => onPlay(track, idx, filteredSongs)}
                onAddToQueue={onAddToQueue}
                onStartRadio={onStartRadio}
                onMoreLikeThis={onMoreLikeThis}
                                                playlists={playlists}
                onAddToPlaylist={onAddToPlaylist}
                onCreatePlaylistWithTrack={onCreatePlaylistWithTrack}
              />
            ) : (
              <div className="text-center py-12 text-[var(--text-muted)] font-bold">
                No songs found matching "{songSearchQuery}"
              </div>
            )}
            
          </div>
        )}

        {activeTab === 'albums' && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <h2 className="text-xl font-bold tracking-tight text-[var(--text-primary)] px-2.5 mb-6">Albums & EPs</h2>
            {(function() { const displayAlbums = albums.slice(0, albumsLimit); const hasMoreAlbums = albums.length > albumsLimit; return (<>
            {loadingAlbums ? (
              <LoadingState className="py-12" />
            ) : albums.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {displayAlbums.map((album: any, idx: number) => (
                  <div key={`${album.playlistId || album.albumId}-${idx}`} onClick={() => onAlbumClick && onAlbumClick(album.albumId || album.playlistId, album.title || album.name, artist?.name)} className="group flex flex-col bg-[var(--surface-raised)] rounded-2xl p-3 border border-[var(--border-subtle)] hover:bg-[var(--surface-elevated)] hover:border-[var(--border-str)] transition duration-300 cursor-pointer shadow-sm hover:shadow-md-tone active:scale-[0.98]">
                    <div className="relative aspect-square rounded-xl overflow-hidden mb-3 bg-[var(--surface-elevated)] shadow-sm-tone">
                      <img 
                        src={album.thumbnails?.[0]?.url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41'} 
                        alt={album.title || album.name}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-[var(--accent)] flex items-center justify-center shadow-lg-tone text-[var(--text-on-accent)] scale-75 group-hover:scale-100 transition-transform duration-300">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </div>
                      </div>
                    </div>
                    <h3 className="font-bold text-[var(--text-primary)] text-sm truncate px-1">{album.title || album.name}</h3>
                    <p className="text-[var(--text-muted)] text-xs font-medium px-1 mt-0.5 truncate flex items-center gap-1.5">
                      <Disc className="w-3 h-3" /> {album.year || 'Album'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-[var(--text-muted)] font-bold">
                No albums found for this artist.
              </div>
            )}
            {hasMoreAlbums && <div ref={observerTargetAlbums} className="col-span-full h-10"></div>}
          </>);})()}
          </div>
        )}
      </div>
    </div>
  );
}
