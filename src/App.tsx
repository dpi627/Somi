import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useMediaSessionBridge } from './audio/mediaSessionBridge'
import { arcLengthForTimer } from './audio/music/sleepArc'
import type { SoundEngine } from './audio/soundEngine'
import { WebAudioSoundEngine } from './audio/webAudioSoundEngine'
import { MosquitoCoil } from './bedside/MosquitoCoil'
import { NightOwl } from './bedside/NightOwl'
import { RecordCrate } from './bedside/RecordCrate'
import { RetroFan } from './bedside/RetroFan'
import { Turntable } from './bedside/Turntable'
import { AboutModal } from './components/AboutModal'
import { FramelessHeader } from './components/FramelessHeader'
import { NoisePanel } from './components/NoisePanel'
import { TimerPanel } from './components/TimerPanel'
import { BRAND_NAME, COVER_COPY, GOODNIGHT_COPY, STATUS_HINTS, SWIPE_HINT, getGreetingForDate } from './data/copy'
import { TRACKS, TRACK_BY_ID, trackIndex } from './data/tracks'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'
import { useSleepTimer } from './hooks/useSleepTimer'
import { useZenMode } from './hooks/useZenMode'
import { installPaperFibre } from './paper/paperTexture'
import { createWebAdapter, type PlatformAdapter } from './platform/platformAdapter'
import type { CoverPhase, DeskWorld, DeskWorldFactory, RecordDragState } from './scene3d/contract'
import { DeskCanvas, type WorldAvailability } from './scene3d/DeskCanvas'
import { useAnimalReveal } from './scene3d/useAnimalReveal'
import { useHotspotPlacement } from './scene3d/useHotspotPlacement'
import { useSpreadTurn } from './scene3d/useSpreadTurn'
import { deriveWorldState } from './scene3d/worldState'
import { loadPreferences, savePreferences } from './storage/preferences'
import {
  DEFAULT_PREFERENCES,
  type ActivePanel,
  type AppStatus,
  type NoiseType,
  type SomiPreferences,
  type TimerMinutes,
  type TrackId,
  type WorldMode,
} from './types/somi'
import { BookCover, type CoverState } from './world/BookCover'
import { PopupBook } from './world/PopupBook'

export interface SomiAppProps {
  soundEngine?: SoundEngine
  platform?: PlatformAdapter
  initialActivePanel?: ActivePanel
  /** Start on the closed book: the opening ritual. The bare app (and its tests) starts with the book already open. */
  showCover?: boolean
  /** The 3D desk world; by default the three.js world is loaded on demand. */
  deskWorld?: DeskWorldFactory
}

function usesMobileLayout(): boolean {
  return window.innerWidth < 768 ||
    (window.innerHeight <= 480 && window.matchMedia?.('(pointer: coarse)').matches === true)
}

/** DEV only: `?hotspots` outlines every hotspot, to check them against the 3D objects. */
const DEBUG_HOTSPOTS = import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('hotspots')

const WORLD_MODE: WorldMode = 'night'
const CLOSED_COVER: CoverState = { opening: false, stir: null, pressed: false }

export function SomiApp({
  soundEngine,
  platform,
  initialActivePanel = 'none',
  showCover = false,
  deskWorld,
}: SomiAppProps) {
  const ownedEngineRef = useRef<SoundEngine | null>(null)
  const defaultPlatformRef = useRef<PlatformAdapter | null>(null)

  if (!soundEngine && !ownedEngineRef.current) {
    ownedEngineRef.current = new WebAudioSoundEngine()
  }
  if (!platform && !defaultPlatformRef.current) {
    defaultPlatformRef.current = createWebAdapter()
  }

  const engine = soundEngine ?? ownedEngineRef.current!
  const activePlatform = platform ?? defaultPlatformRef.current!

  const [initialPrefs] = useState<SomiPreferences>(() => loadPreferences())
  const [playStatus, setPlayStatus] = useState<Exclude<AppStatus, 'zen'>>('idle')
  const [loadingProgress, setLoadingProgress] = useState(0)
  const [trackId, setTrackId] = useState<TrackId>(initialPrefs.trackId)
  const [masterVolume, setMasterVolume] = useState<number>(initialPrefs.masterVolume)
  const [muted, setMuted] = useState<boolean>(false)
  const [noiseType, setNoiseType] = useState<NoiseType>(initialPrefs.noiseType)
  const [noiseLevel, setNoiseLevel] = useState<number>(initialPrefs.noiseLevel)
  const [activePanel, setActivePanel] = useState<ActivePanel>(initialActivePanel)
  const [isMobile, setIsMobile] = useState(usesMobileLayout)
  const [bookOpen, setBookOpen] = useState(!showCover)
  const [coverPresent, setCoverPresent] = useState(showCover)
  const [dropReady, setDropReady] = useState(false)
  const [recordDrag, setRecordDrag] = useState<RecordDragState | null>(null)
  const [coverState, setCoverState] = useState<CoverState>(CLOSED_COVER)
  /** The reader closed the book and is back at its cover (the cover takes focus then, not on first load). */
  const [coverReturned, setCoverReturned] = useState(false)
  const [pageHidden, setPageHidden] = useState(false)
  const [worldAvailability, setWorldAvailability] = useState<WorldAvailability>('loading')
  const platterRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<DeskWorld | null>(null)
  const placeHotspots = useHotspotPlacement(rootRef)

  useEffect(() => {
    installPaperFibre()
  }, [])

  useEffect(() => {
    const syncLayout = () => setIsMobile(usesMobileLayout())
    syncLayout()
    const coarsePointer = window.matchMedia?.('(pointer: coarse)')
    window.addEventListener('resize', syncLayout)
    coarsePointer?.addEventListener?.('change', syncLayout)
    return () => {
      window.removeEventListener('resize', syncLayout)
      coarsePointer?.removeEventListener?.('change', syncLayout)
    }
  }, [])

  const [greeting, setGreeting] = useState<string>(() => getGreetingForDate(new Date()))
  const completingTimerRef = useRef(false)
  const trackIdRef = useRef<TrackId>(trackId)
  trackIdRef.current = trackId
  const playStatusRef = useRef(playStatus)
  playStatusRef.current = playStatus
  const masterVolumeRef = useRef(masterVolume)
  masterVolumeRef.current = masterVolume
  const mutedRef = useRef(muted)
  mutedRef.current = muted
  const lastPersistedRef = useRef<SomiPreferences>(initialPrefs)
  /** Wall-clock start of the current listening session (a fresh play), for the sleep arc. */
  const sessionStartRef = useRef<number | null>(null)

  const isPlaying = playStatus === 'playing'
  const reducedMotion = usePrefersReducedMotion()
  const { isZen, toggleZen } = useZenMode({ isPlaying, activePanel })
  const status: AppStatus = isPlaying && isZen ? 'zen' : playStatus

  const handleTimerComplete = useCallback(() => {
    completingTimerRef.current = true
    setPlayStatus('completed')
    void engine.pause({ fadeOutSec: 1.5 })
  }, [engine])

  const {
    timerMinutes,
    remainingSeconds,
    sleepComputerOnEnd,
    selectTimer,
    toggleSleepComputerOnEnd,
    cancelFadeIfScheduled,
  } = useSleepTimer({
    engine,
    platform: activePlatform,
    isPlaying,
    onComplete: handleTimerComplete,
    initialTimerMinutes: initialPrefs.timerMinutes,
  })
  const remainingRef = useRef(remainingSeconds)
  remainingRef.current = remainingSeconds

  /**
   * The music dissolves along the sleep arc so that it reaches its deepest state as the timer's final fade begins.
   * The arc is measured from the session start, so a timer changed mid-session adds the time already played.
   */
  const syncSleepArc = useCallback(
    (remaining: number | null) => {
      const length = arcLengthForTimer(remaining)
      const start = sessionStartRef.current
      const elapsed = start === null ? 0 : Math.max(0, (Date.now() - start) / 1000)
      engine.setSleepArcLength(length === null ? null : Math.round(elapsed + length))
    },
    [engine],
  )

  useEffect(() => {
    if (initialPrefs.masterVolume !== DEFAULT_PREFERENCES.masterVolume) {
      engine.setMasterVolume(initialPrefs.masterVolume)
    }
    if (
      initialPrefs.noiseType !== DEFAULT_PREFERENCES.noiseType ||
      initialPrefs.noiseLevel !== DEFAULT_PREFERENCES.noiseLevel
    ) {
      engine.setNoise(initialPrefs.noiseType, initialPrefs.noiseLevel)
    }
  }, [engine, initialPrefs])

  useEffect(() => {
    const prev = lastPersistedRef.current
    if (
      prev.trackId === trackId &&
      prev.masterVolume === masterVolume &&
      prev.noiseType === noiseType &&
      prev.noiseLevel === noiseLevel &&
      prev.timerMinutes === timerMinutes
    ) {
      return
    }
    const nextPrefs: SomiPreferences = { version: 1, trackId, masterVolume, noiseType, noiseLevel, timerMinutes }
    lastPersistedRef.current = nextPrefs
    savePreferences(nextPrefs)
  }, [trackId, masterVolume, noiseType, noiseLevel, timerMinutes])

  useEffect(() => {
    const intervalId = window.setInterval(() => setGreeting(getGreetingForDate(new Date())), 60_000)
    return () => window.clearInterval(intervalId)
  }, [])

  // Decorative motion rests while the page is hidden; the music does not
  useEffect(() => {
    const syncVisibility = () => setPageHidden(document.visibilityState === 'hidden' || document.hidden)
    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => document.removeEventListener('visibilitychange', syncVisibility)
  }, [])

  useEffect(() => {
    const unsubscribe = engine.subscribe((event) => {
      if (event.type === 'loading') {
        completingTimerRef.current = false
        setTrackId(event.trackId)
        setLoadingProgress(event.progress)
        setPlayStatus('loading')
      } else if (event.type === 'playing') {
        completingTimerRef.current = false
        setTrackId(event.trackId)
        setLoadingProgress(1)
        setPlayStatus('playing')
      } else if (event.type === 'paused') {
        if (completingTimerRef.current) {
          completingTimerRef.current = false
          return
        }
        setPlayStatus((prev) => (prev === 'completed' ? 'completed' : 'idle'))
      } else if (event.type === 'error') {
        completingTimerRef.current = false
        setPlayStatus('idle')
      }
    })
    return unsubscribe
  }, [engine])

  useEffect(() => {
    if (!soundEngine) return () => engine.dispose()
  }, [engine, soundEngine])

  const activeTrack = TRACK_BY_ID[trackId]
  const isDimmed = status === 'zen'

  const pausePlayback = useCallback(() => {
    cancelFadeIfScheduled()
    engine.playSfx('arm')
    void engine.pause({ fadeOutSec: 1.5 })
  }, [cancelFadeIfScheduled, engine])

  const startPlayback = useCallback(() => {
    sessionStartRef.current = Date.now()
    syncSleepArc(remainingRef.current)
    engine.playSfx('arm')
    void engine.play(trackIdRef.current, { fadeInSec: 1.5 })
  }, [engine, syncSleepArc])

  const handleSelectTrack = useCallback(
    (nextId: TrackId) => {
      if (nextId === trackIdRef.current) return
      trackIdRef.current = nextId
      setTrackId(nextId)
      engine.playSfx('drop')
      const currentStatus = playStatusRef.current
      if (currentStatus === 'playing' || currentStatus === 'loading') {
        void engine.switchTrack(nextId, { crossfadeSec: 1.5 })
      }
    },
    [engine],
  )

  /** A record dragged onto the platter: put it on and play it. */
  const handleDropRecord = useCallback(
    (nextId: TrackId) => {
      const currentStatus = playStatusRef.current
      if (currentStatus === 'playing' || currentStatus === 'loading') {
        handleSelectTrack(nextId)
        return
      }
      if (nextId !== trackIdRef.current) {
        trackIdRef.current = nextId
        setTrackId(nextId)
      }
      engine.playSfx('drop')
      startPlayback()
    },
    [engine, handleSelectTrack, startPlayback],
  )

  const cycleTrack = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = trackIndex(trackIdRef.current)
      const safeIndex = currentIndex === -1 ? 0 : currentIndex
      const nextIndex = (safeIndex + direction + TRACKS.length) % TRACKS.length
      handleSelectTrack(TRACKS[nextIndex].id)
    },
    [handleSelectTrack],
  )

  const handleTogglePlayback = useCallback(() => {
    const currentStatus = playStatusRef.current
    if (currentStatus === 'playing' || currentStatus === 'loading') {
      pausePlayback()
    } else {
      startPlayback()
    }
  }, [pausePlayback, startPlayback])

  const handleSelectTimer = useCallback(
    (minutes: TimerMinutes) => {
      selectTimer(minutes)
      syncSleepArc(minutes === null ? null : minutes * 60)
    },
    [selectTimer, syncSleepArc],
  )

  useMediaSessionBridge({
    track: activeTrack,
    isPlaying,
    onPlay: () => {
      if (!isPlaying && playStatusRef.current !== 'loading') startPlayback()
    },
    onPause: () => {
      if (isPlaying || playStatusRef.current === 'loading') pausePlayback()
    },
    onPreviousTrack: () => cycleTrack(-1),
    onNextTrack: () => cycleTrack(1),
  })

  const handleVolumeChange = useCallback(
    (nextVolume: number) => {
      masterVolumeRef.current = nextVolume
      setMasterVolume(nextVolume)
      engine.setMasterVolume(nextVolume)
      if (mutedRef.current && nextVolume > 0) {
        mutedRef.current = false
        setMuted(false)
        engine.setMuted(false)
      }
    },
    [engine],
  )

  const handleStepVolume = useCallback(
    (delta: number) => {
      const next = Math.round(Math.max(0, Math.min(1, masterVolumeRef.current + delta)) * 100) / 100
      handleVolumeChange(next)
    },
    [handleVolumeChange],
  )

  const handleToggleMute = useCallback(() => {
    const nextMuted = !mutedRef.current
    mutedRef.current = nextMuted
    setMuted(nextMuted)
    engine.setMuted(nextMuted)
  }, [engine])

  const handleCloseAnyPanel = useCallback(() => setActivePanel('none'), [])

  useKeyboardShortcuts({
    activePanel,
    onTogglePlayback: handleTogglePlayback,
    onPrevTrack: () => cycleTrack(-1),
    onNextTrack: () => cycleTrack(1),
    onStepVolume: handleStepVolume,
    onToggleMute: handleToggleMute,
    onToggleZen: toggleZen,
    onClosePanel: handleCloseAnyPanel,
  })

  const activePanelRef = useRef(activePanel)
  activePanelRef.current = activePanel

  const togglePanel = useCallback(
    (panel: Exclude<ActivePanel, 'none'>) => {
      const next = activePanelRef.current === panel ? 'none' : panel
      engine.playSfx(next === 'none' ? 'fold' : 'unfold')
      activePanelRef.current = next
      setActivePanel(next)
    },
    [engine],
  )

  const closePanel = useCallback(
    (panel: Exclude<ActivePanel, 'none'>) => {
      if (activePanelRef.current !== panel) return
      engine.playSfx('fold')
      activePanelRef.current = 'none'
      setActivePanel('none')
    },
    [engine],
  )

  const handleNoiseTypeChange = (nextType: NoiseType) => {
    setNoiseType(nextType)
    engine.setNoise(nextType, noiseLevel)
  }

  const handleNoiseLevelChange = (nextLevel: number) => {
    setNoiseLevel(nextLevel)
    engine.setNoise(noiseType, nextLevel)
  }

  const handleOpenCover = useCallback(() => {
    // The tap that opens the book also unlocks audio on iOS: the first sound is the cover's paper
    engine.playSfx('open')
  }, [engine])

  // The scene rises as the cover stands open, not hidden behind it
  const handleRevealCover = useCallback(() => setBookOpen(true), [])

  const spread = useSpreadTurn({ trackId, opened: bookOpen, reducedMotion })
  const { reveal, toggle: toggleReveal, clear: clearReveal } = useAnimalReveal(spread.sceneId)

  /** The ribbon pulled: the cover swings shut over the spread and the camera rises back to it. The music stops with it,
   *  since nothing on the desk can be reached while the book is shut. */
  const handleCloseBook = useCallback(() => {
    const currentStatus = playStatusRef.current
    if (currentStatus === 'playing' || currentStatus === 'loading') {
      cancelFadeIfScheduled()
      void engine.pause({ fadeOutSec: 1.5 })
    }
    engine.playSfx('fold')
    clearReveal()
    activePanelRef.current = 'none'
    setActivePanel('none')
    setCoverState(CLOSED_COVER)
    setCoverReturned(true)
    setBookOpen(false)
    setCoverPresent(true)
  }, [cancelFadeIfScheduled, clearReveal, engine])
  const pickAt = useCallback((x: number, y: number) => worldRef.current?.pick(x, y) ?? null, [])
  const coverPhase: CoverPhase = !coverPresent ? 'gone' : coverState.opening ? 'opening' : 'closed'

  const worldState = useMemo(
    () =>
      deriveWorldState({
        status,
        reducedMotion,
        pageHidden,
        cover: {
          phase: coverPhase,
          stir: coverPresent ? coverState.stir : null,
          pressed: coverPresent && coverState.pressed,
        },
        book: spread,
        reveal,
        trackId,
        loadingProgress,
        volume: masterVolume,
        muted,
        dropReady,
        drag: recordDrag,
        timerMinutes,
        remainingSeconds,
        sleepComputer: sleepComputerOnEnd,
        noiseType,
        noiseLevel,
        panel: activePanel,
      }),
    [
      status,
      reducedMotion,
      pageHidden,
      coverPhase,
      coverPresent,
      coverState.stir,
      coverState.pressed,
      spread,
      reveal,
      trackId,
      loadingProgress,
      masterVolume,
      muted,
      dropReady,
      recordDrag,
      timerMinutes,
      remainingSeconds,
      sleepComputerOnEnd,
      noiseType,
      noiseLevel,
      activePanel,
    ],
  )

  const overlayPlacement = isMobile ? 'sheet' : 'popover'
  const modalOpen = activePanel === 'about' || (isMobile && activePanel !== 'none')
  const hint = status === 'completed' ? GOODNIGHT_COPY.subtitle : STATUS_HINTS[status]
  const dimStyle = { opacity: isDimmed ? 0.12 : 1 } as CSSProperties

  return (
    <div
      ref={rootRef}
      data-world-mode={WORLD_MODE}
      data-world={worldAvailability}
      data-debug-hotspots={DEBUG_HOTSPOTS ? 'true' : undefined}
      data-theme-track={trackId}
      data-active-panel={activePanel}
      data-desktop-shell={activePlatform.isDesktop ? 'true' : 'false'}
      data-layout={isMobile ? 'mobile' : 'desktop'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-motion={pageHidden ? 'still' : 'live'}
      data-player-status={status}
      data-book={bookOpen ? 'open' : 'closed'}
      className="somi-app"
      style={{ '--somi-accent': activeTrack.accent } as CSSProperties}
    >
      <DeskCanvas
        factory={deskWorld}
        state={worldState}
        worldRef={worldRef}
        onAvailability={setWorldAvailability}
        onLayout={placeHotspots}
      />
      <div className="somi-room" inert={modalOpen || coverPresent}>
        <header className="somi-header" data-dim={isDimmed ? 'true' : undefined} style={dimStyle}>
          <div data-testid="top-breathing-space" className="somi-window-space">
            <FramelessHeader platform={activePlatform} />
          </div>
          <div className="sr-only">
            <span>{BRAND_NAME}</span>
            <p>{greeting}</p>
          </div>
        </header>

        <main className="somi-main">
          <PopupBook
            status={status}
            sceneId={spread.sceneId}
            phase={spread.phase}
            reveal={reveal}
            pickAt={pickAt}
            onSwipePrev={() => cycleTrack(-1)}
            onSwipeNext={() => cycleTrack(1)}
            onTapAnimal={toggleReveal}
          />
          {/* The bookmark ribbon trailing from the open book: pulling it closes the book back to its cover */}
          {bookOpen && !coverPresent && (
            <button
              type="button"
              className="somi-hotspot somi-ribbon"
              data-hotspot="ribbon"
              aria-label={COVER_COPY.closeLabel}
              onClick={handleCloseBook}
            />
          )}

          {/* Nothing is printed on the desk: what a sighted reader learns from the scene is spoken here */}
          <section className="somi-label sr-only" aria-live="polite" aria-atomic="true">
            <h1>{activeTrack.title}</h1>
            <p>
              {activeTrack.subtitle} · {activeTrack.animal} · {activeTrack.habitat}
            </p>
            <p>{status === 'completed' ? GOODNIGHT_COPY.title : hint}</p>
            {status === 'completed' && <p>{GOODNIGHT_COPY.subtitle}</p>}
            {status === 'idle' && <p>{SWIPE_HINT}</p>}
          </section>

          <div className="somi-desk" data-dim={isDimmed ? 'true' : undefined} style={dimStyle}>
            <RetroFan noiseType={noiseType} open={activePanel === 'noise'} onToggle={() => togglePanel('noise')} />
            <Turntable
              track={activeTrack}
              status={status}
              volume={masterVolume}
              muted={muted}
              dropReady={dropReady}
              platterRef={platterRef}
              onToggle={handleTogglePlayback}
              onSwipePrev={() => cycleTrack(-1)}
              onSwipeNext={() => cycleTrack(1)}
              onVolumeChange={handleVolumeChange}
              onToggleMute={handleToggleMute}
            />
            <MosquitoCoil
              timerMinutes={timerMinutes}
              remainingSeconds={remainingSeconds}
              lit={isPlaying}
              isOpen={activePanel === 'timer'}
              isDesktop={activePlatform.isDesktop}
              sleepComputerOnEnd={sleepComputerOnEnd}
              onToggle={() => togglePanel('timer')}
            />
          </div>
        </main>

        <footer className="somi-footer" data-dim={isDimmed ? 'true' : undefined} style={dimStyle}>
          <RecordCrate
            activeTrackId={trackId}
            targetRef={platterRef}
            onSelect={handleSelectTrack}
            onDrop={handleDropRecord}
            onDragOverTarget={setDropReady}
            onDragChange={setRecordDrag}
          />
          <NightOwl open={activePanel === 'about'} dim={isDimmed} onToggle={() => togglePanel('about')} />
        </footer>
      </div>

      <TimerPanel
        open={activePanel === 'timer'}
        placement={overlayPlacement}
        onClose={() => closePanel('timer')}
        timerMinutes={timerMinutes}
        onSelectTimer={handleSelectTimer}
        isDesktop={activePlatform.isDesktop}
        sleepComputerOnEnd={sleepComputerOnEnd}
        onToggleSleepComputer={toggleSleepComputerOnEnd}
      />
      <NoisePanel
        open={activePanel === 'noise'}
        placement={overlayPlacement}
        noiseType={noiseType}
        noiseLevel={noiseLevel}
        accentColor={activeTrack.accent}
        onClose={() => closePanel('noise')}
        onNoiseTypeChange={handleNoiseTypeChange}
        onNoiseLevelChange={handleNoiseLevelChange}
      />
      <AboutModal open={activePanel === 'about'} placement={isMobile ? 'sheet' : 'modal'} onClose={() => closePanel('about')} />

      {coverPresent && (
        <BookCover
          reducedMotion={reducedMotion}
          focusOnMount={coverReturned}
          onOpen={handleOpenCover}
          onReveal={handleRevealCover}
          onGone={() => setCoverPresent(false)}
          onStateChange={setCoverState}
        />
      )}
    </div>
  )
}

export default function App() {
  return <SomiApp showCover />
}
