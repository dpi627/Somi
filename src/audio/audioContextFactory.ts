export interface AudioParamLike {
  value: number
  setValueAtTime(value: number, startTime: number): void
  linearRampToValueAtTime(value: number, endTime: number): void
  exponentialRampToValueAtTime(value: number, endTime: number): void
  setTargetAtTime(target: number, startTime: number, timeConstant: number): void
  cancelScheduledValues(cancelTime: number): void
}

export interface AudioNodeLike {
  connect(destination: AudioNodeLike | AudioParamLike): AudioNodeLike | void
  disconnect(): void
}

export interface GainNodeLike extends AudioNodeLike {
  readonly gain: AudioParamLike
}

export interface BiquadFilterNodeLike extends AudioNodeLike {
  type: BiquadFilterType
  readonly frequency: AudioParamLike
  readonly Q: AudioParamLike
  readonly gain: AudioParamLike
}

export interface DynamicsCompressorNodeLike extends AudioNodeLike {
  readonly threshold: AudioParamLike
  readonly knee: AudioParamLike
  readonly ratio: AudioParamLike
  readonly attack: AudioParamLike
  readonly release: AudioParamLike
}

export interface OscillatorNodeLike extends AudioNodeLike {
  type: OscillatorType
  readonly frequency: AudioParamLike
  readonly detune: AudioParamLike
  start(when?: number): void
  stop(when?: number): void
}

export interface AudioBufferLike {
  readonly numberOfChannels: number
  readonly length: number
  readonly sampleRate: number
  readonly duration: number
  getChannelData(channel: number): Float32Array
}

export interface AudioBufferSourceNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null
  loop: boolean
  loopStart: number
  loopEnd: number
  start(when?: number, offset?: number, duration?: number): void
  stop(when?: number): void
}

export interface ConvolverNodeLike extends AudioNodeLike {
  buffer: AudioBufferLike | null
  normalize: boolean
}

export interface StereoPannerNodeLike extends AudioNodeLike {
  readonly pan: AudioParamLike
}

export interface AudioContextLike {
  readonly currentTime: number
  readonly sampleRate: number
  readonly state: AudioContextState
  readonly destination: AudioNodeLike
  createGain(): GainNodeLike
  createBiquadFilter(): BiquadFilterNodeLike
  createDynamicsCompressor(): DynamicsCompressorNodeLike
  createOscillator(): OscillatorNodeLike
  createBuffer(numberOfChannels: number, length: number, sampleRate: number): AudioBufferLike
  createBufferSource(): AudioBufferSourceNodeLike
  createConvolver(): ConvolverNodeLike
  createStereoPanner(): StereoPannerNodeLike
  resume(): Promise<void>
  close(): Promise<void>
}

export type AudioContextFactory = () => AudioContextLike

export function createBrowserAudioContext(): AudioContextLike {
  const g = globalThis as typeof globalThis & {
    AudioContext?: typeof AudioContext
    webkitAudioContext?: typeof AudioContext
  }
  const AudioCtx = g.AudioContext ?? g.webkitAudioContext
  if (!AudioCtx) {
    throw new Error('Web Audio API is not available in this browser')
  }
  return new AudioCtx() as unknown as AudioContextLike
}
