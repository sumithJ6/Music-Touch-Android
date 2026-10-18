# Bug Fixes, Full-Stack Acceleration, Compact PIP Video & Handedness Ergonomics

Comprehensive implementation plan resolving the track-switching audio restart bug, eliminating UI gimmicks, establishing a sleek 260px PIP video player, implementing full-stack caching and queue pre-warming for instant song switching, and providing mobile/tablet left/right handedness reachability controls.

### User Review & Critical Decisions

> [!IMPORTANT]
> The following architectural and diagnostic decisions have been confirmed and incorporated into the implementation plan:

- **Confirmed Decision 1 (Track-Switch Bug Resolution)**: 
  - *Root Cause Identified*: When changing tracks, `useEffect([currentTrack])` in `Player.tsx` dispatched `setSeekTo(0)`. Because `/api/find-playable` takes 2–3 seconds to resolve the new video ID, `YouTubeEmbed` executed `seekTo(0)` on the *existing old video player*, causing the old song to restart from the beginning and play for several seconds until the new video loaded.
  - *Fix*: Immediately pause and silence outgoing audio on track change, guard `seekTo` so it only applies after the new video ID is loaded, and pre-warm incoming video IDs via server/client cache to eliminate the delay entirely.
- **Confirmed Decision 2 (Eliminating UI Gimmicks & Friction)**:
  - Remove restrictive `min-h-[200px]` that distorted aspect ratios.
  - Clamp PIP dragging to viewport boundaries so the player cannot be dragged off-screen.
  - Remove duplicate `" audio"` query concatenation (was happening in both `Player.tsx` and `server.ts`).
  - Correct z-index stacking to prevent floating video from intercepting clicks on modals.
- **Confirmed Decision 3 (Popup Geometry & Styling)**: Compact PIP style with a width of 260px, calibrated 16:9 aspect ratio (~146px height), rounded corners (`rounded-xl`), hairline contrast border, and minimal hover chrome.
- **Confirmed Decision 4 (Handedness Ergonomics)**: Adaptive mobile/tablet layout flipping bottom playback controls and the docked PIP window to the user's active thumb side (`left-4` vs `right-4`), controlled via an "Ergonomics & Reachability" preference in `SettingsView`.

---

### 1. Overview & Core Concept

- **What It Does**:
  1. Fixes the song transition bug where changing tracks caused the old song to rewind and replay for 2–3 seconds.
  2. Implements high-performance server in-memory TTL caching and next-track queue pre-warming, cutting video lookup latency from ~2,500ms to <10ms for instant track transitions.
  3. Replaces the clunky 360px floating video with a refined 260px Picture-in-Picture window featuring viewport-clamped dragging and sleek minimal chrome.
  4. Introduces mobile and tablet handedness switching (Left-Handed vs Right-Handed) for one-handed thumb ergonomics.
- **Target Audience / Persona**: Music multitaskers and mobile users who want instantaneous, glitch-free song switching, effortless one-handed control, and a discrete PIP video player.
- **Key Value**: Rock-solid playback reliability, instantaneous track transitions, and ergonomic reachability.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. *Seamless Track Switching*: Clicking any song in Search, Explore, or Playlists immediately silences the previous track, shows a sleek loading state, and transitions instantly (<100ms with cache/pre-warming) to the new video without ever replaying the old song.
  2. *Refined 260px PIP Video*: The video docks neatly at `bottom-28` (`right-4` for right-handed, `left-4` for left-handed) at 260px width. Hovering reveals a minimal top drag grip and quick expand/close toggles. Dragging is bounded so it cannot escape the viewport.
  3. *Handedness Selection in Settings*: Users navigate to Settings > Ergonomics & Reachability to choose between **Right-Handed (Default)** or **Left-Handed**. Bottom player controls and docked video immediately adjust to the active thumb zone with persistent `localStorage` memory.

- **Visual Identity & Theme**:
  - *260px PIP Window*: `w-[260px] aspect-video rounded-xl border border-white/10 shadow-2xl backdrop-blur-md bg-black overflow-hidden`.
  - *Ergonomic Thumb Zones*:
    - **Right-Handed**: Play/pause and track controls biased toward the right thumb; PIP docked on the right.
    - **Left-Handed**: Play/pause and track controls biased toward the left thumb; PIP docked on the left; track metadata aligned to opposite side for optimal reach.

---

### 3. Key Product Decisions & Trade-Offs

- **Decision 1: Immediate Audio Cutoff vs. Crossfade on Track Change**
  - *Chosen Approach*: Instantly pause the outgoing video upon track selection, clear pending seek timestamps, and initialize the incoming track state.
  - *Why*: The YouTube iframe API does not support dual-stream simultaneous audio crossfading without duplicate iframe instances; immediate pause completely prevents the jarring restart bug.
- **Decision 2: Clamped Dragging vs. Unconstrained Dragging**
  - *Chosen Approach*: Clamp drag coordinates `(x, y)` to window bounds `[padding, window.innerWidth - width - padding]`.
  - *Why*: Prevents users from accidentally dragging the video beneath bottom navigation bars or off-screen on touch devices.
- **Decision 3: Server In-Memory TTL Cache vs. External Redis**
  - *Chosen Approach*: Native JavaScript `Map` with timestamp-based TTL eviction on the Express server.
  - *Why*: Zero external network dependencies, microsecond lookups, and persistent memory across user sessions in the development environment.

---

### 4. Technical Architecture & Data Strategy

```
┌────────────────────────────────────────────────────────────────────────┐
│                          Client Application                            │
│                                                                        │
│  ┌───────────────────────┐             ┌────────────────────────────┐  │
│  │ Track Selection Event │             │   Floating PIP Player      │  │
│  │ (Search, Queue, Next) │             │   - 260px aspect-video     │  │
│  └───────────┬───────────┘             │   - Clamped Dragging       │  │
│              │                         │   - Active Thumb Docking   │  │
│              ▼                         └─────────────┬──────────────┘  │
│  ┌────────────────────────────────────────────────┐  │                 │
│  │ Player & YouTubeEmbed Synchronization          │◄─┘                 │
│  │ - Immediate pause on query/track change        │                    │
│  │ - Suppress seekTo(0) on previous video instance│                    │
│  │ - Pre-warm upcoming queue video IDs            │                    │
│  └───────────────────────┬────────────────────────┘                    │
│                          │                                             │
│  ┌───────────────────────┴────────────────────────┐                    │
│  │  Handedness Context & User Settings Store      │                    │
│  │  - 'left' | 'right' stored in localStorage     │                    │
│  │  - Reorders bottom player touch targets        │                    │
│  │  - Positions floating PIP on dominant side     │                    │
│  └────────────────────────────────────────────────┘                    │
└──────────────────────────┼─────────────────────────────────────────────┘
                           │ HTTP / JSON
                           ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        Backend API Server                              │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │       In-Memory LRU / TTL Cache Engine (TTL: 15m - 60m)          │  │
│  │  - /api/find-playable: normalized song/artist query cache        │  │
│  │  - Deduplicated query string (strip redundant "audio" keywords)  │  │
│  │  - /api/charts & /api/explore: top tracks cache                  │  │
│  │  - /api/search: multi-entity query cache                         │  │
│  └───────────────────────┬──────────────────────────────────────────┘  │
│                          │ Cache Miss Fallback                         │
│                          ▼                                             │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │  External Upstream APIs (YouTube Search / iTunes Search & RSS)   │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 5. Step-by-Step Implementation Plan

#### Step 1: Fix Track-Switch Audio Restart Bug in `YouTubeEmbed.tsx` & `Player.tsx`
- **In `YouTubeEmbed.tsx`**:
  - Maintain `activeQueryRef`. As soon as `query` changes:
    1. Immediately call `playerRef.current?.pauseVideo()`.
    2. Reset `currentVideoIndex` to `-1` and set `errorMsg("Loading audio...")`.
    3. Block `seekTo` execution unless `playerRef.current` has loaded the video corresponding to the current query.
- **In `Player.tsx`**:
  - Guard `useEffect([currentTrack])`: Only reset local `played` timer, do NOT send `seekTo: 0` to the old YouTubeEmbed player. Let the newly loaded video naturally start from `0:00`.
  - Fix query prop: Change `query={`${getArtistName(currentTrack.artist)} ${currentTrack.name} audio`}` to clean query `${getArtistName(currentTrack.artist)} ${currentTrack.name}` (prevent double "audio" bug).

#### Step 2: Implement High-Speed In-Memory Server Caching
- **In `server.ts`**:
  - Add lightweight TTL cache class with TTLs:
    - `/api/find-playable`: 2 hours (normalized key: `query.toLowerCase().trim()`).
    - `/api/search`: 30 minutes.
    - `/api/explore` & `/api/charts`: 15 minutes.
    - `/api/artist` & `/api/album`: 1 hour.
  - In `/api/find-playable`: Normalize incoming query to prevent redundant suffix duplication (`query.replace(/\baudio\b/gi, '').trim() + ' audio'`).

#### Step 3: Next-Track Background Pre-Warming
- **In `Player.tsx` / `App.tsx`**:
  - Whenever `currentTrack` starts playing, look ahead at `queue[0]` (or next song in list).
  - Silently fetch `/api/find-playable?q=${encodeURIComponent(nextTrackQuery)}` in the background so the server cache is pre-populated before the user clicks "Next" or the song ends.

#### Step 4: Compact 260px PIP Video Player & Drag Clamping
- **In `Player.tsx`**:
  - Update floating PIP geometry:
    - Replace `w-[360px] ... min-h-[200px]` with `w-[260px] aspect-video` (remove `min-h-[200px]`).
    - Add responsive constraint: `max-w-[calc(100vw-32px)]`.
  - Clamp drag coordinates:
    - In `handlePointerMove`, calculate clamped `x` and `y` relative to viewport boundaries to ensure the PIP cannot be dragged off-screen.
  - Modernize styling: rounded-xl corners, 1px border highlight `border border-white/10`, deep shadow, and refined drag grip bar.

#### Step 5: Mobile & Tablet Handedness Ergonomics
- **State Management**:
  - Add `handedness: 'left' | 'right'` state initialized from `localStorage.getItem('app_handedness') || 'right'`.
- **In `Player.tsx`**:
  - Position floating video at `left-4` (left-handed) or `right-4` (right-handed).
  - On mobile bottom player bar, reorder touch controls:
    - **Right-Handed**: Play/Pause and Next/Prev buttons biased toward the right edge for thumb reach.
    - **Left-Handed**: Play/Pause and Next/Prev buttons biased toward the left edge for left thumb reach.
- **In `SettingsView.tsx`**:
  - Add a dedicated **"Ergonomics & Reachability"** card with segmented toggle for Right-Handed (Default) vs Left-Handed, featuring hand icons and instant live preview.

#### Step 6: Interface Polish & Gimmick Cleanup
- Clean up z-index hierarchy: Ensure floating PIP does not intercept touch/click events on dialogs and modals (`AuthModal`, `SettingsView`, `ShareDialog`).
- Ensure time formatting and track scrubber remain stable during track transitions without displaying `NaN:NaN` or jumping.
- Verify with `compile_applet`.
