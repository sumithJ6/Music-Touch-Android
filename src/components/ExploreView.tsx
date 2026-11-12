import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Play,
  Heart,
  Plus,
  Sparkles,
  Disc,
  Music,
  Loader2,
  Compass,
  Clock,
  RefreshCw,
  Smartphone,
  Download,
  Flame,
  Headphones,
  User
} from 'lucide-react';
import { getApiUrl } from '../config';
import { normalizeTrack } from '../services/storage';
import { startHoverPreview, stopHoverPreview, useHoverPreviewId } from '../services/hoverPreview';

function getArtistName(track: any): string {
  if (!track) return '';
  const raw = track.artist ?? track.song?.artist ?? track.artistName;
  if (typeof raw === 'string') return raw;
  if (Array.isArray(raw)) return String(raw[0]?.name || raw[0] || '');
  if (raw && typeof raw === 'object') return String(raw.name || '');
  return '';
}

function getTrackTitle(track: any): string {
  if (!track) return '';
  const raw = track.title ?? track.name ?? track.song?.title ?? track.song?.name ?? track.trackName;
  return typeof raw === 'string' ? raw : '';
}

interface ExploreViewProps {
  onPlayTrack: (track: any, customQueue?: any[]) => void;
  onReplaceQueueWithMix?: (tracks: any[]) => void;
  onOpenMix?: (mix: any) => void;
  onAddToQueue: (track: any) => void;
  onToggleLike: (track: any) => void;
  likedSongs: any[];
  currentTrack: any;
  isPlaying: boolean;
  onSelectAlbum: (albumId: string) => void;
  onSelectArtist: (artistId: string) => void;
  userHistory: any[];
}

const SESSION_STORAGE_KEY = 'musictouch_user_session_v4';
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_DAY_SEC = 24 * 60 * 60;
const INITIAL_PRELOAD_WAVES = 4;

const DEFAULT_FALLBACK_MIXES = [
  {
    title: 'Main Character Energy',
    description: 'Staring dramatically out the window like the movie credits are rolling.',
    query: 'The Weeknd'
  },
  {
    title: 'Zero-Skip Guarantee (Probably)',
    description: 'Tracks so catchy even a 4-second attention span cannot skip them.',
    query: 'Daft Punk'
  },
  {
    title: 'Pretending To Be Productive',
    description: 'Put your headphones on so nobody talks to you while you nod along.',
    query: 'Tame Impala'
  },
  {
    title: 'Late Night Repeat Offenders',
    description: 'Songs you will definitely overplay for the next 72 hours.',
    query: 'Dua Lipa'
  }
];

interface InfiniteWave {
  id: string;
  title: string;
  subtitle: string;
  tracks: any[];
  albums: any[];
}

interface UserExploreSession {
  sessionId: string;
  sessionStartedAt: number;
  lastAiRefreshAt: number;
  refreshCount: number;
  exploreData: {
    trendingSongs: any[];
    newReleases: any[];
  };
  aiRecommendations: any[];
  aiPlaylists: any[];
  aiInsight: {
    headline: string;
    subtext: string;
    moodTag: string;
  } | null;
}

function loadOrCreateSession(): UserExploreSession {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.sessionId) {
        return {
          ...parsed,
          exploreData: {
            trendingSongs: Array.isArray(parsed.exploreData?.trendingSongs)
              ? parsed.exploreData.trendingSongs.map(normalizeTrack).filter(Boolean)
              : [],
            newReleases: Array.isArray(parsed.exploreData?.newReleases)
              ? parsed.exploreData.newReleases
              : [],
          },
          aiRecommendations: Array.isArray(parsed.aiRecommendations)
            ? parsed.aiRecommendations.map(normalizeTrack).filter(Boolean)
            : [],
          aiPlaylists: Array.isArray(parsed.aiPlaylists) ? parsed.aiPlaylists : [],
        };
      }
    }
  } catch {}

  const now = Date.now();
  const initialSession: UserExploreSession = {
    sessionId: `session_${now}_${Math.random().toString(36).slice(2, 8)}`,
    sessionStartedAt: now,
    lastAiRefreshAt: 0,
    refreshCount: 0,
    exploreData: { trendingSongs: [], newReleases: [] },
    aiRecommendations: [],
    aiPlaylists: [],
    aiInsight: null
  };

  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(initialSession));
  } catch {}
  return initialSession;
}

function saveSessionState(updater: (prev: UserExploreSession) => UserExploreSession): UserExploreSession {
  const current = loadOrCreateSession();
  const updated = updater(current);
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
  } catch {}
  return updated;
}

export default function ExploreView({
  onPlayTrack,
  onReplaceQueueWithMix,
  onOpenMix,
  onAddToQueue,
  onToggleLike,
  likedSongs,
  currentTrack,
  isPlaying,
  onSelectAlbum,
  onSelectArtist,
  userHistory
}: ExploreViewProps) {
  const initialSession = useRef<UserExploreSession>(loadOrCreateSession());

  const [exploreData, setExploreData] = useState<{
    trendingSongs: any[];
    newReleases: any[];
  }>(initialSession.current.exploreData);

  const [aiRecommendations, setAiRecommendations] = useState<any[]>(
    initialSession.current.aiRecommendations || []
  );
  const [aiPlaylists, setAiPlaylists] = useState<any[]>(
    initialSession.current.aiPlaylists && initialSession.current.aiPlaylists.length > 0
      ? initialSession.current.aiPlaylists
      : DEFAULT_FALLBACK_MIXES
  );
  const [aiInsight, setAiInsight] = useState<{
    headline: string;
    subtext: string;
    moodTag: string;
  } | null>(initialSession.current.aiInsight);

  const [loading, setLoading] = useState(
    initialSession.current.exploreData.trendingSongs.length === 0 &&
      initialSession.current.aiRecommendations.length === 0
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [generatingPlaylist, setGeneratingPlaylist] = useState<string | null>(null);
  const [nextRefreshInSec, setNextRefreshInSec] = useState<number>(ONE_DAY_SEC);
  const previewingTrackId = useHoverPreviewId();

  // Proactive Listener-Driven Infinite Feed State
  const [infiniteWaves, setInfiniteWaves] = useState<InfiniteWave[]>([]);
  const waveIndexRef = useRef(0);
  const isFetchingWaveRef = useRef(false);
  const seenTrackIdsRef = useRef<Set<string>>(new Set());
  const seenAlbumIdsRef = useRef<Set<string>>(new Set());
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);
  const lastSeedTrackIdRef = useRef<string>('');

  const likedSongsRef = useRef(likedSongs);
  const userHistoryRef = useRef(userHistory);
  const currentTrackRef = useRef(currentTrack);
  useEffect(() => { likedSongsRef.current = likedSongs; }, [likedSongs]);
  useEffect(() => { userHistoryRef.current = userHistory; }, [userHistory]);
  useEffect(() => { currentTrackRef.current = currentTrack; }, [currentTrack]);

  // Track already displayed song and album IDs so infinite scroll never repeats
  useEffect(() => {
    aiRecommendations.forEach(t => t?.id && seenTrackIdsRef.current.add(String(t.id)));
    exploreData.trendingSongs.forEach(t => t?.id && seenTrackIdsRef.current.add(String(t.id)));
    exploreData.newReleases.forEach(a => a?.id && seenAlbumIdsRef.current.add(String(a.id)));
  }, [aiRecommendations, exploreData.trendingSongs, exploreData.newReleases]);

  const fetchCustomizedExplore = useCallback(async (forceAiRefresh = false) => {
    const currentSession = loadOrCreateSession();
    const now = Date.now();
    const timeSinceLastRefresh = now - (currentSession.lastAiRefreshAt || 0);
    const hasCachedData =
      currentSession.aiRecommendations.length > 0 &&
      currentSession.aiPlaylists.length > 0 &&
      currentSession.exploreData.trendingSongs.length > 0;

    if (!forceAiRefresh && hasCachedData && timeSinceLastRefresh < ONE_DAY_MS) {
      setExploreData(currentSession.exploreData);
      setAiRecommendations(currentSession.aiRecommendations);
      setAiPlaylists(currentSession.aiPlaylists);
      setAiInsight(currentSession.aiInsight);
      setLoading(false);
      return;
    }

    setAiLoading(true);
    try {
      const activeNow = currentTrackRef.current ? [currentTrackRef.current] : [];
      const recentTracks = [...activeNow, ...userHistoryRef.current, ...likedSongsRef.current].slice(0, 15);
      const artists = Array.from(new Set(recentTracks.map(t => getArtistName(t)).filter(Boolean))).slice(0, 6);
      const tracks = Array.from(new Set(recentTracks.map(t => getTrackTitle(t)).filter(Boolean))).slice(0, 6);
      const genres = Array.from(new Set(recentTracks.map(t => typeof t?.genre === 'string' ? t.genre : '').filter(Boolean))).slice(0, 5);

      const [exploreRes, aiRes, insightRes] = await Promise.all([
        fetch(getApiUrl('/api/explore')).catch(() => null),
        fetch(getApiUrl('/api/ai/recommendations'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            artists,
            tracks,
            genres,
            likedSongs: likedSongsRef.current.slice(0, 15).map(normalizeTrack).filter(Boolean),
            history: userHistoryRef.current.slice(0, 20).map(normalizeTrack).filter(Boolean)
          })
        }).catch(() => null),
        fetch(getApiUrl('/api/ai/insights'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            likedSongs: likedSongsRef.current.slice(0, 15).map(normalizeTrack).filter(Boolean),
            history: userHistoryRef.current.slice(0, 25).map(normalizeTrack).filter(Boolean)
          })
        }).catch(() => null)
      ]);

      let newExploreData = currentSession.exploreData;
      if (exploreRes && exploreRes.ok) {
        const data = await exploreRes.json();
        const rawTrending = Array.isArray(data.trendingSongs)
          ? data.trendingSongs
          : Array.isArray(data.results)
          ? data.results
          : [];
        const normalizedTrending = rawTrending.map(normalizeTrack).filter(Boolean);
        newExploreData = {
          trendingSongs: normalizedTrending,
          newReleases: Array.isArray(data.newReleases) ? data.newReleases : []
        };
        setExploreData(newExploreData);
      }

      let newRecs = currentSession.aiRecommendations;
      let newPlaylists = currentSession.aiPlaylists;
      if (aiRes && aiRes.ok) {
        const aiData = await aiRes.json();
        const rawRecs = Array.isArray(aiData.recommendations)
          ? aiData.recommendations
          : Array.isArray(aiData.songs)
          ? aiData.songs
          : [];
        newRecs = rawRecs.map(normalizeTrack).filter(Boolean);

        const rawPls = Array.isArray(aiData.aiPlaylists) && aiData.aiPlaylists.length > 0
          ? aiData.aiPlaylists
          : Array.isArray(aiData.playlists) && aiData.playlists.length > 0
          ? aiData.playlists.map((pl: any) => ({
              title: pl.title,
              description: pl.description,
              query: pl.query || pl.searchQueries?.[0] || pl.title,
              tracks: Array.isArray(pl.tracks) ? pl.tracks.map(normalizeTrack).filter(Boolean) : undefined
            }))
          : DEFAULT_FALLBACK_MIXES;
        newPlaylists = rawPls;
        setAiRecommendations(newRecs.length > 0 ? newRecs : newExploreData.trendingSongs.slice(0, 12));
        setAiPlaylists(newPlaylists);
      } else {
        if (newPlaylists.length === 0) {
          newPlaylists = DEFAULT_FALLBACK_MIXES;
          setAiPlaylists(newPlaylists);
        }
        if (newRecs.length === 0 && newExploreData.trendingSongs.length > 0) {
          newRecs = newExploreData.trendingSongs.slice(0, 12);
          setAiRecommendations(newRecs);
        }
      }

      let newInsight = currentSession.aiInsight;
      if (insightRes && insightRes.ok) {
        const insightData = await insightRes.json();
        newInsight = {
          headline: insightData.headline || 'Your ears have questionable yet fascinating standards.',
          subtext: insightData.subtext || insightData.summary || 'We lined up tracks that match whatever mood you are pretending not to be in.',
          moodTag: insightData.moodTag || 'Daily Rotation'
        };
        setAiInsight(newInsight);
      }

      const refreshedAt = Date.now();
      saveSessionState((prev) => ({
        ...prev,
        lastAiRefreshAt: refreshedAt,
        refreshCount: (prev.refreshCount || 0) + 1,
        exploreData: newExploreData,
        aiRecommendations: newRecs,
        aiPlaylists: newPlaylists,
        aiInsight: newInsight
      }));
    } catch (e) {
      // Keep existing state if offline
    } finally {
      setLoading(false);
      setAiLoading(false);
    }
  }, []);

  /**
   * Builds a personalized wave strictly derived from the user's actual listening signals
   * (current playing track, recent history, and liked songs) so every section down the page
   * reflects their personal rotation.
   */
  const fetchNextListeningWave = useCallback(async () => {
    if (isFetchingWaveRef.current) return;
    isFetchingWaveRef.current = true;

    try {
      const currentWaveIdx = waveIndexRef.current;
      waveIndexRef.current += 1;

      const activeTrack = currentTrackRef.current ? normalizeTrack(currentTrackRef.current) : null;
      const recentHistory = userHistoryRef.current
        .filter((h: any) => !h?.skipped)
        .map(normalizeTrack)
        .filter(Boolean);
      const allHistory = userHistoryRef.current.map(normalizeTrack).filter(Boolean);
      const liked = likedSongsRef.current.map(normalizeTrack).filter(Boolean);

      const combinedListeningPool = [
        ...(activeTrack ? [activeTrack] : []),
        ...recentHistory,
        ...liked,
        ...allHistory,
        ...aiRecommendations
      ];

      const listenerArtists = Array.from(
        new Set(
          combinedListeningPool
            .map(t => getArtistName(t))
            .filter(a => a && a !== 'Unknown Artist')
        )
      );

      const listenerTracks = Array.from(
        new Set(combinedListeningPool.map(t => getTrackTitle(t)).filter(Boolean))
      );

      const listenerGenres = Array.from(
        new Set(
          combinedListeningPool
            .map(t => (typeof t?.genre === 'string' && t.genre !== 'Music' ? t.genre : ''))
            .filter(Boolean)
        )
      );

      const primaryArtist =
        listenerArtists[currentWaveIdx % Math.max(1, listenerArtists.length)] || 'The Weeknd';
      const secondaryArtist =
        listenerArtists[(currentWaveIdx + 1) % Math.max(1, listenerArtists.length)] || primaryArtist;
      const anchorTrack =
        listenerTracks[currentWaveIdx % Math.max(1, listenerTracks.length)] || 'Blinding Lights';
      const anchorGenre =
        listenerGenres[currentWaveIdx % Math.max(1, listenerGenres.length)] || 'Pop & Alternative';

      const personalizedHeadings = [
        {
          title: `Because ${primaryArtist} Has A Permanent Lease In Your Headphones`,
          subtitle: `Cut from the same sonic cloth as your recent ${primaryArtist} sessions`,
          query: `${primaryArtist}`
        },
        {
          title: `Spinning Off From "${anchorTrack}"`,
          subtitle: `Picked to match the exact tempo and mood of what you have been playing`,
          query: `${anchorTrack} ${primaryArtist}`
        },
        {
          title:
            secondaryArtist !== primaryArtist
              ? `If ${primaryArtist} & ${secondaryArtist} Shared A Studio`
              : `Deeper Into Your ${primaryArtist} Rabbit Hole`,
          subtitle: `Zero-skip cuts tailored around your favorite artists and saved tracks`,
          query: `${secondaryArtist} ${anchorGenre}`
        },
        {
          title: `More ${anchorGenre} For Your Current Mood`,
          subtitle: `Hand-picked around the tracks you actually finished without hitting skip`,
          query: `${primaryArtist} ${anchorGenre}`
        },
        {
          title: `Late-Night Rotation Inspired By "${anchorTrack}"`,
          subtitle: `Built straight from your listening history so you never run out of good tracks`,
          query: `${secondaryArtist}`
        }
      ];

      const chosenHeading = personalizedHeadings[currentWaveIdx % personalizedHeadings.length];

      const [radioRes, searchRes] = await Promise.all([
        fetch(
          getApiUrl(
            `/api/radio?artist=${encodeURIComponent(primaryArtist)}&track=${encodeURIComponent(anchorTrack)}`
          )
        ).catch(() => null),
        fetch(getApiUrl(`/api/search?q=${encodeURIComponent(chosenHeading.query)}`)).catch(() => null)
      ]);

      const candidateTracks: any[] = [];
      const candidateAlbums: any[] = [];

      if (radioRes && radioRes.ok) {
        const radioData = await radioRes.json();
        const rawRadio = Array.isArray(radioData?.results) ? radioData.results : [];
        candidateTracks.push(...rawRadio.map(normalizeTrack).filter(Boolean));
      }

      if (searchRes && searchRes.ok) {
        const searchData = await searchRes.json();
        const rawSongs = Array.isArray(searchData?.songs)
          ? searchData.songs
          : Array.isArray(searchData?.results)
          ? searchData.results
          : [];
        candidateTracks.push(...rawSongs.map(normalizeTrack).filter(Boolean));
        if (Array.isArray(searchData?.albums)) {
          candidateAlbums.push(...searchData.albums);
        }
      }

      const uniqueWaveTracks: any[] = [];
      for (const t of candidateTracks) {
        if (!t || !t.id) continue;
        const idStr = String(t.id);
        if (!seenTrackIdsRef.current.has(idStr)) {
          seenTrackIdsRef.current.add(idStr);
          uniqueWaveTracks.push(t);
          if (uniqueWaveTracks.length >= 12) break;
        }
      }

      const uniqueWaveAlbums: any[] = [];
      for (const a of candidateAlbums) {
        if (!a || !a.id) continue;
        const idStr = String(a.id);
        if (!seenAlbumIdsRef.current.has(idStr)) {
          seenAlbumIdsRef.current.add(idStr);
          uniqueWaveAlbums.push(a);
          if (uniqueWaveAlbums.length >= 6) break;
        }
      }

      if (uniqueWaveTracks.length > 0 || uniqueWaveAlbums.length > 0) {
        setInfiniteWaves(prev => [
          ...prev,
          {
            id: `wave_${currentWaveIdx}_${Date.now()}`,
            title: chosenHeading.title,
            subtitle: chosenHeading.subtitle,
            tracks: uniqueWaveTracks,
            albums: uniqueWaveAlbums
          }
        ]);
      }
    } catch {
      // Silently ignore so user never sees an error
    } finally {
      isFetchingWaveRef.current = false;
    }
  }, [aiRecommendations]);

  // Proactively stay 4 full waves ahead of the user on startup without waiting for scroll
  useEffect(() => {
    if (!loading && infiniteWaves.length < INITIAL_PRELOAD_WAVES && !isFetchingWaveRef.current) {
      const timer = setTimeout(() => {
        fetchNextListeningWave();
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [loading, infiniteWaves.length, fetchNextListeningWave]);

  // Whenever the user clicks/plays a new song, proactively queue a new listening-related wave ahead of them
  useEffect(() => {
    const currentId = currentTrack?.id ? String(currentTrack.id) : '';
    if (!loading && currentId && currentId !== lastSeedTrackIdRef.current) {
      lastSeedTrackIdRef.current = currentId;
      fetchNextListeningWave();
    }
  }, [currentTrack?.id, loading, fetchNextListeningWave]);

  // Huge 3500px lookahead IntersectionObserver so new waves load 3-4 viewports before the user ever reaches them
  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting) {
          fetchNextListeningWave();
        }
      },
      {
        root: null,
        rootMargin: '3500px 0px',
        threshold: 0.01
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextListeningWave, infiniteWaves.length]);

  // Same-session continuity across reloads + 24-hour (1-day) refresh cycle
  useEffect(() => {
    const session = loadOrCreateSession();
    const now = Date.now();
    const elapsed = now - (session.lastAiRefreshAt || 0);
    const hasInitialContent =
      session.aiRecommendations.length > 0 && session.exploreData.trendingSongs.length > 0;

    let initialTimeout: NodeJS.Timeout | null = null;
    let recurringInterval: NodeJS.Timeout | null = null;

    if (!hasInitialContent || elapsed >= ONE_DAY_MS) {
      fetchCustomizedExplore(true);
      recurringInterval = setInterval(() => {
        fetchCustomizedExplore(true);
      }, ONE_DAY_MS);
    } else {
      const remainingMs = Math.max(1000, ONE_DAY_MS - elapsed);
      initialTimeout = setTimeout(() => {
        fetchCustomizedExplore(true);
        recurringInterval = setInterval(() => {
          fetchCustomizedExplore(true);
        }, ONE_DAY_MS);
      }, Math.min(remainingMs, 2147483647));
    }

    const countdownTimer = setInterval(() => {
      const current = loadOrCreateSession();
      if (!current.lastAiRefreshAt) {
        setNextRefreshInSec(ONE_DAY_SEC);
        return;
      }
      const rem = Math.max(
        0,
        Math.ceil((ONE_DAY_MS - (Date.now() - current.lastAiRefreshAt)) / 1000)
      );
      setNextRefreshInSec(rem);
    }, 1000);

    return () => {
      if (initialTimeout) clearTimeout(initialTimeout);
      if (recurringInterval) clearInterval(recurringInterval);
      clearInterval(countdownTimer);
    };
  }, [fetchCustomizedExplore]);

  const handlePlayAiPlaylist = async (playlist: any, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();

    if (Array.isArray(playlist?.tracks) && playlist.tracks.length > 0) {
      const cleanTracks = playlist.tracks.map(normalizeTrack).filter(Boolean);
      if (cleanTracks.length > 0) {
        if (onReplaceQueueWithMix) {
          onReplaceQueueWithMix(cleanTracks);
        } else {
          onPlayTrack(cleanTracks[0], cleanTracks);
        }
        return;
      }
    }

    setGeneratingPlaylist(playlist.title);
    try {
      const qParam = playlist.query || playlist.searchQueries?.[0] || playlist.title || 'Top Hits';
      const res = await fetch(
        getApiUrl(`/api/ytmusic/ai-playlist?q=${encodeURIComponent(qParam)}`)
      );
      if (res.ok) {
        const data = await res.json();
        const rawTracks = Array.isArray(data.tracks)
          ? data.tracks
          : Array.isArray(data.songs)
          ? data.songs
          : [];
        const cleanTracks = rawTracks.map(normalizeTrack).filter(Boolean);
        if (cleanTracks.length > 0) {
          if (onReplaceQueueWithMix) {
            onReplaceQueueWithMix(cleanTracks);
          } else {
            onPlayTrack(cleanTracks[0], cleanTracks);
          }
        }
      }
    } catch (e) {
    } finally {
      setGeneratingPlaylist(null);
    }
  };

  const handleOpenMixCard = (playlist: any) => {
    if (onOpenMix) {
      onOpenMix(playlist);
    } else {
      handlePlayAiPlaylist(playlist);
    }
  };

  const isLiked = (id: string) => likedSongs.some(t => t.id === id);

  // Extract user's favorite artists from history + likes for customized spotlight
  const favoriteArtists = React.useMemo(() => {
    const map = new Map<
      string,
      { name: string; artistId: string; artworkUrl: string; count: number; sampleTrack: any }
    >();
    [...likedSongs, ...userHistory].forEach((rawTrack) => {
      const track = normalizeTrack(rawTrack);
      const artistName = getArtistName(track);
      if (!artistName || artistName === 'Unknown Artist') return;
      const key = artistName.toLowerCase().trim();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
        if (!existing.artistId && track?.artistId) {
          existing.artistId = track.artistId;
        }
      } else {
        map.set(key, {
          name: artistName,
          artistId: track?.artistId || artistName,
          artworkUrl: track?.artworkUrl || '',
          count: 1,
          sampleTrack: track
        });
      }
    });
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [likedSongs, userHistory]);

  // Customize trending songs order to favor user's preferred artists/genres
  const customizedDiscoverySongs = React.useMemo(() => {
    const base = (exploreData.trendingSongs || []).map(normalizeTrack).filter(Boolean);
    if (base.length === 0) return [];
    const favArtistNames = new Set(favoriteArtists.map(a => a.name.toLowerCase()));
    return [...base].sort((a, b) => {
      const aFav = favArtistNames.has(getArtistName(a).toLowerCase()) ? 1 : 0;
      const bFav = favArtistNames.has(getArtistName(b).toLowerCase()) ? 1 : 0;
      return bFav - aFav;
    });
  }, [exploreData.trendingSongs, favoriteArtists]);

  // Compute interactive listening stats & daily taste breakdown
  const listeningStats = React.useMemo(() => {
    const validHistory = (userHistory || []).map(normalizeTrack).filter(Boolean);
    const totalPlays = validHistory.length;

    let totalSecondsListened = 0;
    let completedCount = 0;
    let skippedCount = 0;

    validHistory.forEach((item: any) => {
      const played = typeof item.playedDuration === 'number' ? item.playedDuration : 165;
      const total = typeof item.totalDuration === 'number' && item.totalDuration > 0 ? item.totalDuration : 180;
      totalSecondsListened += Math.max(15, Math.min(played, 600));
      if (item.skipped === true || (played < 30 && total > 60)) {
        skippedCount += 1;
      } else {
        completedCount += 1;
      }
    });

    const totalMinutes = Math.max(
      totalPlays > 0 ? 3 : 0,
      Math.round(totalSecondsListened / 60)
    );
    const attentionRate =
      totalPlays > 0 ? Math.max(12, Math.min(100, Math.round((completedCount / totalPlays) * 100))) : 100;

    const topArtist = favoriteArtists[0] || null;
    const uniqueArtistsCount = new Set(
      [...validHistory, ...(likedSongs || [])]
        .map(t => getArtistName(t).toLowerCase().trim())
        .filter(Boolean)
    ).size;

    let vibePersona = 'Fresh Ears on Deck';
    if (totalPlays >= 20 && attentionRate >= 80) {
      vibePersona = 'Zero-Skip Purist';
    } else if (totalPlays >= 15 && attentionRate < 55) {
      vibePersona = ' restless Channel Surfer';
    } else if (topArtist && topArtist.count >= 4) {
      vibePersona = `${topArtist.name} Superfan`;
    } else if (likedSongs.length >= 8) {
      vibePersona = 'Late-Night Curator';
    } else if (totalPlays >= 5) {
      vibePersona = 'Certified Head-Nodder';
    }

    return {
      totalPlays,
      totalMinutes,
      attentionRate,
      completedCount,
      skippedCount,
      topArtist,
      uniqueArtistsCount,
      vibePersona,
      likedCount: likedSongs.length
    };
  }, [userHistory, likedSongs, favoriteArtists]);

  const formatCountdown = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins}m`;
    }
    return `${mins}m ${s < 10 ? '0' : ''}${s}s`;
  };

  const formatTrackDuration = (dur?: number) => {
    if (!dur || isNaN(dur) || dur <= 0) return '3:12';
    const totalSec = dur > 1000 ? Math.floor(dur / 1000) : Math.floor(dur);
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-32 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 rounded-xl h-24"></div>
          ))}
        </div>
        <div>
          <div className="h-5 bg-[var(--surface-raised)] rounded w-48 mb-4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 rounded-xl h-32"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      {/* Compact Studio Android App Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--surface-raised)] border border-[var(--accent)]/30 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="inline-flex items-center gap-1.5 text-[var(--accent)] uppercase tracking-wider font-bold">
                <Smartphone className="w-3.5 h-3.5" />
                Android APK Ready
              </span>
              <span className="text-[var(--text-secondary)]">·</span>
              <span className="text-amber-600 dark:text-amber-400">Play Store Release In Progress</span>
              <span className="text-[var(--text-secondary)]">·</span>
              <span className="text-sky-600 dark:text-sky-400">iOS In Development</span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Put MusicTouch in Your Pocket
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Grab the Android app right now so your music keeps rolling even when you close your browser.
            </p>
          </div>
          <div className="shrink-0">
            <a
              href="https://docs.google.com/uc?export=download&id=1eE9M0_SXVbgZ9_BdpBPiJqySA2UlDKXP"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent)] hover:opacity-95 text-white font-semibold text-xs sm:text-sm transition-all shadow-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download Android App</span>
            </a>
          </div>
        </div>
      </div>

      {/* Interactive Listening Stats & Daily Taste Breakdown Studio Strip */}
      <section className="space-y-3">
        <div className="rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 sm:p-5 shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                <span className="text-[var(--accent)] font-bold uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiInsight?.moodTag || listeningStats.vibePersona}
                </span>
                <span className="text-[var(--text-secondary)]">·</span>
                <span className="text-[var(--text-secondary)] tabular-nums flex items-center gap-1">
                  <Clock className="w-3 h-3 text-[var(--accent)]" />
                  Daily rotation resets in {formatCountdown(nextRefreshInSec)}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                {aiInsight?.headline || 'Your music taste is a chaotic masterpiece, and we respect it.'}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] max-w-2xl">
                {aiInsight?.subtext || 'Every track you finish, replay, or skip shapes your live queue and daily studio breakdown.'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {aiRecommendations.length > 0 && (
                <button
                  onClick={() => onPlayTrack(aiRecommendations[0], aiRecommendations)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-95 transition-opacity shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play Daily Rotation</span>
                </button>
              )}
              <button
                onClick={() => fetchCustomizedExplore(true)}
                disabled={aiLoading}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--accent)] hover:text-white border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
                <span>{aiLoading ? 'Refreshing...' : 'Refresh Picks'}</span>
              </button>
            </div>
          </div>

          {/* 4-Column High-Density Studio Taste Breakdown Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-4">
            {/* Card 1: Total Listening Time & Plays */}
            <div
              onClick={() => {
                if (userHistory.length > 0) {
                  onPlayTrack(userHistory[0], userHistory);
                }
              }}
              className="p-3.5 rounded-xl bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                <span>Session Vibe Time</span>
                <Clock className="w-3.5 h-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums tracking-tight">
                {listeningStats.totalMinutes} <span className="text-xs font-normal text-[var(--text-secondary)]">mins</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 truncate">
                <span className="tabular-nums font-medium text-[var(--text-primary)]">{listeningStats.totalPlays}</span> tracks played · Tap to replay
              </p>
            </div>

            {/* Card 2: Skip-Proof Score / Attention Span */}
            <div
              onClick={() => {
                if (aiRecommendations.length > 0) {
                  onPlayTrack(aiRecommendations[0], aiRecommendations);
                }
              }}
              className="p-3.5 rounded-xl bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                <span>Skip-Proof Score</span>
                <Flame className="w-3.5 h-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums tracking-tight">
                {listeningStats.attentionRate}%
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 truncate">
                <span className="tabular-nums font-medium text-[var(--text-primary)]">{listeningStats.completedCount}</span> finished without skipping
              </p>
            </div>

            {/* Card 3: #1 Artist Living Rent-Free */}
            <div
              onClick={() => {
                if (listeningStats.topArtist) {
                  onSelectArtist(listeningStats.topArtist.artistId || listeningStats.topArtist.name);
                }
              }}
              className="p-3.5 rounded-xl bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                <span>Top Repeat Artist</span>
                <Headphones className="w-3.5 h-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-base sm:text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors truncate">
                {listeningStats.topArtist ? listeningStats.topArtist.name : 'Play a Song to Crown #1'}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 truncate">
                {listeningStats.topArtist
                  ? `${listeningStats.topArtist.count} plays · Open profile →`
                  : `${listeningStats.uniqueArtistsCount} artists in your rotation`}
              </p>
            </div>

            {/* Card 4: Saved Favorites Vault */}
            <div
              onClick={() => {
                if (likedSongs.length > 0) {
                  onPlayTrack(likedSongs[0], likedSongs);
                }
              }}
              className="p-3.5 rounded-xl bg-[var(--surface-elevated)]/60 hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                <span>Saved Favorites</span>
                <Heart className="w-3.5 h-3.5 text-[var(--accent)]" />
              </div>
              <div className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tabular-nums tracking-tight">
                {listeningStats.likedCount} <span className="text-xs font-normal text-[var(--text-secondary)]">songs</span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-1 truncate">
                {listeningStats.likedCount > 0 ? 'Tap to shuffle your favorites' : 'Tap the heart on any track'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Mixes (Opens Full Mix in Album Form on Click) */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">Mixes Built For Your Current Mood</h2>
              <p className="text-xs text-[var(--text-secondary)]">Tap any mix to inspect the full tracklist in album view or hit play to load it straight into your queue</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {aiPlaylists.map((playlist, idx) => (
            <div
              key={idx}
              onClick={() => handleOpenMixCard(playlist)}
              className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 p-4 rounded-xl transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between min-h-[132px] shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent)] font-semibold tabular-nums">
                    STUDIO MIX #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={e => handlePlayAiPlaylist(playlist, e)}
                    title="Play Full Mix Right Now"
                    className="w-7 h-7 rounded-lg bg-[var(--surface-elevated)] hover:bg-[var(--accent)] text-[var(--text-secondary)] hover:text-white flex items-center justify-center transition-colors shadow-sm"
                  >
                    {generatingPlaylist === playlist.title ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] mb-1 group-hover:text-[var(--accent)] transition-colors">
                  {playlist.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{playlist.description}</p>
              </div>
              <div className="mt-3 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px] font-mono">
                <span className="text-[var(--text-secondary)] truncate max-w-[68%] tabular-nums">
                  {Array.isArray(playlist.tracks) && playlist.tracks.length > 0
                    ? `${playlist.tracks.length} tracks`
                    : playlist.query}
                </span>
                <span className="text-[10px] text-[var(--accent)] opacity-80 group-hover:opacity-100 transition-opacity font-semibold">
                  OPEN MIX →
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Handpicked Songs For You */}
      <section>
        <div className="flex items-center justify-between mb-3.5">
          <div className="flex items-center space-x-2.5">
            <Flame className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">Handpicked For Your Ears</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Chosen based on your likes, replays, and the songs you didn't skip after 4 seconds
              </p>
            </div>
          </div>
          {aiRecommendations.length > 1 && (
            <button
              onClick={() => onPlayTrack(aiRecommendations[0], aiRecommendations)}
              className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center gap-1.5 font-semibold tabular-nums"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play All ({aiRecommendations.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {aiRecommendations.slice(0, 12).map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;
            const isPreviewing = previewingTrackId === track.id;
            return (
              <div
                key={`${track.id}-${idx}`}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-2.5 rounded-xl transition-all group cursor-pointer flex flex-col shadow-sm"
                onMouseEnter={() => startHoverPreview(track)}
                onMouseLeave={() => stopHoverPreview()}
                onClick={() => onPlayTrack(track)}
              >
                <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-2.5 bg-[var(--surface-elevated)]">
                  {track.artworkUrl ? (
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music className="w-8 h-8 text-[var(--text-secondary)]" />
                    </div>
                  )}
                  {isPreviewing && (
                    <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded bg-[var(--accent)] text-white text-[9px] font-mono uppercase tracking-wider font-bold shadow">
                      Previewing
                    </span>
                  )}
                  <div
                    className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                      isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-lg transform scale-95 group-hover:scale-100 transition-transform">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>
                <h4
                  className={`font-semibold text-xs sm:text-sm truncate w-full ${
                    isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {track.title}
                </h4>
                <p
                  onClick={e => {
                    e.stopPropagation();
                    onSelectArtist(track.artistId || getArtistName(track));
                  }}
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline mt-0.5 truncate w-full"
                >
                  {track.artist}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Artists Living Rent-Free In Your Head (Customized Artist Spotlight — Opens Artist Profile) */}
      {favoriteArtists.length > 0 && (
        <section>
          <div className="flex items-center space-x-2.5 mb-3.5">
            <Headphones className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Artists Living Rent-Free In Your Head
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Tap any artist to open their full biography, age, debut year, albums, and songs
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {favoriteArtists.map((artist, idx) => (
              <div
                key={`${artist.name}-${idx}`}
                onClick={() => onSelectArtist(artist.artistId || artist.name)}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-11 h-11 rounded-full overflow-hidden bg-[var(--surface-elevated)] shrink-0 border border-[var(--border-subtle)]">
                  {artist.artworkUrl ? (
                    <img
                      src={artist.artworkUrl}
                      alt={artist.name}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User className="w-5 h-5 text-[var(--text-secondary)]" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                    {artist.name}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate tabular-nums">
                    {artist.count} {artist.count === 1 ? 'play' : 'plays'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Echoes */}
      {userHistory.length > 0 && (
        <section>
          <div className="flex items-center space-x-2.5 mb-3.5">
            <Clock className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Songs You Didn't Immediately Regret
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Jump right back into your recent rotation</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {userHistory.slice(0, 6).map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={`hist-${track.id}-${idx}`}
                  className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-2.5 rounded-xl transition-all group cursor-pointer flex flex-col shadow-sm"
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track)}
                >
                  <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-2 bg-[var(--surface-elevated)]">
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div
                      className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-lg">
                        <Play className="w-4 h-4 fill-current ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <h4
                    className={`font-semibold text-xs truncate w-full ${
                      isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {track.title}
                  </h4>
                  <p
                    onClick={e => {
                      e.stopPropagation();
                      onSelectArtist(track.artistId || getArtistName(track));
                    }}
                    className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline mt-0.5 truncate w-full"
                  >
                    {track.artist}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* High-Density Studio Table: Fresh Stuff To Overplay Next */}
      {customizedDiscoverySongs.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-3.5">
            <div className="flex items-center space-x-2.5">
              <Compass className="w-4 h-4 text-[var(--accent)]" />
              <div>
                <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                  Fresh Stuff To Overplay For The Next Week
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  High-density studio desk sorted around your taste so you never suffer through generic filler
                </p>
              </div>
            </div>
            <button
              onClick={() => onPlayTrack(customizedDiscoverySongs[0], customizedDiscoverySongs)}
              className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center gap-1.5 font-semibold tabular-nums"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play All
            </button>
          </div>

          <div className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-xl overflow-hidden divide-y divide-[var(--border-subtle)] shadow-sm">
            {customizedDiscoverySongs.slice(0, 12).map((track, index) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between px-3 py-2 h-[44px] hover:bg-[var(--surface-elevated)] transition-colors group cursor-pointer ${
                    isCurrent ? 'bg-[var(--accent)]/10' : ''
                  }`}
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track)}
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <span
                      className={`text-xs font-mono tabular-nums w-6 text-right ${
                        isCurrent ? 'text-[var(--accent)] font-bold' : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="relative w-7 h-7 rounded overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)]">
                      {track.artworkUrl ? (
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                          }}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Music className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                        </div>
                      )}
                      <div
                        className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Play className="w-3 h-3 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1 flex items-center gap-2">
                      <p
                        className={`text-xs sm:text-sm font-medium truncate ${
                          isCurrent ? 'text-[var(--accent)] font-semibold' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <span className="text-[var(--text-secondary)] text-xs hidden sm:inline">·</span>
                      <p
                        onClick={e => {
                          e.stopPropagation();
                          onSelectArtist(track.artistId || getArtistName(track));
                        }}
                        className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline truncate hidden sm:inline max-w-[220px]"
                      >
                        {track.artist}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 ml-3">
                    <span className="text-[11px] font-mono tabular-nums text-[var(--text-secondary)] hidden md:inline">
                      {formatTrackDuration(track.duration)}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(track);
                      }}
                      className={`p-1 rounded hover:bg-[var(--surface-base)] ${
                        isLiked(track.id)
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100'
                      } transition-opacity`}
                      title="Save to Favorites"
                    >
                      <Heart className={`w-3.5 h-3.5 ${isLiked(track.id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToQueue(track);
                      }}
                      className="p-1 rounded hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                      title="Add to Queue"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* New Releases */}
      {exploreData.newReleases.length > 0 && (
        <section>
          <div className="flex items-center space-x-2.5 mb-3.5">
            <Disc className="w-4 h-4 text-[var(--accent)]" />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Fresh Out Of The Studio
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Albums dropped recently before everyone else ruins them on short videos
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
            {exploreData.newReleases.slice(0, 12).map((album) => (
              <div
                key={album.id}
                onClick={() => onSelectAlbum(album.id)}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-2.5 rounded-xl transition-all cursor-pointer group flex flex-col shadow-sm"
              >
                <div className="w-full aspect-square rounded-lg overflow-hidden mb-2 bg-[var(--surface-elevated)] relative">
                  {album.artworkUrl ? (
                    <img
                      src={album.artworkUrl}
                      alt={album.title}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                      }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc className="w-8 h-8 text-[var(--text-secondary)]" />
                    </div>
                  )}
                </div>
                <h4 className="font-semibold text-[var(--text-primary)] text-xs truncate w-full group-hover:text-[var(--accent)] transition-colors">
                  {album.title}
                </h4>
                <p
                  onClick={e => {
                    e.stopPropagation();
                    onSelectArtist(album.artistId || album.artist);
                  }}
                  className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline mt-0.5 truncate w-full"
                >
                  {album.artist}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Proactive Listener-Driven Infinite Scroll Waves */}
      {infiniteWaves.map((wave) => (
        <div key={wave.id} className="space-y-8">
          {wave.tracks.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-3.5">
                <div className="flex items-center space-x-2.5">
                  <Sparkles className="w-4 h-4 text-[var(--accent)]" />
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                      {wave.title}
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">{wave.subtitle}</p>
                  </div>
                </div>
                <button
                  onClick={() => onPlayTrack(wave.tracks[0], wave.tracks)}
                  className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center gap-1.5 font-semibold"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Play Section
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                {wave.tracks.map((track, idx) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <div
                      key={`${wave.id}-${track.id}-${idx}`}
                      className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-2.5 rounded-xl transition-all group cursor-pointer flex flex-col shadow-sm"
                      onMouseEnter={() => startHoverPreview(track)}
                      onMouseLeave={() => stopHoverPreview()}
                      onClick={() => onPlayTrack(track)}
                    >
                      <div className="relative w-full aspect-square rounded-lg overflow-hidden mb-2 bg-[var(--surface-elevated)]">
                        {track.artworkUrl ? (
                          <img
                            src={track.artworkUrl}
                            alt={track.title}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                            }}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Music className="w-8 h-8 text-[var(--text-secondary)]" />
                          </div>
                        )}
                        <div
                          className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                          }`}
                        >
                          <div className="w-9 h-9 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-lg">
                            <Play className="w-4 h-4 fill-current ml-0.5" />
                          </div>
                        </div>
                      </div>
                      <h4
                        className={`font-semibold text-xs sm:text-sm truncate w-full ${
                          isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {track.title}
                      </h4>
                      <p
                        onClick={e => {
                          e.stopPropagation();
                          onSelectArtist(track.artistId || getArtistName(track));
                        }}
                        className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline mt-0.5 truncate w-full"
                      >
                        {track.artist}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {wave.albums.length > 0 && (
            <section>
              <div className="flex items-center space-x-2.5 mb-3.5">
                <Disc className="w-4 h-4 text-[var(--accent)]" />
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
                    Full Albums Matching Your Listening
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Records connected to the artists and tracks in your rotation
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
                {wave.albums.map((album, idx) => (
                  <div
                    key={`${wave.id}-alb-${album.id}-${idx}`}
                    onClick={() => onSelectAlbum(album.id)}
                    className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-2.5 rounded-xl transition-all cursor-pointer group flex flex-col shadow-sm"
                  >
                    <div className="w-full aspect-square rounded-lg overflow-hidden mb-2 bg-[var(--surface-elevated)]">
                      {album.artworkUrl ? (
                        <img
                          src={album.artworkUrl}
                          alt={album.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300&auto=format&fit=crop&q=80';
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Disc className="w-8 h-8 text-[var(--text-secondary)]" />
                        </div>
                      )}
                    </div>
                    <h4 className="font-semibold text-[var(--text-primary)] text-xs truncate w-full group-hover:text-[var(--accent)] transition-colors">
                      {album.title}
                    </h4>
                    <p
                      onClick={e => {
                        e.stopPropagation();
                        onSelectArtist(album.artistId || album.artist);
                      }}
                      className="text-[11px] text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline mt-0.5 truncate w-full"
                    >
                      {album.artist}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ))}

      {/* Invisible Sentinel for Proactive Infinite Scroll */}
      <div ref={loadMoreSentinelRef} className="h-4 w-full pointer-events-none" aria-hidden="true" />
    </div>
  );
}
