const shapes = {
  moon: (
    <>
      <path fill="currentColor" d="M16 20A9 9 0 0 1 9 3a9 9 0 0 0 12 12q-1 3-5 5Z" />
      <path d="M17 3v6M14 6h6" />
    </>
  ),
  work: (
    <>
      <rect x="3" y="4" width="18" height="13" rx="2" />
      <path d="M2 20h20M9 9l-2 2 2 2m6-4 2 2-2 2" />
    </>
  ),
  settings: (
    <>
      <path d="M10 2h4l.7 2.4 2 .95 2.41-.6 2.12 3.74-1.75 1.84v3.34l1.75 1.84-2.12 3.74-2.41-.6-2 .95L14 22h-4l-.7-2.4-2-.95-2.41.6-2.12-3.74 1.75-1.84v-3.34L2.77 8.49l2.12-3.74 2.41.6 2-.95Z" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  star: (
    <path
      d="m12 2 3.2 6.25L22 9.4l-4.93 4.9 1.11 6.85L12 18l-6.18 3.15 1.11-6.85L2 9.4l6.8-1.15Z"
      fill="#ffcf41"
      stroke="#e89634"
    />
  ),
  play: <path fill="currentColor" d="M6 4q0-2 2-1l13 8q1 1 0 2L8 21q-2 1-2-1Z" />,
  pause: <path strokeWidth="5" d="M8 5v14M16 5v14" />,
  stop: <rect x="6" y="6" width="12" height="12" fill="currentColor" rx="2" />,
  prev: <path d="M5 5v14m13-13L8 12l10 6Z" fill="currentColor" strokeWidth="3" />,
  next: <path d="M19 5v14M6 6l10 6-10 6Z" fill="currentColor" strokeWidth="3" />,
  mix: <path d="M3 10v4m4.5-9v14M12 3v18m4.5-14v10m4.5-7v4" strokeWidth="2.75" />,
  timer: (
    <>
      <circle cx="12" cy="13" r="8.4" />
      <path d="M12 9v4l3 2M10 2h4m5 4 1.5-1.5" />
    </>
  ),
  volume: (
    <>
      <path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor" />
      <path d="M16 8q3 4 0 8m3-11q5 7 0 14" />
    </>
  ),
  mute: (
    <>
      <path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor" />
      <path d="m16 10 5 5m-5 0 5-5" />
    </>
  ),
  book: <path d="M12 7Q9 4 2 5v14q7-1 10 2 3-3 10-2V5q-7-1-10 2v14" />,
  music: (
    <>
      <path d="M9 18V5l11-2v13M9 8l11-2" />
      <ellipse cx="6" cy="18" rx="3" ry="2.5" fill="currentColor" />
      <ellipse cx="17" cy="16" rx="3" ry="2.5" fill="currentColor" />
    </>
  ),
}

export function Icon({ name }: { name: keyof typeof shapes }) {
  return (
    <svg
      className={'icon icon-' + name}
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {shapes[name]}
    </svg>
  )
}
