import { coilBurnFraction } from '../bedside/MosquitoCoil'
import { tonearmAngle } from '../bedside/Turntable'
import type { ActivePanel, AppStatus, NoiseType, TimerMinutes, TrackId } from '../types/somi'
import type { BookPhase, CoverPhase, CoverStir, RecordDragState, RevealState, TurnDirection, WorldState } from './contract'

export interface WorldInputs {
  island: WorldState['island']
  status: AppStatus
  reducedMotion: boolean
  pageHidden: boolean
  cover: { phase: CoverPhase; stir: CoverStir; pressed: boolean }
  claspLifted: boolean
  book: { sceneId: TrackId; phase: BookPhase; turn: TurnDirection }
  reveal: RevealState | null
  trackId: TrackId
  loadingProgress: number
  volume: number
  muted: boolean
  dropReady: boolean
  drag: RecordDragState | null
  timerMinutes: TimerMinutes
  remainingSeconds: number | null
  sleepComputer: boolean
  noiseType: NoiseType
  noiseLevel: number
  panel: ActivePanel
}

/** Everything the desk world draws, derived from SomiApp's state. Pure, so each object's look is testable here. */
export function deriveWorldState(inputs: WorldInputs): WorldState {
  const { status } = inputs
  const playing = status === 'playing' || status === 'zen'
  const completed = status === 'completed'
  const unlimited = inputs.timerMinutes === null
  return {
    status,
    // The one place that decides whose eyes are open, for the 3D friends and the portraits alike
    awake: inputs.island.mode === 'focus' && !completed,
    island: inputs.island,
    reducedMotion: inputs.reducedMotion,
    motion: inputs.pageHidden ? 'still' : 'live',
    cover: inputs.cover,
    clasp: { lifted: inputs.claspLifted },
    book: inputs.book,
    reveal: inputs.reveal,
    turntable: {
      trackId: inputs.trackId,
      armDeg: tonearmAngle(status, inputs.loadingProgress),
      spinning: playing,
      volume: inputs.volume,
      muted: inputs.muted,
      dropReady: inputs.dropReady,
    },
    crate: { activeTrackId: inputs.trackId, drag: inputs.drag },
    coil: {
      // The countdown resets once it ends, but the coil it burnt stays ash until the next session starts
      burnFraction: completed && !unlimited ? 1 : coilBurnFraction(inputs.timerMinutes, inputs.remainingSeconds),
      lit: playing && !unlimited,
      unlimited,
      sleepComputer: inputs.sleepComputer,
    },
    fan: {
      noiseType: inputs.noiseType,
      level: inputs.noiseLevel,
      running: inputs.noiseType !== 'off' && playing,
    },
    // The lamp goes out in Zen Mode: only the book's own glow is left
    lamp: { on: status !== 'zen' },
    panel: inputs.panel,
  }
}
