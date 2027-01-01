import type { TrackId } from '../../types/somi'

export type AnimalKey = 'bear' | 'frog' | 'dolphin' | 'magpie' | 'pangolin'

export const ANIMAL_KEY: Record<TrackId, AnimalKey> = {
  'cloud-forest': 'bear',
  'firefly-creek': 'frog',
  'moon-tide': 'dolphin',
  'bamboo-rain': 'magpie',
  'starry-paddies': 'pangolin',
}
