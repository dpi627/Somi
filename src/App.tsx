import gsap from 'gsap'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { useMediaSessionBridge } from './audio/mediaSessionBridge'
import type { SoundEngine } from './audio/soundEngine'
import { WebAudioSoundEngine } from './audio/webAudioSoundEngine'
import { AboutModal } from './components/AboutModal'
import { BreathingOrb } from './components/BreathingOrb'
import { ControlDock } from './components/ControlDock'
import { FramelessHeader } from './components/FramelessHeader'
import { NoisePanel, NoiseTriggerButton } from './components/NoisePanel'
import { TimerPanel, TimerTriggerButton } from './components/TimerPanel'
import { ResponsiveOverlay } from './components/ResponsiveOverlay'
import { TrackSwitcher } from './components/TrackSwitcher'
import { VolumeControl, VolumeTriggerButton } from './components/VolumeControl'
import {
  BRAND_NAME,
  GOODNIGHT_COPY,
  ORB_HINTS,
  TRACKS,
  TRACK_BY_ID,
  getGreetingForDate,
} from './data/copy'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'
import { useSleepTimer } from './hooks/useSleepTimer'
import { useTrackCrossfade } from './hooks/useTrackCrossfade'
import { useZenMode } from './hooks/useZenMode'
import { createWebAdapter, type PlatformAdapter } from './platform/platformAdapter'
import { loadPreferences, savePreferences } from './storage/preferences'
import { hexToRgba } from './utils/colorAndMath'
import {
  DEFAULT_PREFERENCES,
  type ActivePanel,
  type AppStatus,
  type NoiseType,
  type SomiPreferences,
  type TrackId,
} from './types/somi'

export interface SomiAppProps {
  soundEngine?: SoundEngine
  platform?: PlatformAdapter
  initialActivePanel?: ActivePanel
}

function usesMobileLayout(): boolean {
  return window.innerWidth < 768 ||
    (window.innerHeight <= 480 && window.matchMedia?.('(pointer: coarse)').matches === true)
}

export function SomiApp({
  soundEngine,
  platform,
  initialActivePanel = 'none',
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
  const [trackId, setTrackId] = useState<TrackId>(initialPrefs.trackId)
  const [masterVolume, setMasterVolume] = useState<number>(initialPrefs.masterVolume)
  const [muted, setMuted] = useState<boolean>(false)
  const [noiseType, setNoiseType] = useState<NoiseType>(initialPrefs.noiseType)
  const [noiseLevel, setNoiseLevel] = useState<number>(initialPrefs.noiseLevel)
  const [activePanel, setActivePanel] = useState<ActivePanel>(initialActivePanel)
  const [isMobile, setIsMobile] = useState(usesMobileLayout)

  useEffect(() => {
    const syncLayout = () => {
      const mobile = usesMobileLayout()
      setIsMobile(mobile)
      if (!mobile) {
        setActivePanel((panel) => (panel === 'volume' ? 'none' : panel))
      }
    }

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

  const isPlaying = playStatus === 'playing'
  const reducedMotion = usePrefersReducedMotion()
  const { isZen, toggleZen } = useZenMode({ isPlaying, activePanel })
  const status: AppStatus = isPlaying && isZen ? 'zen' : playStatus
  const rootRef = useRef<HTMLDivElement>(null)
  const auraRef = useRef<HTMLDivElement>(null)
  const initialReducedMotionRef = useRef(reducedMotion)
  const entranceTweenRef = useRef<gsap.core.Tween | null>(null)

  useTrackCrossfade(auraRef, trackId, reducedMotion)

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || initialReducedMotionRef.current) return

    const ctx = gsap.context(() => {
      const targets = root.querySelectorAll<HTMLElement>('[data-entrance-group]')
      if (targets.length === 0) return

      entranceTweenRef.current = gsap.fromTo(
        targets,
        { y: 12, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        },
      )
    }, root)

    return () => {
      entranceTweenRef.current = null
      ctx.revert()
    }
  }, [])

  useEffect(() => {
    if (reducedMotion && entranceTweenRef.current) {
      entranceTweenRef.current.progress(1).kill()
      entranceTweenRef.current = null
    }
  }, [reducedMotion])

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
    const nextPrefs: SomiPreferences = {
      version: 1,
      trackId,
      masterVolume,
      noiseType,
      noiseLevel,
      timerMinutes,
    }
    lastPersistedRef.current = nextPrefs
    savePreferences(nextPrefs)
  }, [trackId, masterVolume, noiseType, noiseLevel, timerMinutes])

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setGreeting(getGreetingForDate(new Date()))
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    const syncVisibility = () => {
      if (document.visibilityState === 'hidden' || document.hidden) {
        gsap.globalTimeline.pause()
      } else {
        gsap.globalTimeline.resume()
      }
    }

    syncVisibility()
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      document.removeEventListener('visibilitychange', syncVisibility)
      gsap.globalTimeline.resume()
    }
  }, [])

  useEffect(() => {
    const unsubscribe = engine.subscribe((event) => {
      if (event.type === 'loading') {
        completingTimerRef.current = false
        setTrackId(event.trackId)
        setPlayStatus('loading')
      } else if (event.type === 'playing') {
        completingTimerRef.current = false
        setTrackId(event.trackId)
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
    void engine.pause({ fadeOutSec: 1.5 })
  }, [cancelFadeIfScheduled, engine])

  const handleSelectTrack = useCallback(
    (nextId: TrackId) => {
      if (nextId === trackIdRef.current) return
      trackIdRef.current = nextId
      setTrackId(nextId)
      const currentStatus = playStatusRef.current
      if (currentStatus === 'playing' || currentStatus === 'loading') {
        void engine.switchTrack(nextId, { crossfadeSec: 1.5 })
      }
    },
    [engine],
  )

  const cycleTrack = useCallback(
    (direction: -1 | 1) => {
      const currentIndex = TRACKS.findIndex((track) => track.id === trackIdRef.current)
      const safeIndex = currentIndex === -1 ? 0 : currentIndex
      const nextIndex = (safeIndex + direction + TRACKS.length) % TRACKS.length
      handleSelectTrack(TRACKS[nextIndex].id)
    },
    [handleSelectTrack],
  )

  const startPlayback = useCallback(() => {
    void engine.play(trackIdRef.current, { fadeInSec: 1.5 })
  }, [engine])

  const handleToggleOrb = useCallback(() => {
    const currentStatus = playStatusRef.current
    if (currentStatus === 'playing' || currentStatus === 'loading') {
      pausePlayback()
    } else {
      startPlayback()
    }
  }, [pausePlayback, startPlayback])

  useMediaSessionBridge({
    track: activeTrack,
    isPlaying,
    onPlay: () => {
      if (!isPlaying && playStatusRef.current !== 'loading') {
        startPlayback()
      }
    },
    onPause: () => {
      if (isPlaying || playStatusRef.current === 'loading') {
        pausePlayback()
      }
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

  const handleCloseAnyPanel = useCallback(() => {
    setActivePanel('none')
  }, [])

  useKeyboardShortcuts({
    activePanel,
    onTogglePlayback: handleToggleOrb,
    onPrevTrack: () => cycleTrack(-1),
    onNextTrack: () => cycleTrack(1),
    onStepVolume: handleStepVolume,
    onToggleMute: handleToggleMute,
    onToggleZen: toggleZen,
    onClosePanel: handleCloseAnyPanel,
  })

  const togglePanel = useCallback((panel: Exclude<ActivePanel, 'none'>) => {
    setActivePanel((current) => (current === panel ? 'none' : panel))
  }, [])

  const closePanel = useCallback((panel: Exclude<ActivePanel, 'none'>) => {
    setActivePanel((current) => (current === panel ? 'none' : current))
  }, [])

  const handleNoiseTypeChange = (nextType: NoiseType) => {
    setNoiseType(nextType)
    engine.setNoise(nextType, noiseLevel)
  }

  const handleNoiseLevelChange = (nextLevel: number) => {
    setNoiseLevel(nextLevel)
    engine.setNoise(noiseType, nextLevel)
  }

  const captionText = status === 'completed' ? GOODNIGHT_COPY.title : ORB_HINTS[status]
  const overlayPlacement = isMobile ? 'sheet' : 'popover'
  const modalOpen = activePanel === 'about' || (isMobile && activePanel !== 'none')
  const volumeControls = (
    <VolumeControl
      volume={masterVolume}
      muted={muted}
      accentColor={activeTrack.accent}
      onVolumeChange={handleVolumeChange}
      onToggleMute={handleToggleMute}
    />
  )

  return (
    <div
      ref={rootRef}
      data-theme-track={trackId}
      data-active-panel={activePanel}
      data-desktop-shell={activePlatform.isDesktop ? 'true' : 'false'}
      data-layout={isMobile ? 'mobile' : 'desktop'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      data-player-status={status}
      className="somi-app"
      style={{ '--somi-accent': activeTrack.accent } as CSSProperties}
    >
      <div className="somi-player" inert={modalOpen}>
        <div ref={auraRef} data-testid="ambient-aura" aria-hidden="true" className="somi-aura">
          {TRACKS.map((track) => (
            <div
              key={track.id}
              data-aura-layer=""
              data-track-layer={track.id}
              className="somi-aura-layer"
              style={{
                background: `radial-gradient(ellipse at var(--somi-aura-origin, 50% 54%), ${hexToRgba(track.accent, 0.17)} 0%, ${hexToRgba(track.auraSecondary, 0.14)} 34%, transparent 69%)`,
              }}
            />
          ))}
        </div>

        <header
          className={`somi-header transition-opacity ${isDimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
          style={{ opacity: isDimmed ? 0.12 : 1 }}
        >
          <div data-entrance-group="">
            <div data-testid="top-breathing-space" className="somi-window-space w-full h-9 min-h-[36px]">
              <FramelessHeader platform={activePlatform} />
            </div>
            <div className="somi-header-row">
              <span className="somi-brand font-brand">{BRAND_NAME}</span>
              <button
                type="button"
                data-about-trigger="true"
                onClick={() => togglePanel('about')}
                aria-label="關於 Somi"
                aria-expanded={activePanel === 'about'}
                aria-controls={activePanel === 'about' ? 'somi-about' : undefined}
                aria-haspopup="dialog"
                className="somi-control somi-about-trigger"
              >
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
                  <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M10 9.25v4.25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  <circle cx="10" cy="6.5" r="0.9" fill="currentColor" />
                </svg>
                <span className="somi-about-label">關於</span>
              </button>
            </div>
          </div>
        </header>

        <main className="somi-main">
          <div data-entrance-group="" className="somi-stage">
            <div className="somi-stage-copy">
              <h1 className="somi-track-title">{activeTrack.title}</h1>
              <p className="somi-scene-subtitle font-brand">{activeTrack.subtitle}</p>
              <p className="somi-greeting">{greeting}</p>
            </div>
            <div className="somi-orb-area">
              <BreathingOrb
                status={status}
                trackId={trackId}
                trackLabel={`${activeTrack.title} · ${activeTrack.subtitle}`}
                reducedMotion={reducedMotion}
                onToggle={handleToggleOrb}
                onSwipePrev={() => cycleTrack(-1)}
                onSwipeNext={() => cycleTrack(1)}
              />
              <div className="somi-orb-caption" aria-live="polite" aria-atomic="true">
                <span className="sr-only">{activeTrack.title} · {activeTrack.subtitle}{' '}</span>
                <p>{captionText}</p>
                {status === 'completed' && <p className="somi-caption-detail">{GOODNIGHT_COPY.subtitle}</p>}
                {status === 'idle' && <p className="somi-caption-detail">左右拖曳切換聲景</p>}
              </div>
            </div>
          </div>
        </main>

        <ControlDock
          dimmed={isDimmed}
          trackSlot={<TrackSwitcher activeTrackId={trackId} onSelectTrack={handleSelectTrack} />}
          volumeSlot={isMobile ? (
            <VolumeTriggerButton
              volume={masterVolume}
              muted={muted}
              open={activePanel === 'volume'}
              onToggle={() => togglePanel('volume')}
            />
          ) : <div className="somi-volume-inline">{volumeControls}</div>}
          timerSlot={
            <TimerTriggerButton
              timerMinutes={timerMinutes}
              remainingSeconds={remainingSeconds}
              isOpen={activePanel === 'timer'}
              isDesktop={activePlatform.isDesktop}
              sleepComputerOnEnd={sleepComputerOnEnd}
              accentColor={activeTrack.accent}
              onToggle={() => togglePanel('timer')}
            />
          }
          noiseSlot={
            <NoiseTriggerButton
              open={activePanel === 'noise'}
              noiseType={noiseType}
              onToggle={() => togglePanel('noise')}
            />
          }
        />
      </div>

      <ResponsiveOverlay
        id="somi-volume"
        open={isMobile && activePanel === 'volume'}
        onClose={() => closePanel('volume')}
        ariaLabel="主音量"
        placement="sheet"
        triggerSelector="#somi-volume-trigger, .somi-volume-inline input"
      >
        {volumeControls}
      </ResponsiveOverlay>
      <TimerPanel
        open={activePanel === 'timer'}
        placement={overlayPlacement}
        onClose={() => closePanel('timer')}
        timerMinutes={timerMinutes}
        onSelectTimer={selectTimer}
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
    </div>
  )
}

export default function App() {
  return <SomiApp />
}
