import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SomiApp } from './App'
import { FakePlatformAdapter } from './test/fakes/fakePlatformAdapter'
import { FakeSoundEngine } from './test/fakes/fakeSoundEngine'
import { knobAngle } from './hooks/useRotaryKnob'
import { getPlatter, getWorld } from './test/somiQueries'

describe('SomiApp master volume & ambient noise controls', () => {
  it('renders a mute toggle and master volume slider that updates SoundEngine without pure white', () => {
    const soundEngine = new FakeSoundEngine()
    const platform = new FakePlatformAdapter(false)

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={platform} />,
    )

    const muteButton = screen.getByRole('button', { name: '靜音' })
    expect(muteButton).toHaveAttribute('aria-pressed', 'false')

    const volumeSlider = screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement
    expect(volumeSlider).toHaveAttribute('min', '0')
    expect(volumeSlider).toHaveAttribute('max', '100')
    expect(volumeSlider.value).toBe('65')
    expect(volumeSlider).toHaveAttribute('aria-valuetext', '65%')

    fireEvent.change(volumeSlider, { target: { value: '80' } })
    expect(volumeSlider.value).toBe('80')
    expect(soundEngine.masterVolume).toBeCloseTo(0.8, 4)
    expect(soundEngine.volumeHistory).toEqual([0.8])

    fireEvent.change(volumeSlider, { target: { value: '0' } })
    expect(soundEngine.masterVolume).toBe(0)

    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
  })

  it('toggles mute and restores previous master volume, and unmutes when raising volume while muted', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const muteButton = screen.getByRole('button', { name: '靜音' })
    const volumeSlider = screen.getByRole('slider', { name: '主音量' }) as HTMLInputElement

    fireEvent.change(volumeSlider, { target: { value: '80' } })
    expect(soundEngine.masterVolume).toBeCloseTo(0.8, 4)

    await user.click(muteButton)
    expect(muteButton).toHaveAttribute('aria-pressed', 'true')
    expect(soundEngine.muted).toBe(true)
    expect(soundEngine.masterVolume).toBeCloseTo(0.8, 4)

    await user.click(muteButton)
    expect(muteButton).toHaveAttribute('aria-pressed', 'false')
    expect(soundEngine.muted).toBe(false)
    expect(soundEngine.masterVolume).toBeCloseTo(0.8, 4)
    expect(volumeSlider.value).toBe('80')

    await user.click(muteButton)
    expect(soundEngine.muted).toBe(true)

    fireEvent.change(volumeSlider, { target: { value: '45' } })
    expect(muteButton).toHaveAttribute('aria-pressed', 'false')
    expect(soundEngine.muted).toBe(false)
    expect(soundEngine.masterVolume).toBeCloseTo(0.45, 4)
    expect(soundEngine.mutedHistory).toEqual([true, false, true, false])
  })

  it('turns the volume knob on the turntable by dragging up or right, with the cap following the value', () => {
    const soundEngine = new FakeSoundEngine()
    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    const knob = document.querySelector<HTMLElement>('.bt-knob')!
    // the desk world turns the knob's cap from the volume it is given
    const cap = () => knobAngle(getWorld().state.turntable.volume)
    expect(cap()).toBeCloseTo(40.5, 6) // 65% of a 270° sweep starting at -135°

    // dragging 32px up is a fifth of the knob's 160px travel: +20%
    fireEvent.pointerDown(knob, { isPrimary: true, clientX: 50, clientY: 300, pointerId: 1, button: 0 })
    expect(knob).toHaveAttribute('data-turning', 'true')
    fireEvent.pointerMove(knob, { clientX: 50, clientY: 268, pointerId: 1 })
    expect(soundEngine.masterVolume).toBeCloseTo(0.85, 4)
    // past the end stop it stays at 100%
    fireEvent.pointerMove(knob, { clientX: 150, clientY: 200, pointerId: 1 })
    expect(soundEngine.masterVolume).toBe(1)
    fireEvent.pointerUp(knob, { clientX: 150, clientY: 200, pointerId: 1 })
    expect(knob).not.toHaveAttribute('data-turning')
    expect(cap()).toBe(135)
    expect(screen.getByRole('slider', { name: '主音量' })).toHaveValue('100')

    // a new drag starts from where the knob was left; down and left turn it down
    fireEvent.pointerDown(knob, { isPrimary: true, clientX: 50, clientY: 300, pointerId: 2, button: 0 })
    fireEvent.pointerMove(knob, { clientX: 2, clientY: 340, pointerId: 2 })
    fireEvent.pointerUp(knob, { clientX: 2, clientY: 340, pointerId: 2 })
    expect(soundEngine.masterVolume).toBeCloseTo(0.45, 4)

    // moves of a pointer that never pressed the knob are ignored
    fireEvent.pointerMove(knob, { clientX: 400, clientY: 0, pointerId: 3 })
    expect(soundEngine.masterVolume).toBeCloseTo(0.45, 4)
  })

  it('opens NoisePanel on trigger click, closes via trigger toggle or outside click/Escape, and closes any other active panel', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp
        soundEngine={soundEngine}
        platform={new FakePlatformAdapter(false)}
        initialActivePanel="timer"
      />,
    )

    const rootShell = container.firstElementChild as HTMLElement
    expect(rootShell).toHaveAttribute('data-active-panel', 'timer')

    const trigger = screen.getByRole('button', { name: '柔和底噪微調' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()

    // Opening NoisePanel closes any previously open panel ('timer' -> 'noise')
    await user.click(trigger)
    expect(rootShell).toHaveAttribute('data-active-panel', 'noise')
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    const dialog = screen.getByRole('dialog', { name: '柔和底噪微調' })
    expect(dialog).toBeInTheDocument()
    expect(dialog).toHaveTextContent('柔和底噪微調')
    expect(dialog).toHaveTextContent('由主音量統一控制整體大小')

    // Clicking trigger again closes the panel
    await user.click(trigger)
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()

    // Re-open, then click overlay backdrop (outside) to close
    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()
    await user.click(screen.getByTestId('overlay-backdrop'))
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()

    // Re-open, then click outside page element (header brand) to close
    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()
    await user.click(screen.getByText('Somi'))
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()

    // Re-open, then press Escape to close
    await user.click(trigger)
    expect(screen.getByRole('dialog', { name: '柔和底噪微調' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(rootShell).toHaveAttribute('data-active-panel', 'none')
    expect(screen.queryByRole('dialog', { name: '柔和底噪微調' })).not.toBeInTheDocument()
  })

  it('switches noise modes, disables blend slider when off, updates indicator dot and SoundEngine.setNoise without standalone play', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    const { container } = render(
      <SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />,
    )

    expect(screen.queryByTestId('noise-active-indicator')).not.toBeInTheDocument()

    const trigger = screen.getByRole('button', { name: '柔和底噪微調' })
    await user.click(trigger)

    const offPill = screen.getByRole('button', { name: '關閉' })
    const pinkPill = screen.getByRole('button', { name: '粉紅噪音' })
    const brownPill = screen.getByRole('button', { name: '布朗噪音' })

    expect(offPill).toHaveAttribute('aria-pressed', 'true')
    expect(pinkPill).toHaveAttribute('aria-pressed', 'false')
    expect(brownPill).toHaveAttribute('aria-pressed', 'false')

    const blendSlider = screen.getByRole('slider', { name: '底噪疊加比例' }) as HTMLInputElement
    expect(blendSlider).toBeDisabled()
    expect(blendSlider.value).toBe('35')

    // Switch to Pink Noise while idle: enables slider, shows indicator dot, syncs engine without starting playback
    await user.click(pinkPill)
    expect(pinkPill).toHaveAttribute('aria-pressed', 'true')
    expect(offPill).toHaveAttribute('aria-pressed', 'false')
    expect(blendSlider).toBeEnabled()
    expect(screen.getByTestId('noise-active-indicator')).toBeInTheDocument()
    expect(soundEngine.noiseCalls).toEqual([{ type: 'pink', level: 0.35 }])
    expect(soundEngine.playCalls).toEqual([])

    // Adjust blend level to 70%
    fireEvent.change(blendSlider, { target: { value: '70' } })
    expect(blendSlider.value).toBe('70')
    expect(blendSlider).toHaveAttribute('aria-valuetext', '70%')
    expect(soundEngine.noiseType).toBe('pink')
    expect(soundEngine.noiseLevel).toBeCloseTo(0.7, 4)

    // Switch to Brown Noise: keeps blend level and indicator dot
    await user.click(brownPill)
    expect(brownPill).toHaveAttribute('aria-pressed', 'true')
    expect(pinkPill).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByTestId('noise-active-indicator')).toBeInTheDocument()
    expect(soundEngine.noiseType).toBe('brown')
    expect(soundEngine.noiseLevel).toBeCloseTo(0.7, 4)

    // Switch back to Off: disables blend slider and hides indicator dot
    await user.click(offPill)
    expect(offPill).toHaveAttribute('aria-pressed', 'true')
    expect(blendSlider).toBeDisabled()
    expect(screen.queryByTestId('noise-active-indicator')).not.toBeInTheDocument()
    expect(soundEngine.noiseType).toBe('off')
    expect(soundEngine.noiseCalls[soundEngine.noiseCalls.length - 1]).toEqual({
      type: 'off',
      level: 0.7,
    })
    expect(soundEngine.playCalls).toEqual([])

    expect(container.innerHTML.toLowerCase()).not.toContain('#ffffff')
  })

  it('plays ambient noise alongside main track playback and allows live blend updates without interrupting playback', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) })
    const soundEngine = new FakeSoundEngine()

    render(<SomiApp soundEngine={soundEngine} platform={new FakePlatformAdapter(false)} />)

    await user.click(getPlatter())
    expect(soundEngine.playCalls).toEqual([{ trackId: 'cloud-forest', fadeInSec: 1.5 }])

    await user.click(screen.getByRole('button', { name: '柔和底噪微調' }))
    await user.click(screen.getByRole('button', { name: '粉紅噪音' }))

    const blendSlider = screen.getByRole('slider', { name: '底噪疊加比例' })
    fireEvent.change(blendSlider, { target: { value: '50' } })

    expect(soundEngine.noiseType).toBe('pink')
    expect(soundEngine.noiseLevel).toBeCloseTo(0.5, 4)
    expect(soundEngine.pauseCalls).toEqual([])
  })
})
