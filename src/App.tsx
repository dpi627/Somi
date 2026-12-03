import gsap from 'gsap'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMediaSessionBridge } from './audio/mediaSessionBridge'
import type { SoundEngine } from './audio/soundEngine'
import { WebAudioSoundEngine } from './audio/webAudioSoundEngine'
import { AboutModal } from './components/AboutModal'
import { BreathingOrb } from './components/BreathingOrb'
import { ControlDock } from './components/ControlDock'
import { FramelessHeader } from './components/FramelessHeader'
import { NoisePanel, NoiseTriggerButton } from './components/NoisePanel'
import { TimerPanel, TimerTriggerButton } from './components/TimerPanel'
import { TrackSwipeDots, TrackSwitcher } from './components/TrackSwitcher'
import { VolumeControl } from './components/VolumeControl'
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
    return () => {
      if (!soundEngine && ownedEngineRef.current) {
        ownedEngineRef.current.dispose()
        ownedEngineRef.current = null
      }
    }
  }, [soundEngine])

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

  const captionText = isPlaying
    ? `${activeTrack.title} · ${activeTrack.subtitle}`
    : ORB_HINTS[status]

  return (
    <div
      ref={rootRef}
      data-theme-track={trackId}
      data-active-panel={activePanel}
      data-desktop-shell={activePlatform.isDesktop ? 'true' : 'false'}
      data-reduced-motion={reducedMotion ? 'true' : 'false'}
      className="relative flex flex-col justify-between w-full h-dvh min-h-dvh overflow-hidden bg-[#080A0F] text-[rgba(220,224,234,0.85)] select-none pt-safe"
    >
      {/* Ambient Radial Aura */}
      <div
        ref={auraRef}
        data-testid="ambient-aura"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        {TRACKS.map((track) => (
          <div
            key={track.id}
            data-aura-layer=""
            data-track-layer={track.id}
            className="absolute w-[560px] h-[560px] rounded-full"
            style={{
              background: `radial-gradient(circle at 50% 50%, ${hexToRgba(track.accent, 0.14)} 0%, ${hexToRgba(track.auraSecondary, 0.07)} 40%, rgba(8, 10, 15, 0) 72%)`,
            }}
          />
        ))}
      </div>

      {/* Top Header with 36px reserved desktop drag space */}
      <header
        className={`relative z-10 md:z-30 w-full flex flex-col transition-opacity ${isDimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
        style={{ opacity: isDimmed ? 0.12 : 1 }}
      >
        <div data-entrance-group="" className="w-full flex flex-col">
          <div
            data-testid="top-breathing-space"
            className="w-full h-9 min-h-[36px] shrink-0"
          >
            <FramelessHeader platform={activePlatform} />
          </div>
          <div className="px-6 md:px-9 flex flex-col gap-1.5">
            <div className="flex items-center justify-between min-h-[44px]">
              <span className="font-brand text-[18px] md:text-[20px] font-light tracking-[0.18em] text-[rgba(220,224,234,0.85)]">
                {BRAND_NAME}
              </span>
              <button
                type="button"
                data-about-trigger="true"
                onClick={() => togglePanel('about')}
                aria-label="關於 Somi"
                aria-expanded={activePanel === 'about'}
                aria-haspopup="dialog"
                className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center opacity-35 hover:opacity-75 focus-visible:opacity-90 transition-opacity cursor-pointer text-[rgba(220,224,234,0.85)] hover:bg-[rgba(220,224,234,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="w-[18px] h-[18px]"
                >
                  <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.4" />
                  <path
                    d="M10 9.25v4.25"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <circle cx="10" cy="6.5" r="0.85" fill="currentColor" />
                </svg>
              </button>
            </div>
            <p className="text-[14px] md:text-[15px] font-light leading-[1.65] tracking-[0.04em] text-[rgba(220,224,234,0.52)]">
              {greeting}
            </p>
          </div>
        </div>
      </header>

      {/* Central Breathing Orb */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 -mt-4 md:mt-0">
        <div data-entrance-group="" className="flex flex-col items-center">
          <BreathingOrb
            status={status}
            trackId={trackId}
            trackLabel={`${activeTrack.title} · ${activeTrack.subtitle}`}
            reducedMotion={reducedMotion}
            onToggle={handleToggleOrb}
            onSwipePrev={() => cycleTrack(-1)}
            onSwipeNext={() => cycleTrack(1)}
          />
          <TrackSwipeDots activeTrackId={trackId} dimmed={isDimmed} />
          {!isPlaying && status !== 'completed' && (
            <p
              aria-hidden="true"
              className={`md:hidden mt-3 text-[13px] font-normal tracking-[0.04em] text-[rgba(220,224,234,0.52)] transition-opacity ${isDimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
              style={{ opacity: isDimmed ? 0.12 : 1 }}
            >
              {activeTrack.title} · {activeTrack.subtitle}
            </p>
          )}
          {status === 'completed' ? (
            <div aria-live="polite" className="mt-6 flex flex-col items-center gap-1.5 text-center">
              <p className="text-[14px] md:text-[15px] font-light leading-6 tracking-[0.06em] text-[rgba(220,224,234,0.85)]">
                {GOODNIGHT_COPY.title}
              </p>
              <p className="text-[12px] font-light leading-5 tracking-[0.04em] text-[rgba(220,224,234,0.52)]">
                {GOODNIGHT_COPY.subtitle}
              </p>
            </div>
          ) : (
            <p
              aria-live="polite"
              className={`${isPlaying ? 'mt-4 md:mt-6' : 'mt-2 md:mt-6'} text-[12px] font-light leading-5 tracking-[0.04em] text-[rgba(220,224,234,0.52)] transition-opacity ${isDimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
              style={{ opacity: isDimmed ? 0.12 : 1 }}
            >
              {captionText}
            </p>
          )}
        </div>
      </main>

      {/* Bottom Floating Control Dock */}
      <ControlDock
        dimmed={isDimmed}
        trackSlot={
          <TrackSwitcher activeTrackId={trackId} onSelectTrack={handleSelectTrack} />
        }
        volumeSlot={
          <VolumeControl
            volume={masterVolume}
            muted={muted}
            accentColor={activeTrack.accent}
            onVolumeChange={handleVolumeChange}
            onToggleMute={handleToggleMute}
          />
        }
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
            accentColor={activeTrack.accent}
            onToggle={() => togglePanel('noise')}
          />
        }
        overlaySlot={
          <>
            <TimerPanel
              open={activePanel === 'timer'}
              onClose={() => closePanel('timer')}
              timerMinutes={timerMinutes}
              onSelectTimer={selectTimer}
              isDesktop={activePlatform.isDesktop}
              sleepComputerOnEnd={sleepComputerOnEnd}
              onToggleSleepComputer={toggleSleepComputerOnEnd}
              accentColor={activeTrack.accent}
            />
            <NoisePanel
              open={activePanel === 'noise'}
              noiseType={noiseType}
              noiseLevel={noiseLevel}
              accentColor={activeTrack.accent}
              onClose={() => closePanel('noise')}
              onNoiseTypeChange={handleNoiseTypeChange}
              onNoiseLevelChange={handleNoiseLevelChange}
            />
          </>
        }
      />

      <AboutModal
        open={activePanel === 'about'}
        accentColor={activeTrack.accent}
        onClose={() => closePanel('about')}
      />
    </div>
  )
}

export default function App() {
  return <SomiApp />
}
