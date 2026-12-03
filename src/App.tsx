import { useEffect, useRef, useState } from 'react'
import { useMediaSessionBridge } from './audio/mediaSessionBridge'
import type { SoundEngine } from './audio/soundEngine'
import { WebAudioSoundEngine } from './audio/webAudioSoundEngine'
import { BreathingOrb } from './components/BreathingOrb'
import { ControlDock } from './components/ControlDock'
import { NoisePanel, NoiseTriggerButton } from './components/NoisePanel'
import { TrackSwipeDots, TrackSwitcher } from './components/TrackSwitcher'
import { VolumeControl } from './components/VolumeControl'
import {
  BRAND_NAME,
  ORB_HINTS,
  TRACKS,
  TRACK_BY_ID,
  getGreetingForDate,
} from './data/copy'
import { createWebAdapter, type PlatformAdapter } from './platform/platformAdapter'
import {
  DEFAULT_PREFERENCES,
  type ActivePanel,
  type AppStatus,
  type NoiseType,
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

  const [status, setStatus] = useState<AppStatus>('idle')
  const [trackId, setTrackId] = useState<TrackId>(DEFAULT_PREFERENCES.trackId)
  const [masterVolume, setMasterVolume] = useState<number>(DEFAULT_PREFERENCES.masterVolume)
  const [muted, setMuted] = useState<boolean>(false)
  const [noiseType, setNoiseType] = useState<NoiseType>(DEFAULT_PREFERENCES.noiseType)
  const [noiseLevel, setNoiseLevel] = useState<number>(DEFAULT_PREFERENCES.noiseLevel)
  const [activePanel, setActivePanel] = useState<ActivePanel>(initialActivePanel)
  const [greeting, setGreeting] = useState<string>(() => getGreetingForDate(new Date()))

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setGreeting(getGreetingForDate(new Date()))
    }, 60_000)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [])

  useEffect(() => {
    const unsubscribe = engine.subscribe((event) => {
      if (event.type === 'loading') {
        setTrackId(event.trackId)
        setStatus('loading')
      } else if (event.type === 'playing') {
        setTrackId(event.trackId)
        setStatus('playing')
      } else if (event.type === 'paused' || event.type === 'error') {
        setStatus('idle')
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
  const isPlaying = status === 'playing' || status === 'zen'
  const isDimmed = status === 'zen'

  const handleSelectTrack = (nextId: TrackId) => {
    if (nextId === trackId) return
    setTrackId(nextId)
    if (isPlaying || status === 'loading') {
      void engine.switchTrack(nextId, { crossfadeSec: 1.5 })
    }
  }

  const cycleTrack = (direction: -1 | 1) => {
    const currentIndex = TRACKS.findIndex((track) => track.id === trackId)
    const safeIndex = currentIndex === -1 ? 0 : currentIndex
    const nextIndex = (safeIndex + direction + TRACKS.length) % TRACKS.length
    handleSelectTrack(TRACKS[nextIndex].id)
  }

  const handleToggleOrb = () => {
    if (isPlaying || status === 'loading') {
      void engine.pause({ fadeOutSec: 1.5 })
    } else {
      void engine.play(trackId, { fadeInSec: 1.5 })
    }
  }

  useMediaSessionBridge({
    track: activeTrack,
    isPlaying,
    onPlay: () => {
      if (!isPlaying && status !== 'loading') {
        void engine.play(trackId, { fadeInSec: 1.5 })
      }
    },
    onPause: () => {
      if (isPlaying || status === 'loading') {
        void engine.pause({ fadeOutSec: 1.5 })
      }
    },
    onPreviousTrack: () => cycleTrack(-1),
    onNextTrack: () => cycleTrack(1),
  })

  const handleVolumeChange = (nextVolume: number) => {
    setMasterVolume(nextVolume)
    engine.setMasterVolume(nextVolume)
    if (muted && nextVolume > 0) {
      setMuted(false)
      engine.setMuted(false)
    }
  }

  const handleToggleMute = () => {
    const nextMuted = !muted
    setMuted(nextMuted)
    engine.setMuted(nextMuted)
  }

  const handleToggleNoisePanel = () => {
    setActivePanel((current) => (current === 'noise' ? 'none' : 'noise'))
  }

  const handleCloseNoisePanel = () => {
    setActivePanel((current) => (current === 'noise' ? 'none' : current))
  }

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
      data-theme-track={trackId}
      data-active-panel={activePanel}
      data-desktop-shell={activePlatform.isDesktop ? 'true' : 'false'}
      className="relative flex flex-col justify-between w-full h-dvh min-h-dvh overflow-hidden bg-[#080A0F] text-[rgba(220,224,234,0.85)] select-none pt-safe"
    >
      {/* Ambient Radial Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        {TRACKS.map((track) => (
          <div
            key={track.id}
            className="absolute w-[560px] h-[560px] rounded-full transition-opacity duration-[1200ms] ease-in-out"
            style={{
              opacity: track.id === trackId ? 1 : 0,
              background: `radial-gradient(circle at 50% 50%, ${track.accent}24 0%, ${track.auraSecondary}12 40%, rgba(8, 10, 15, 0) 72%)`,
            }}
          />
        ))}
      </div>

      {/* Top Header with 36px reserved desktop drag space */}
      <header
        className="relative z-10 w-full px-6 md:px-9 pt-6 md:pt-9 flex flex-col gap-1.5 transition-opacity duration-700"
        style={{ opacity: isDimmed ? 0.12 : 1 }}
      >
        <div className="flex items-center justify-between min-h-[28px]">
          <span className="font-brand text-[18px] md:text-[20px] font-light tracking-[0.18em] text-[rgba(220,224,234,0.85)]">
            {BRAND_NAME}
          </span>
        </div>
        <p className="text-[14px] md:text-[15px] font-light leading-[1.65] tracking-[0.04em] text-[rgba(220,224,234,0.52)]">
          {greeting}
        </p>
      </header>

      {/* Central Breathing Orb */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 -mt-4 md:mt-0">
        <BreathingOrb
          status={status}
          accentColor={activeTrack.accent}
          auraSecondary={activeTrack.auraSecondary}
          trackLabel={`${activeTrack.title} · ${activeTrack.subtitle}`}
          onToggle={handleToggleOrb}
          onSwipePrev={() => cycleTrack(-1)}
          onSwipeNext={() => cycleTrack(1)}
        />
        <TrackSwipeDots activeTrackId={trackId} dimmed={isDimmed} />
        {!isPlaying && (
          <p
            aria-hidden="true"
            className="md:hidden mt-3 text-[13px] font-normal tracking-[0.04em] text-[rgba(220,224,234,0.68)] transition-opacity duration-700"
            style={{ opacity: isDimmed ? 0.12 : 1 }}
          >
            {activeTrack.title} · {activeTrack.subtitle}
          </p>
        )}
        <p
          aria-live="polite"
          className={`${isPlaying ? 'mt-4 md:mt-6' : 'mt-2 md:mt-6'} text-[12px] font-light leading-5 tracking-[0.04em] text-[rgba(220,224,234,0.52)] transition-opacity duration-700`}
          style={{ opacity: isDimmed ? 0.12 : 1 }}
        >
          {captionText}
        </p>
      </main>

      {/* Bottom Floating Control Dock */}
      <ControlDock
        activeTrackId={trackId}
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
        noiseSlot={
          <NoiseTriggerButton
            open={activePanel === 'noise'}
            noiseType={noiseType}
            accentColor={activeTrack.accent}
            onToggle={handleToggleNoisePanel}
          />
        }
        overlaySlot={
          <NoisePanel
            open={activePanel === 'noise'}
            noiseType={noiseType}
            noiseLevel={noiseLevel}
            accentColor={activeTrack.accent}
            onClose={handleCloseNoisePanel}
            onNoiseTypeChange={handleNoiseTypeChange}
            onNoiseLevelChange={handleNoiseLevelChange}
          />
        }
      />
    </div>
  )
}

export default function App() {
  return <SomiApp />
}
