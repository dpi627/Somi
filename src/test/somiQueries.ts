import { screen } from '@testing-library/react'
import { FakeDeskWorld } from './fakes/fakeDeskWorld'

/** The record on the platter: the play / pause control. Its name says what a tap will do. */
export function getPlatter(): HTMLElement {
  return screen.getByRole('button', { name: /^(播放|暫停|正在準備) / })
}

/** A record sleeve in the crate, by its exact label ("月光潮汐 · Moon Tide"). */
export function getSleeve(label: string): HTMLElement {
  return screen.getByRole('button', { name: label })
}

/** The pop-up book, whose `data-status` drives the sleeper's eyes, breath and sleeping marks. */
export function getBook(): HTMLElement {
  const book = document.querySelector<HTMLElement>('.pc-book')
  if (!book) throw new Error('pop-up book not rendered')
  return book
}

/** The desk world SomiApp is drawing into (a FakeDeskWorld in tests): its `state` is what the 3D scene shows. */
export function getWorld(): FakeDeskWorld {
  return FakeDeskWorld.latest()
}
