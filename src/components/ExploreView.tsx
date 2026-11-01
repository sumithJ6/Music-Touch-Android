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
  onAddToQueue: (track: any) => void;
  onToggleLike: (track: any) => void;
  likedSongs: any[];
  currentTrack: any;
  isPlaying: boolean;
  onSelectAlbum: (albumId: string) => void;
  onSelectArtist: (artistId: string) => void;
  userHistory: any[];
}

const SESSION_STORAGE_KEY = 'musictouch_user_session_v3';
const FIVE_MINUTES_MS = 5 * 60 * 1000;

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
  const [nextRefreshInSec, setNextRefreshInSec] = useState<number>(300);
  const previewingTrackId = useHoverPreviewId();

  const likedSongsRef = useRef(likedSongs);
  const userHistoryRef = useRef(userHistory);
  useEffect(() => { likedSongsRef.current = likedSongs; }, [likedSongs]);
  useEffect(() => { userHistoryRef.current = userHistory; }, [userHistory]);

  const fetchCustomizedExplore = useCallback(async (forceAiRefresh = false) => {
    const currentSession = loadOrCreateSession();
    const now = Date.now();
    const timeSinceLastRefresh = now - (currentSession.lastAiRefreshAt || 0);
    const hasCachedData =
      currentSession.aiRecommendations.length > 0 &&
      currentSession.aiPlaylists.length > 0 &&
      currentSession.exploreData.trendingSongs.length > 0;

    if (!forceAiRefresh && hasCachedData && timeSinceLastRefresh < FIVE_MINUTES_MS) {
      setExploreData(currentSession.exploreData);
      setAiRecommendations(currentSession.aiRecommendations);
      setAiPlaylists(currentSession.aiPlaylists);
      setAiInsight(currentSession.aiInsight);
      setLoading(false);
      return;
    }

    setAiLoading(true);
    try {
      const recentTracks = [...userHistoryRef.current, ...likedSongsRef.current].slice(0, 12);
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
          moodTag: insightData.moodTag || 'Tailored Vibes'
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

  // Same-session continuity across reloads + automatic 5-minute refresh cycle
  useEffect(() => {
    const session = loadOrCreateSession();
    const now = Date.now();
    const elapsed = now - (session.lastAiRefreshAt || 0);
    const hasInitialContent =
      session.aiRecommendations.length > 0 && session.exploreData.trendingSongs.length > 0;

    let initialTimeout: NodeJS.Timeout | null = null;
    let recurringInterval: NodeJS.Timeout | null = null;

    if (!hasInitialContent || elapsed >= FIVE_MINUTES_MS) {
      fetchCustomizedExplore(true);
      recurringInterval = setInterval(() => {
        fetchCustomizedExplore(true);
      }, FIVE_MINUTES_MS);
    } else {
      const remainingMs = Math.max(1000, FIVE_MINUTES_MS - elapsed);
      initialTimeout = setTimeout(() => {
        fetchCustomizedExplore(true);
        recurringInterval = setInterval(() => {
          fetchCustomizedExplore(true);
        }, FIVE_MINUTES_MS);
      }, remainingMs);
    }

    const countdownTimer = setInterval(() => {
      const current = loadOrCreateSession();
      if (!current.lastAiRefreshAt) {
        setNextRefreshInSec(300);
        return;
      }
      const rem = Math.max(
        0,
        Math.ceil((FIVE_MINUTES_MS - (Date.now() - current.lastAiRefreshAt)) / 1000)
      );
      setNextRefreshInSec(rem);
    }, 1000);

    return () => {
      if (initialTimeout) clearTimeout(initialTimeout);
      if (recurringInterval) clearInterval(recurringInterval);
      clearInterval(countdownTimer);
    };
  }, [fetchCustomizedExplore]);

  const handlePlayAiPlaylist = async (playlist: any) => {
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

  const isLiked = (id: string) => likedSongs.some(t => t.id === id);

  // Extract user's favorite artists from history + likes for customized spotlight
  const favoriteArtists = React.useMemo(() => {
    const map = new Map<string, { name: string; artworkUrl: string; count: number; sampleTrack: any }>();
    [...likedSongs, ...userHistory].forEach((rawTrack) => {
      const track = normalizeTrack(rawTrack);
      const artistName = getArtistName(track);
      if (!artistName || artistName === 'Unknown Artist') return;
      const key = artistName.toLowerCase().trim();
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, {
          name: artistName,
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

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        <div className="h-36 bg-[var(--surface-raised)] border border-[var(--border-subtle)] rounded-2xl"></div>
        <div>
          <div className="h-5 bg-[var(--surface-raised)] rounded w-48 mb-4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-4 rounded-xl h-32"></div>
            ))}
          </div>
        </div>
        <div>
          <div className="h-5 bg-[var(--surface-raised)] rounded w-40 mb-4"></div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-3 rounded-xl aspect-square"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-12">
      {/* Android App Download Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--surface-raised)] border border-[var(--accent)]/30 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[11px] font-mono uppercase tracking-wider font-semibold">
                <Smartphone className="w-3.5 h-3.5" />
                Android App Ready
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 text-[11px] font-mono">
                Play Store Version In Progress
              </span>
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20 text-[11px] font-mono">
                iOS App In Development
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
              Put MusicTouch in Your Pocket
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              Grab the Android app right now so your music doesn't stop just because you closed a browser tab. Our official Google Play Store release is currently in progress, and the iOS version is actively in development for the Apple crowd.
            </p>
          </div>
          <div className="shrink-0">
            <a
              href="https://docs.google.com/uc?export=download&id=1H0XnBG7upkyXYVvAo0lSi2gimftIK_RI"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[var(--accent)] hover:opacity-95 text-white font-semibold text-sm transition-all shadow-md"
            >
              <Download className="w-4 h-4" />
              <span>Download Android App</span>
            </a>
          </div>
        </div>
      </div>

      {/* Personalized Vibe Check & 5-Minute Live Refresh Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-[var(--surface-raised)] border border-[var(--border-subtle)] p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[var(--accent)]/15 text-[var(--accent)] text-[11px] font-mono uppercase tracking-wider font-semibold">
                <Sparkles className="w-3 h-3" />
                {aiInsight?.moodTag || 'Made For Your Ears'}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-[10px] font-mono">
                <Clock className="w-3 h-3 text-[var(--accent)]" />
                Fresh picks in {formatCountdown(nextRefreshInSec)}
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
              {aiInsight?.headline || 'Your music taste is a chaotic masterpiece, and we respect it.'}
            </h3>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
              {aiInsight?.subtext || 'Everything on this page reshuffles around what you actually play every 5 minutes—even if you hit refresh like an impatient elevator passenger.'}
            </p>
          </div>
          <button
            onClick={() => fetchCustomizedExplore(true)}
            disabled={aiLoading}
            className="self-start sm:self-center flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface-elevated)] hover:bg-[var(--accent)] hover:text-white border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)] transition-colors shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${aiLoading ? 'animate-spin' : ''}`} />
            <span>{aiLoading ? 'Judging Your Taste...' : 'Refresh Picks Now'}</span>
          </button>
        </div>
      </div>

      {/* Curated Mixes (Replaces Entire Queue on Tap) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <Sparkles className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">Mixes Built For Your Current Mood</h2>
              <p className="text-xs text-[var(--text-secondary)]">Tap any mix to clear your old queue and load the full vibe</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {aiPlaylists.map((playlist, idx) => (
            <div
              key={idx}
              onClick={() => handlePlayAiPlaylist(playlist)}
              className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 p-5 rounded-2xl transition-all cursor-pointer group relative overflow-hidden flex flex-col justify-between min-h-[136px] shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
                    Custom Mix #{idx + 1}
                  </span>
                  {generatingPlaylist === playlist.title ? (
                    <Loader2 className="w-4 h-4 text-[var(--accent)] animate-spin" />
                  ) : (
                    <Play className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-colors" />
                  )}
                </div>
                <h3 className="text-base font-bold text-[var(--text-primary)] mb-1 group-hover:text-[var(--accent)] transition-colors">
                  {playlist.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{playlist.description}</p>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between">
                <span className="text-[11px] font-mono text-[var(--text-secondary)] truncate max-w-[80%]">
                  {playlist.query}
                </span>
                <span className="text-[10px] font-mono text-[var(--accent)] opacity-0 group-hover:opacity-100 transition-opacity font-semibold">
                  PLAY MIX →
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Handpicked Songs For You (Updated Every 5 Minutes) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2.5">
            <Flame className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">Handpicked For Your Ears</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Chosen based on your likes, replays, and the songs you didn't skip after 4 seconds
              </p>
            </div>
          </div>
          {aiRecommendations.length > 1 && (
            <button
              onClick={() => onPlayTrack(aiRecommendations[0], aiRecommendations)}
              className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center gap-1.5 font-semibold"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play All ({aiRecommendations.length})
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {aiRecommendations.slice(0, 12).map((track, idx) => {
            const isCurrent = currentTrack?.id === track.id;
            const isPreviewing = previewingTrackId === track.id;
            return (
              <div
                key={`${track.id}-${idx}`}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3 rounded-2xl transition-all group cursor-pointer flex flex-col shadow-sm"
                onMouseEnter={() => startHoverPreview(track)}
                onMouseLeave={() => stopHoverPreview()}
                onClick={() => onPlayTrack(track, aiRecommendations)}
              >
                <div className="relative w-full aspect-square rounded-xl overflow-hidden mb-3 bg-[var(--surface-elevated)]">
                  {track.artworkUrl ? (
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Music className="w-8 h-8 text-[var(--text-secondary)]" />
                    </div>
                  )}
                  {isPreviewing && (
                    <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-md bg-[var(--accent)] text-white text-[9px] font-mono uppercase tracking-wider font-bold shadow">
                      Previewing
                    </span>
                  )}
                  <div
                    className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                      isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shadow-lg transform scale-95 group-hover:scale-100 transition-transform">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>
                <h4
                  className={`font-semibold text-sm truncate w-full ${
                    isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {track.title}
                </h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate w-full">{track.artist}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Artists Living Rent-Free In Your Head (Customized Artist Spotlight) */}
      {favoriteArtists.length > 0 && (
        <section>
          <div className="flex items-center space-x-2.5 mb-4">
            <Headphones className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Artists Living Rent-Free In Your Head
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                The people responsible for 90% of your recent listening decisions
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {favoriteArtists.map((artist, idx) => (
              <div
                key={`${artist.name}-${idx}`}
                onClick={() => onPlayTrack(artist.sampleTrack)}
                className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent)]/40 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-12 h-12 rounded-full overflow-hidden bg-[var(--surface-elevated)] shrink-0 border border-[var(--border-subtle)]">
                  {artist.artworkUrl ? (
                    <img src={artist.artworkUrl} alt={artist.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <User className="w-5 h-5 text-[var(--text-secondary)]" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)] transition-colors">
                    {artist.name}
                  </p>
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] truncate">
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
          <div className="flex items-center space-x-2.5 mb-4">
            <Clock className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Songs You Didn't Immediately Regret
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Jump right back into your recent rotation</p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {userHistory.slice(0, 6).map((track, idx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={`hist-${track.id}-${idx}`}
                  className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3 rounded-2xl transition-all group cursor-pointer flex flex-col shadow-sm"
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track)}
                >
                  <div className="relative w-full aspect-square rounded-xl overflow-hidden mb-2.5 bg-[var(--surface-elevated)]">
                    <img
                      src={track.artworkUrl}
                      alt={track.title}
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
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate w-full">{track.artist}</p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Fresh Stuff To Overplay Next */}
      {customizedDiscoverySongs.length > 0 && (
        <section>
          <div className="flex items-center space-x-2.5 mb-4">
            <Compass className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Fresh Stuff To Overplay For The Next Week
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Sorted around your taste so you don't have to pretend to like generic radio hits
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {customizedDiscoverySongs.slice(0, 12).map((track, index) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center justify-between p-2.5 rounded-xl bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border transition-colors group cursor-pointer shadow-sm ${
                    isCurrent ? 'border-[var(--accent)]/40 bg-[var(--surface-elevated)]' : 'border-[var(--border-subtle)]'
                  }`}
                  onMouseEnter={() => startHoverPreview(track)}
                  onMouseLeave={() => stopHoverPreview()}
                  onClick={() => onPlayTrack(track, customizedDiscoverySongs)}
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <span className="text-xs font-mono text-[var(--text-secondary)] w-5 text-center">
                      {index + 1}
                    </span>
                    <div className="relative w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-[var(--surface-elevated)]">
                      {track.artworkUrl ? (
                        <img src={track.artworkUrl} alt={track.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Music className="w-5 h-5 text-[var(--text-secondary)]" />
                        </div>
                      )}
                      <div
                        className={`absolute inset-0 bg-black/45 flex items-center justify-center transition-opacity ${
                          isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          isCurrent ? 'text-[var(--accent)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {track.title}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] truncate">{track.artist}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleLike(track);
                      }}
                      className={`p-1.5 rounded-lg hover:bg-[var(--surface-base)] ${
                        isLiked(track.id)
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${isLiked(track.id) ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onAddToQueue(track);
                      }}
                      className="p-1.5 rounded-lg hover:bg-[var(--surface-base)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    >
                      <Plus className="w-4 h-4" />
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
          <div className="flex items-center space-x-2.5 mb-4">
            <Disc className="w-5 h-5 text-[var(--accent)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Fresh Out Of The Studio
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Albums dropped recently before everyone else ruins them on short videos
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {exploreData.newReleases.slice(0, 12).map((album) => (
              <div
                key={album.id}
                onClick={() => onSelectAlbum(album.id)}
                className="bg-[var(--surface-raised)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] p-3 rounded-2xl transition-all cursor-pointer group flex flex-col shadow-sm"
              >
                <div className="w-full aspect-square rounded-xl overflow-hidden mb-2.5 bg-[var(--surface-elevated)] relative">
                  {album.artworkUrl ? (
                    <img
                      src={album.artworkUrl}
                      alt={album.title}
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
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate w-full">{album.artist}</p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
