import { memo, type CSSProperties } from 'react'

/** Deterministic scatter. No JS animation loop competes with Web Audio. */
export const Sky = memo(function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="sun" />
      <div className="clouds">
        {Array.from({ length: 7 }, (_, n) => (
          <div className={'cloud c' + n} key={n}>
            <i />
            <i />
            <i />
          </div>
        ))}
      </div>
      <div className="far-bank" />
      <div className="near-bank" />
      <div className="balloon">
        <i />
        <b />
      </div>
      <div className="sparks">
        {Array.from({ length: 39 }, (_, i) => (
          <i
            className={'spark s' + (i % 4)}
            key={i}
            style={
              {
                left: ((i * 41.15) % 99) + '%',
                top: ((7 + i * 31.85) % 90) + '%',
                animationDelay: -i * 0.63 + 's',
              } as CSSProperties
            }
          />
        ))}
      </div>
    </div>
  )
})
