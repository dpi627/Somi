import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createStage } from './stage'

// Keep the canvas and its events real. The fake renderer lets the test deliver an already queued frame.
const loop = vi.fn<(callback: ((now: number) => void) | null) => void>()
vi.mock('three', () => ({
  PCFShadowMap: 0,
  WebGLRenderer: class {
    domElement = document.createElement('canvas')
    shadowMap = {}
    setPixelRatio = vi.fn()
    getPixelRatio = () => 1
    setSize = vi.fn()
    setAnimationLoop = loop
    dispose = vi.fn()
  },
}))

beforeEach(() => {
  loop.mockClear()
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  )
})

describe('desk stage', () => {
  it('defers resize and draws no frames while hidden, then resumes without a time jump', () => {
    const container = document.createElement('div')
    const stage = createStage(container)
    const frame = vi.fn()
    const resize = vi.fn()
    stage.onResize(resize)
    stage.setFrame(null)
    expect(loop).not.toHaveBeenCalled()
    stage.setFrame(frame)
    stage.setFrame(frame)
    expect(loop).toHaveBeenCalledTimes(1)
    const queued = loop.mock.calls[0][0]!
    queued(100)
    queued(125)
    expect(frame.mock.calls).toEqual([[0], [0.025]])

    stage.setFrame(null)
    expect(loop).toHaveBeenLastCalledWith(null)
    Object.defineProperty(container, 'clientWidth', { value: 640 })
    window.dispatchEvent(new Event('resize'))
    queued(150)
    expect(resize).not.toHaveBeenCalled()
    expect(frame).toHaveBeenCalledTimes(2)

    stage.setFrame(frame)
    expect(resize).toHaveBeenCalledWith(640, 1)
    loop.mock.calls.at(-1)![0]!(9999)
    expect(frame).toHaveBeenLastCalledWith(0)
    stage.dispose()
    queued(10000)
    expect(frame).toHaveBeenCalledTimes(3)
  })

  it('stops on loss and never restarts the invalid renderer, even after the restore signal', () => {
    const stage = createStage(document.createElement('div'))
    const frame = vi.fn()
    const context = vi.fn()
    stage.onContext(context)
    stage.setFrame(frame)
    const lost = new Event('webglcontextlost', { cancelable: true })
    stage.canvas.dispatchEvent(lost)
    expect(lost.defaultPrevented).toBe(true)
    expect(stage.renderer.dispose).toHaveBeenCalledTimes(1)
    expect(stage.canvas.parentElement).not.toBeNull()
    expect(loop).toHaveBeenLastCalledWith(null)
    stage.setFrame(frame)
    stage.canvas.dispatchEvent(new Event('webglcontextrestored'))
    stage.setFrame(frame)
    expect(loop).toHaveBeenCalledTimes(2)
    loop.mock.calls[0][0]!(1000)
    expect(frame).not.toHaveBeenCalled()
    expect(context.mock.calls).toEqual([[true], [false]])
    stage.dispose()
    stage.canvas.dispatchEvent(lost)
    stage.canvas.dispatchEvent(new Event('webglcontextrestored'))
    expect(context).toHaveBeenCalledTimes(2)
    expect(stage.renderer.dispose).toHaveBeenCalledTimes(1)
    expect(stage.canvas.parentElement).toBeNull()
  })
})

it('bounds the drawing buffer for a 4K display', () => {
  const container = document.createElement('div')
  Object.defineProperty(container, 'clientWidth', { value: 3840 })
  Object.defineProperty(container, 'clientHeight', { value: 2160 })
  const stage = createStage(container)
  const ratio = vi.mocked(stage.renderer.setPixelRatio).mock.calls[0][0]
  expect(ratio).toBeGreaterThan(0)
  expect(ratio * ratio * 3840 * 2160).toBeLessThanOrEqual(1_400_001)
  stage.dispose()
})

describe('the area the book lies in', () => {
  const box = (width: number, height: number) => {
    const el = document.createElement('div')
    Object.defineProperties(el, { clientWidth: { value: width }, clientHeight: { value: height } })
    return el
  }

  it('sets the sharpness, since the sky around it costs next to nothing', () => {
    vi.stubGlobal('devicePixelRatio', 2)
    const stages = [createStage(box(1440, 900)), createStage(box(1440, 900), box(1440, 592))]
    const [whole, part] = stages.map((stage) => vi.mocked(stage.renderer.setPixelRatio).mock.calls[0][0])
    expect(part).toBeGreaterThan(whole)
    expect(part ** 2 * 1440 * 592).toBeLessThanOrEqual(1_400_001)
    for (const stage of stages) stage.dispose()
  })

  it('reports a move within an unchanged canvas without resizing the canvas', () => {
    const area = box(390, 463)
    const stage = createStage(box(390, 844), area)
    const moved = vi.fn()
    stage.onResize(moved)
    stage.setFrame(vi.fn())
    expect(moved).not.toHaveBeenCalled()
    area.getBoundingClientRect = () => new DOMRect(0, 40, 390, 463)
    window.dispatchEvent(new Event('resize'))
    expect(moved).toHaveBeenCalledExactlyOnceWith(390, 844)
    expect(stage.renderer.setSize).toHaveBeenCalledTimes(1)
    stage.dispose()
  })
})
