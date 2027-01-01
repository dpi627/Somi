// Single source for the home-screen icon and browser tab. The ear and cheek
// pairs mirror the sleeping Taiwanese black bear on the first story page.
const head = 'M256 113 C383 113 464 190 464 287 C464 395 366 444 256 444 C146 444 48 395 48 287 C48 190 129 113 256 113Z'
const note = 'M251 107 V45 Q251 28 269 29 C291 31 309 53 330 57 C344 60 344 78 330 85 C313 94 293 87 279 79 V133 C279 161 248 178 221 171 C199 165 194 140 208 123 Q222 106 251 107Z'

function ear(x) {
  return `<circle cx="${x}" cy="160" r="74" fill="url(#fur)"/>
    <circle cx="${x}" cy="160" r="43" fill="url(#ear)"/>`
}

function cheek(x, side) {
  return `<g transform="translate(${x} 262) scale(${side} 1)">
      <ellipse cx="-42" cy="56" rx="35" ry="22" transform="rotate(13 -42 56)" fill="url(#coral)"/>
      <ellipse cy="-67" rx="26" ry="13" transform="rotate(-12 0 -67)" fill="url(#brow)"/>
      <ellipse rx="48" ry="47" fill="url(#cocoa)"/>
      <path d="M-29 -6 Q-4 23 27 -3" fill="none" stroke="#241822" stroke-width="16" stroke-linecap="round"/>
    </g>`
}

export function somiIcon({ safeScale = 1, corner = 0 } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="mint" cx=".36" cy=".16" r=".88">
      <stop stop-color="#8ee7bd"/><stop offset=".82" stop-color="#35b89a"/><stop offset="1" stop-color="#20a087"/>
    </radialGradient>
    <radialGradient id="fur" cx=".38" cy=".23" r=".81">
      <stop stop-color="#615962"/><stop offset=".52" stop-color="#423d4b"/><stop offset=".88" stop-color="#2b2633"/><stop offset="1" stop-color="#47313a"/>
    </radialGradient>
    <linearGradient id="rim" x2=".08" y2=".2">
      <stop stop-color="#fff0c6" stop-opacity=".55"/><stop offset="1" stop-color="#fff0c6" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="ear" cx=".46" cy=".69" r=".68">
      <stop stop-color="#ffba80"/><stop offset=".72" stop-color="#d48763"/><stop offset="1" stop-color="#965340"/>
    </radialGradient>
    <linearGradient id="brow" x2="0" y2="1">
      <stop stop-color="#ffbd7c"/><stop offset="1" stop-color="#ce8055"/>
    </linearGradient>
    <linearGradient id="cocoa" x2="0" y2="1">
      <stop stop-color="#df9568"/><stop offset="1" stop-color="#9e5949"/>
    </linearGradient>
    <linearGradient id="coral" x2="0" y2="1">
      <stop stop-color="#ffae8b"/><stop offset="1" stop-color="#fb705e"/>
    </linearGradient>
    <radialGradient id="vanilla" cx=".38" cy=".23" r=".78">
      <stop stop-color="#fff9d9"/><stop offset=".62" stop-color="#ffe1ae"/><stop offset="1" stop-color="#d69869"/>
    </radialGradient>
    <radialGradient id="nose" cx=".33" cy=".16" r=".8">
      <stop stop-color="#61404a"/><stop offset=".8" stop-color="#2e1c26"/><stop offset="1" stop-color="#231322"/>
    </radialGradient>
    <linearGradient id="gold" x2=".35" y2="1">
      <stop stop-color="#fff39b"/><stop offset=".65" stop-color="#ffd04d"/><stop offset="1" stop-color="#ffa532"/>
    </linearGradient>
    <filter id="soft" x="-.3" y="-.4" width="1.6" height="1.8"><feGaussianBlur stdDeviation="7"/></filter>
    <g id="shape"><circle cx="117" cy="160" r="74"/><circle cx="395" cy="160" r="74"/><path d="${head}"/><path d="${note}"/></g>
  </defs>
  <rect width="512" height="512" rx="${512 * corner}" fill="url(#mint)"/>
  <g transform="translate(256 256) scale(${safeScale}) translate(-256 -246)">
    <use href="#shape" y="15" fill="#086855" stroke="#086855" stroke-width="20" filter="url(#soft)" opacity=".6"/>
    <use href="#shape" fill="#fff4d6" stroke="#fff4d6" stroke-width="19" stroke-linejoin="round"/>
    ${ear(117)}
    ${ear(395)}
    <path d="${head}" fill="url(#fur)"/>
    <path d="${head}" fill="url(#rim)"/>
    ${cheek(155, 1)}
    ${cheek(357, -1)}
    <ellipse cx="256" cy="334" rx="78" ry="60" fill="#221728" filter="url(#soft)" opacity=".72"/>
    <ellipse cx="256" cy="323" rx="78" ry="60" fill="url(#vanilla)"/>
    <path d="M232 343 Q244 351 256 340 Q268 351 280 343" fill="none" stroke="#31202c" stroke-width="10" stroke-linecap="round"/>
    <ellipse cx="256" cy="307" rx="29" ry="21" fill="url(#nose)"/>
    <path d="${note}" transform="translate(1 8)" fill="#bb651f"/>
    <path d="${note}" fill="url(#gold)"/>
    <path d="M213 137 Q220 120 241 119" fill="none" stroke="#fff8b3" stroke-width="8" stroke-linecap="round"/>
  </g>
</svg>
`
}
