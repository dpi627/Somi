import type { TrackId } from '../types/somi'
import type { IslandPrefs } from './preferences'

interface PortraitProps {
  id: TrackId | IslandPrefs['friend']
  /** `WorldState.awake`, so a portrait's eyes always match those of the friends in the book. */
  awake: boolean
  alt?: string
}

/** Both pictures stay loaded, so the eyes open and shut without a gap. */
export function Portrait({ id, awake, alt = '' }: PortraitProps) {
  return (
    <span className="portrait" data-awake={awake}>
      <img src={`./friends/${id}-asleep.png`} draggable={false} alt={alt} />
      <img src={`./friends/${id}-awake.png`} draggable={false} alt="" />
    </span>
  )
}
