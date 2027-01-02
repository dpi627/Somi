import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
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
import { COVER_COPY, GOODNIGHT_COPY, STATUS_HINTS, SWIPE_HINT, getGreetingForDate } from './data/copy'
import { TRACKS, trackFor, trackIndex } from './data/tracks'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'
import { useSleepTimer } from './hooks/useSleepTimer'
import { useZenMode } from './hooks/useZenMode'
import { useIsland } from './island/preferences'
import { Story, IslandPanels } from './island/IslandPanels'
import { Icon } from './island/Icon'
import { Portrait } from './island/Portrait'
import { Sky } from './island/Sky'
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
  type TrackMode,
} from './types/somi'
import { BookCover, type CoverState } from './world/BookCover'
import { PopupBook } from './world/PopupBook'

export interface SomiAppProps {
  soundEngine?: SoundEngine
  platform?: PlatformAdapter
  initialActivePanel?: ActivePanel
  /** Optional for embedded previews. Normal visits start on the open book. */
  showCover?: boolean
  /** The 3D desk world; by default the three.js world is loaded on demand. */
  deskWorld?: DeskWorldFactory
}

function usesMobileLayout(): boolean {
  return (
    window.innerWidth < 768 || (window.innerHeight <= 480 && window.matchMedia?.('(pointer: coarse)').matches === true)
  )
}

function isPageHidden(): boolean {
  return document.visibilityState === 'hidden' || document.hidden
}

/** DEV only: `?hotspots` outlines every hotspot, to check them against the 3D objects. */
const DEBUG_HOTSPOTS =
  import.meta.env.DEV && typeof location !== 'undefined' && new URLSearchParams(location.search).has('hotspots')

const CLOSED_COVER: CoverState = { opening: false, stirring: false, pressed: false }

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
  const [claspLifted, setClaspLifted] = useState(false)
  /** The reader closed the book and is back at its cover (the cover takes focus then, not on first load). */
  const [coverReturned, setCoverReturned] = useState(false)
  const [pageHidden, setPageHidden] = useState(isPageHidden)
  const [worldAvailability, setWorldAvailability] = useState<WorldAvailability>('loading')
  const platterRef = useRef<HTMLButtonElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<DeskWorld | null>(null)
  const placeHotspots = useHotspotPlacement(rootRef)

  const { prefs, update, collect, date, island } = useIsland()
  const { mode } = prefs
  const work = mode === 'focus'
  const [crossfading, setCrossfading] = useState(false)
  const [error, setError] = useState(false)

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

  const greeting = getGreetingForDate(date)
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
  const { isZen, toggleZen } = useZenMode({ isPlaying, activePanel, auto: !work })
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
    isPlaying: isPlaying || crossfading,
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

  // Decorative motion rests while the page is hidden; the music does not
  useEffect(() => {
    const syncVisibility = () => setPageHidden(isPageHidden())
    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => document.removeEventListener('visibilitychange', syncVisibility)
  }, [])

  useEffect(() => {
    const unsubscribe = engine.subscribe((event) => {
      if (event.type === 'playing' || event.type === 'paused' || event.type === 'error') setCrossfading(false)
      if (event.type === 'loading') {
        setError(false)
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
        setError(true)
        completingTimerRef.current = false
        setPlayStatus('idle')
      }
    })
    return unsubscribe
  }, [engine])

  useEffect(() => {
    if (!soundEngine) return () => engine.dispose()
  }, [engine, soundEngine])

  const activeTrack = trackFor(trackId, mode)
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
    setError(false)
    void engine.play(trackIdRef.current, { fadeInSec: 1.5, mode })
  }, [engine, syncSleepArc, mode])

  const handleSelectTrack = useCallback(
    (nextId: TrackId, nextMode: TrackMode = mode) => {
      if (nextId === trackIdRef.current && mode === nextMode) return
      if (nextMode !== mode) update({ mode: nextMode })
      trackIdRef.current = nextId
      setTrackId(nextId)
      engine.playSfx('drop')
      const currentStatus = playStatusRef.current
      if (currentStatus === 'completed') setPlayStatus('idle')
      if (currentStatus === 'playing' || currentStatus === 'loading') {
        if (currentStatus === 'playing') setCrossfading(true)
        void engine.switchTrack(nextId, { crossfadeSec: 1.5, mode: nextMode })
      }
    },
    [engine, mode, update],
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
      if (bookOpen && !isPlaying && playStatusRef.current !== 'loading') startPlayback()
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
    onTogglePlayback: () => {
      if (bookOpen) handleTogglePlayback()
    },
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
  const { reveal, toggle: toggleReveal, clear: clearReveal } = useAnimalReveal(trackId)

  const readStory = (id: TrackId) => {
    if (id !== trackId) return
    collect(id)
    toggleReveal(id)
  }
  useEffect(() => {
    if (error || playStatus === 'completed') clearReveal()
  }, [error, playStatus, clearReveal])

  /** The clasp fastened: the cover turns over the spread and the book is picked up to face the reader. The music stops
   *  with it, since nothing on the desk can be reached while the book is shut. */
  const handleCloseBook = useCallback(() => {
    setError(false)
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
    setClaspLifted(false)
    setCoverReturned(true)
    setBookOpen(false)
    setCoverPresent(true)
  }, [cancelFadeIfScheduled, clearReveal, engine])
  const pickAt = useCallback(
    (x: number, y: number) =>
      worldRef.current ? worldRef.current.pick(x, y) : { kind: 'animal' as const, trackId: spread.sceneId },
    [spread.sceneId],
  )
  const coverPhase: CoverPhase = !coverPresent ? 'gone' : coverState.opening ? 'opening' : 'closed'

  const worldState = deriveWorldState({
    island,
    status,
    reducedMotion,
    pageHidden,
    cover: {
      phase: coverPhase,
      stirring: coverPresent && coverState.stirring,
      pressed: coverPresent && coverState.pressed,
    },
    claspLifted,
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
  })

  const overlayPlacement = isMobile ? 'sheet' : 'popover'
  const modalOpen =
    activePanel === 'about' ||
    activePanel === 'profile' ||
    activePanel === 'island' ||
    (isMobile && activePanel !== 'none')
  const hint = status === 'completed' ? GOODNIGHT_COPY.subtitle : STATUS_HINTS[status]
  const dimStyle = { opacity: isDimmed ? 0.12 : 1 } as CSSProperties

  return (
    <div
      ref={rootRef}
      data-world-mode={island.light}
      data-season={island.season}
      data-album={mode}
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
      <Sky />
      <DeskCanvas
        factory={deskWorld}
        state={worldState}
        worldRef={worldRef}
        onAvailability={setWorldAvailability}
        onLayout={placeHotspots}
      />
      {worldAvailability !== 'ready' && (
        <div className="preview" aria-hidden="true">
          <Portrait id={spread.sceneId} awake={worldState.awake} />
        </div>
      )}
      <div className="somi-room" inert={modalOpen || coverPresent}>
        <header className="somi-header" data-dim={isDimmed ? 'true' : undefined} style={dimStyle}>
          <div data-testid="top-breathing-space" className="somi-window-space">
            <FramelessHeader platform={activePlatform} />
          </div>
          <NightOwl open={activePanel === 'about'} dim={isDimmed} onToggle={() => togglePanel('about')} />
          {!work && <p className="sr-only">{greeting}</p>}
          <div className="albums" role="group" aria-label="音樂模式">
            <button type="button" aria-pressed={!work} onClick={() => handleSelectTrack(trackId, 'sleep')}>
              <Icon name="moon" />
              睡眠
            </button>
            <button type="button" aria-pressed={work} onClick={() => handleSelectTrack(trackId, 'focus')}>
              <Icon name="work" />
              工作
            </button>
          </div>
          <div className="tools">
            <button
              type="button"
              className="passport"
              title="我的旅伴"
              aria-label={'我的旅伴，已收集 ' + prefs.stamps.length + ' 顆星'}
              aria-haspopup="dialog"
              aria-expanded={activePanel === 'profile'}
              onClick={() => togglePanel('profile')}
            >
              <Portrait id={prefs.friend} awake={worldState.awake} />
              <Icon name="star" />
              {prefs.stamps.length}
            </button>
            <button
              type="button"
              className="settings"
              title="場景設定"
              aria-label="場景設定"
              aria-haspopup="dialog"
              aria-expanded={activePanel === 'island'}
              onClick={() => togglePanel('island')}
            >
              <Icon name="settings" />
            </button>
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
            onTapAnimal={readStory}
          />
          {reveal && (
            <div className="story" data-phase={reveal.phase} role="status">
              <Story id={reveal.trackId} prefs={prefs} />
            </div>
          )}
          {!reveal && status !== 'completed' && (
            <div className="track-note" aria-hidden="true">
              <Icon name="music" />
              {activeTrack.mood}
            </div>
          )}
          {error && !reveal && (
            <p className="message" role="alert">
              聲音未能啟動，請再按一次播放。
            </p>
          )}
          {status === 'completed' && !reveal && (
            <p className="message complete">{work ? '工作時間到，休息一下吧' : '晚安，祝你好夢'}</p>
          )}
          {/* The clasp lying flat beside the open book. Without 3D this is an ordinary button */}
          {bookOpen && !coverPresent && (
            <button
              type="button"
              className="somi-hotspot somi-clasp"
              data-hotspot="clasp"
              aria-label={COVER_COPY.closeLabel}
              title={COVER_COPY.closeTitle}
              onClick={handleCloseBook}
              onPointerEnter={() => setClaspLifted(true)}
              onPointerLeave={() => setClaspLifted(false)}
              onFocus={() => setClaspLifted(true)}
              onBlur={() => setClaspLifted(false)}
            >
              <Icon name="book" />
              {COVER_COPY.closeTitle}
            </button>
          )}

          <section className="somi-label sr-only" aria-live="polite" aria-atomic="true">
            <p>
              {activeTrack.subtitle} · {activeTrack.animal} · {activeTrack.habitat}
            </p>
            <p>{status === 'completed' ? (work ? '工作計時結束' : GOODNIGHT_COPY.title) : hint}</p>
            {!work && status === 'completed' && <p>{GOODNIGHT_COPY.subtitle}</p>}
            {status === 'idle' && <p>{SWIPE_HINT}</p>}
          </section>

          <div className="somi-desk" data-dim={isDimmed ? 'true' : undefined} style={dimStyle}>
            <button
              className="now"
              type="button"
              title={'閱讀' + activeTrack.animal + '的故事'}
              aria-label={'閱讀' + activeTrack.animal + '的故事'}
              aria-expanded={!!reveal}
              onClick={() => readStory(trackId)}
            >
              <span className="disc">
                <Portrait id={trackId} awake={worldState.awake} />
              </span>
              <span className="titles">
                <strong>{activeTrack.title}</strong>
                <small>{activeTrack.subtitle}</small>
              </span>
            </button>
            <h1 className="sr-only">{activeTrack.title}</h1>
            <Turntable
              progress={loadingProgress}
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
            <RetroFan noiseType={noiseType} open={activePanel === 'noise'} onToggle={() => togglePanel('noise')} />
            <MosquitoCoil
              work={work}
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
            mode={mode}
            awake={worldState.awake}
            activeTrackId={trackId}
            targetRef={platterRef}
            onSelect={handleSelectTrack}
            onDrop={handleDropRecord}
            onDragOverTarget={setDropReady}
            onDragChange={setRecordDrag}
          />
        </footer>
      </div>

      {recordDrag && (
        <div className="lifted" style={{ left: recordDrag.clientX, top: recordDrag.clientY }}>
          <Portrait id={recordDrag.trackId} awake={worldState.awake} />
        </div>
      )}
      <IslandPanels
        panel={activePanel}
        mobile={isMobile}
        prefs={prefs}
        awake={worldState.awake}
        update={update}
        close={closePanel}
      />
      <TimerPanel
        work={work}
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
      <AboutModal
        open={activePanel === 'about'}
        placement={isMobile ? 'sheet' : 'modal'}
        onClose={() => closePanel('about')}
      />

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
  return <SomiApp />
}
