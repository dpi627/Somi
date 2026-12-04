import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  AudioParamLike,
  BiquadFilterNodeLike,
  ConvolverNodeLike,
  DynamicsCompressorNodeLike,
  GainNodeLike,
  OscillatorNodeLike,
  StereoPannerNodeLike,
} from '../../audio/audioContextFactory'

export interface ScheduledParamEvent {
  type: 'set' | 'linearRamp' | 'exponentialRamp' | 'setTarget' | 'cancel'
  value?: number
  time: number
  timeConstant?: number
}

export class FakeAudioParam implements AudioParamLike {
  private _value: number
  readonly events: ScheduledParamEvent[] = []
  private readonly getCurrentTime: () => number

  constructor(initialValue: number, getCurrentTime: () => number) {
    this._value = initialValue
    this.getCurrentTime = getCurrentTime
  }

  get value(): number {
    return this.evaluateAt(this.getCurrentTime())
  }

  set value(val: number) {
    this._value = val
  }

  setValueAtTime(value: number, startTime: number): void {
    this.events.push({ type: 'set', value, time: startTime })
    if (startTime <= this.getCurrentTime()) {
      this._value = value
    }
  }

  linearRampToValueAtTime(value: number, endTime: number): void {
    this.events.push({ type: 'linearRamp', value, time: endTime })
  }

  exponentialRampToValueAtTime(value: number, endTime: number): void {
    this.events.push({ type: 'exponentialRamp', value, time: endTime })
  }

  setTargetAtTime(target: number, startTime: number, timeConstant: number): void {
    this.events.push({ type: 'setTarget', value: target, time: startTime, timeConstant })
  }

  cancelScheduledValues(cancelTime: number): void {
    this.events.push({ type: 'cancel', time: cancelTime })
  }

  evaluateAt(targetTime: number): number {
    let val = this._value
    let lastTime = 0

    // Recompute active timeline respecting cancelScheduledValues sequentially
    const active: ScheduledParamEvent[] = []
    for (const ev of this.events) {
      if (ev.type === 'cancel') {
        while (active.length > 0 && active[active.length - 1].time >= ev.time) {
          active.pop()
        }
      } else {
        active.push(ev)
      }
    }

    for (const ev of active) {
      if (ev.type === 'set') {
        if (targetTime >= ev.time) {
          val = ev.value ?? val
          lastTime = ev.time
        }
      } else if (ev.type === 'linearRamp') {
        const end = ev.value ?? val
        if (targetTime >= ev.time) {
          val = end
          lastTime = ev.time
        } else if (targetTime > lastTime && ev.time > lastTime) {
          const t = (targetTime - lastTime) / (ev.time - lastTime)
          val = val + (end - val) * t
          lastTime = targetTime
        }
      } else if (ev.type === 'exponentialRamp') {
        const end = ev.value ?? val
        if (targetTime >= ev.time) {
          val = end
          lastTime = ev.time
        } else if (targetTime > lastTime && ev.time > lastTime && val > 0 && end > 0) {
          const t = (targetTime - lastTime) / (ev.time - lastTime)
          val = val * Math.pow(end / val, t)
          lastTime = targetTime
        }
      } else if (ev.type === 'setTarget') {
        const target = ev.value ?? val
        const tc = ev.timeConstant ?? 0.05
        if (targetTime >= ev.time && tc > 0) {
          val = target + (val - target) * Math.exp(-(targetTime - ev.time) / tc)
          lastTime = targetTime
        }
      }
    }

    return val
  }
}

export class FakeAudioNode implements AudioNodeLike {
  readonly connectedTo: Array<AudioNodeLike | AudioParamLike> = []
  disconnected = false

  connect(destination: AudioNodeLike | AudioParamLike): AudioNodeLike | void {
    this.connectedTo.push(destination)
    if ('connect' in destination) {
      return destination
    }
  }

  disconnect(): void {
    this.disconnected = true
  }
}

export class FakeGainNode extends FakeAudioNode implements GainNodeLike {
  readonly gain: FakeAudioParam

  constructor(getCurrentTime: () => number) {
    super()
    this.gain = new FakeAudioParam(1, getCurrentTime)
  }
}

export class FakeBiquadFilterNode extends FakeAudioNode implements BiquadFilterNodeLike {
  type: BiquadFilterType = 'lowpass'
  readonly frequency: FakeAudioParam
  readonly Q: FakeAudioParam
  readonly gain: FakeAudioParam

  constructor(getCurrentTime: () => number) {
    super()
    this.frequency = new FakeAudioParam(350, getCurrentTime)
    this.Q = new FakeAudioParam(1, getCurrentTime)
    this.gain = new FakeAudioParam(0, getCurrentTime)
  }
}

export class FakeDynamicsCompressorNode
  extends FakeAudioNode
  implements DynamicsCompressorNodeLike
{
  readonly threshold: FakeAudioParam
  readonly knee: FakeAudioParam
  readonly ratio: FakeAudioParam
  readonly attack: FakeAudioParam
  readonly release: FakeAudioParam

  constructor(getCurrentTime: () => number) {
    super()
    this.threshold = new FakeAudioParam(-24, getCurrentTime)
    this.knee = new FakeAudioParam(30, getCurrentTime)
    this.ratio = new FakeAudioParam(12, getCurrentTime)
    this.attack = new FakeAudioParam(0.003, getCurrentTime)
    this.release = new FakeAudioParam(0.25, getCurrentTime)
  }
}

export class FakeOscillatorNode extends FakeAudioNode implements OscillatorNodeLike {
  type: OscillatorType = 'sine'
  readonly frequency: FakeAudioParam
  readonly detune: FakeAudioParam
  startedAt: number | null = null
  stoppedAt: number | null = null

  constructor(getCurrentTime: () => number) {
    super()
    this.frequency = new FakeAudioParam(440, getCurrentTime)
    this.detune = new FakeAudioParam(0, getCurrentTime)
  }

  start(when = 0): void {
    this.startedAt = when
  }

  stop(when = 0): void {
    this.stoppedAt = when
  }
}

export class FakeAudioBuffer implements AudioBufferLike {
  readonly numberOfChannels: number
  readonly length: number
  readonly sampleRate: number
  readonly duration: number
  private readonly channels: Float32Array[]

  constructor(numberOfChannels: number, length: number, sampleRate: number) {
    this.numberOfChannels = numberOfChannels
    this.length = length
    this.sampleRate = sampleRate
    this.duration = length / sampleRate
    this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }

  getChannelData(channel: number): Float32Array {
    return this.channels[channel]
  }
}

export class FakeAudioBufferSourceNode
  extends FakeAudioNode
  implements AudioBufferSourceNodeLike
{
  buffer: AudioBufferLike | null = null
  loop = false
  loopStart = 0
  loopEnd = 0
  startedAt: number | null = null
  stoppedAt: number | null = null

  start(when = 0): void {
    this.startedAt = when
  }

  stop(when = 0): void {
    this.stoppedAt = when
  }
}

export class FakeConvolverNode extends FakeAudioNode implements ConvolverNodeLike {
  buffer: AudioBufferLike | null = null
  normalize = true
}

export class FakeStereoPannerNode extends FakeAudioNode implements StereoPannerNodeLike {
  readonly pan: FakeAudioParam

  constructor(getCurrentTime: () => number) {
    super()
    this.pan = new FakeAudioParam(0, getCurrentTime)
  }
}

export class FakeAudioContext implements AudioContextLike {
  currentTime = 0
  readonly sampleRate: number
  state: AudioContextState = 'suspended'
  readonly destination = new FakeAudioNode()

  readonly gainNodes: FakeGainNode[] = []
  readonly biquadFilters: FakeBiquadFilterNode[] = []
  readonly compressors: FakeDynamicsCompressorNode[] = []
  readonly oscillators: FakeOscillatorNode[] = []
  readonly bufferSources: FakeAudioBufferSourceNode[] = []
  readonly buffers: FakeAudioBuffer[] = []
  readonly convolvers: FakeConvolverNode[] = []
  readonly panners: FakeStereoPannerNode[] = []

  resumeCount = 0
  closeCount = 0

  constructor(sampleRate = 16000) {
    this.sampleRate = sampleRate
  }

  advanceTime(seconds: number): void {
    this.currentTime += seconds
  }

  createGain(): FakeGainNode {
    const node = new FakeGainNode(() => this.currentTime)
    this.gainNodes.push(node)
    return node
  }

  createBiquadFilter(): FakeBiquadFilterNode {
    const node = new FakeBiquadFilterNode(() => this.currentTime)
    this.biquadFilters.push(node)
    return node
  }

  createDynamicsCompressor(): FakeDynamicsCompressorNode {
    const node = new FakeDynamicsCompressorNode(() => this.currentTime)
    this.compressors.push(node)
    return node
  }

  createOscillator(): FakeOscillatorNode {
    const node = new FakeOscillatorNode(() => this.currentTime)
    this.oscillators.push(node)
    return node
  }

  createBuffer(numberOfChannels: number, length: number, sampleRate: number): FakeAudioBuffer {
    const buffer = new FakeAudioBuffer(numberOfChannels, length, sampleRate)
    this.buffers.push(buffer)
    return buffer
  }

  createBufferSource(): FakeAudioBufferSourceNode {
    const node = new FakeAudioBufferSourceNode()
    this.bufferSources.push(node)
    return node
  }

  createConvolver(): FakeConvolverNode {
    const node = new FakeConvolverNode()
    this.convolvers.push(node)
    return node
  }

  createStereoPanner(): FakeStereoPannerNode {
    const node = new FakeStereoPannerNode(() => this.currentTime)
    this.panners.push(node)
    return node
  }

  async resume(): Promise<void> {
    this.resumeCount += 1
    this.state = 'running'
  }

  async close(): Promise<void> {
    this.closeCount += 1
    this.state = 'closed'
  }
}
