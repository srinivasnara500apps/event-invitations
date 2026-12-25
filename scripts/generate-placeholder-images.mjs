#!/usr/bin/env node
/**
 * Generates the SAMPLE images in public/images/sample/.
 * They are original vector artwork standing in for real photographs; replace them by changing the
 * `src` values in the wedding data (local files or any CDN URL), no code changes needed.
 *
 *   node scripts/generate-placeholder-images.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'images', 'sample')
const W = 800
const H = 1000

const range = (n) => Array.from({ length: n }, (_, i) => i)
const circle = (cx, cy, r, attrs = '') => `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" ${attrs}/>`

function frame({ tag = 'Sample image', dark = true, bg, scene }) {
  const ink = dark ? '#f1e3bc' : '#6e1423'
  const pill = dark ? 'rgba(20,4,7,0.45)' : 'rgba(255,253,248,0.7)'
  const tagWidth = tag.length * 15 + 60
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
  <defs>
    ${bg}
    <radialGradient id="vignette" cx=".5" cy=".45" r=".75">
      <stop offset=".55" stop-color="#000" stop-opacity="0"/>
      <stop offset="1" stop-color="#000" stop-opacity="${dark ? 0.45 : 0.18}"/>
    </radialGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3dc9b"/><stop offset=".5" stop-color="#c99a45"/><stop offset="1" stop-color="#8a6224"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  ${scene}
  <rect width="${W}" height="${H}" fill="url(#vignette)"/>
  <rect x="28" y="28" width="${W - 56}" height="${H - 56}" rx="18" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".85"/>
  <rect x="40" y="40" width="${W - 80}" height="${H - 80}" rx="12" fill="none" stroke="url(#gold)" stroke-width="1" opacity=".5"/>
  <rect x="${(W - tagWidth) / 2}" y="62" width="${tagWidth}" height="40" rx="20" fill="${pill}"/>
  <text x="${W / 2}" y="89" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="19" letter-spacing="6" fill="${ink}">${tag.toUpperCase()}</text>
</svg>
`
}

const linear = (stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="bg" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`

/** Two interlaced marigold garlands (varamala exchange). */
function garlandsScene() {
  const ring = (cx, cy, r, offset) =>
    range(44)
      .map((i) => {
        const a = (i / 44) * Math.PI * 2
        const fill = (i + offset) % 2 ? '#f7c21b' : '#ee8a0b'
        return circle(cx + r * Math.cos(a), cy + r * Math.sin(a), 15, `fill="${fill}" stroke="#b4500a" stroke-width="1.5"`)
      })
      .join('')
  return `
  <path d="M170 760V400c0-130 105-230 230-300 125 70 230 170 230 300v360" fill="none" stroke="url(#gold)" stroke-width="5" opacity=".7"/>
  <path d="M200 760V410c0-115 90-205 200-268 110 63 200 153 200 268v350" fill="none" stroke="url(#gold)" stroke-width="2" opacity=".5"/>
  ${ring(330, 470, 120, 0)}
  ${ring(470, 470, 120, 1)}
  ${circle(400, 470, 10, 'fill="#fff6dc"')}`
}

/** Lotus in bloom with a jasmine string, for the bride. */
function lotusScene() {
  const petal = (angle, len, width, fill) =>
    `<path d="M0 0C${width} ${-len * 0.4} ${width * 0.7} ${-len * 0.85} 0 ${-len}C${-width * 0.7} ${-len * 0.85} ${-width} ${-len * 0.4} 0 0z" transform="translate(400 600) rotate(${angle})" fill="${fill}" stroke="#7a1828" stroke-width="2"/>`
  const outer = [-80, -55, 55, 80].map((a) => petal(a, 230, 70, '#e79aa6')).join('')
  const middle = [-35, -15, 15, 35].map((a) => petal(a, 270, 70, '#f2b8c1')).join('')
  const jasmine = range(16)
    .map((i) => circle(150 + i * 33, 230 + Math.sin(i / 2.4) * 26, 11, 'fill="#fffaf0" stroke="#d9c9a3" stroke-width="1.5"'))
    .join('')
  return `${outer}${middle}${petal(0, 300, 75, '#fbd3d9')}
  <path d="M240 640c60 30 260 30 320 0" fill="none" stroke="#3a6420" stroke-width="10" stroke-linecap="round"/>
  ${jasmine}`
}

/** Purna kumbham (kalash with coconut and mango leaves), for the groom. */
function kalashScene() {
  const leaves = [-60, -35, -12, 12, 35, 60]
    .map(
      (a) =>
        `<path d="M0 0C22 -40 22 -95 0 -150C-22 -95 -22 -40 0 0z" transform="translate(400 420) rotate(${a})" fill="#4d7a2f" stroke="#2f5219" stroke-width="2"/>`,
    )
    .join('')
  return `${leaves}
  <ellipse cx="400" cy="360" rx="70" ry="85" fill="#8a5a2b" stroke="#5c3a17" stroke-width="3"/>
  <path d="M345 330c30-20 80-20 110 0" fill="none" stroke="#c49a6c" stroke-width="4"/>
  <path d="M310 450h180c50 50 60 190-20 250H330c-80-60-70-200-20-250z" fill="url(#gold)" stroke="#6b4915" stroke-width="3"/>
  <rect x="330" y="420" width="140" height="34" rx="8" fill="url(#gold)" stroke="#6b4915" stroke-width="3"/>
  <path d="M300 560h200" stroke="#8b1e2f" stroke-width="10"/>
  ${range(7).map((i) => circle(325 + i * 25, 560, 5, 'fill="#f3dc9b"')).join('')}
  ${circle(400, 620, 22, 'fill="#b3121f"')}`
}

/** Araku valley: layered coffee hills under a morning sun. */
function arakuScene() {
  const hill = (y, amp, color, phase) => {
    const pts = range(9).map((i) => `${i * 100} ${y + Math.sin(i * 0.9 + phase) * amp}`)
    return `<path d="M0 ${H}L${pts.join('L')}L${W} ${H}z" fill="${color}"/>`
  }
  return `${circle(560, 330, 90, 'fill="#fff2c2" opacity=".95"')}
  ${hill(470, 40, '#a9c48a', 0)}${hill(560, 45, '#7aa35a', 1.3)}${hill(660, 50, '#4d7a2f', 2.1)}${hill(770, 40, '#2f5219', 3)}
  <rect y="500" width="${W}" height="60" fill="#fff" opacity=".25"/>`
}

/** Visakhapatnam shore at sunrise with a fishing boat. */
function vizagScene() {
  const waves = range(6)
    .map((i) => `<path d="M60 ${600 + i * 45}q50-18 100 0t100 0t100 0t100 0t100 0t100 0t100 0" fill="none" stroke="#fff" stroke-opacity="${0.5 - i * 0.06}" stroke-width="3"/>`)
    .join('')
  return `${circle(400, 520, 110, 'fill="#ffd27a"')}
  <rect y="520" width="${W}" height="${H - 520}" fill="#1f5f7a"/>
  <rect y="520" width="${W}" height="${H - 520}" fill="#ffb347" opacity=".25"/>
  ${waves}
  <path d="M470 600h150l-25 30H495z" fill="#3b2416"/><path d="M540 600V500l45 95z" fill="#f4ead5"/>`
}

/** Gandikota canyon with the Pennar river bend. */
function gandikotaScene() {
  return `${circle(220, 280, 70, 'fill="#ffe1a8"')}
  <path d="M0 420L120 400L200 460L330 430L420 500L560 470L680 520L800 500V1000H0z" fill="#c0582a"/>
  <path d="M0 540L150 520L260 580L380 560L470 620L620 600L800 640V1000H0z" fill="#9c3f1c"/>
  <path d="M0 680L180 660L300 720L460 700L580 760L800 740V1000H0z" fill="#6e2a12"/>
  <path d="M330 1000C360 900 520 860 470 780C430 720 560 700 600 650" fill="none" stroke="#5aa3b8" stroke-width="34" stroke-linecap="round" opacity=".85"/>`
}

/** Two gold rings on velvet, for the engagement. */
function ringsScene() {
  return `<ellipse cx="350" cy="480" rx="120" ry="125" fill="none" stroke="url(#gold)" stroke-width="22"/>
  <ellipse cx="470" cy="480" rx="120" ry="125" fill="none" stroke="url(#gold)" stroke-width="22"/>
  <path d="M440 345l30-35 30 35-30 25z" fill="#fdf6ff" stroke="#c9b8e8" stroke-width="3"/>
  ${range(5).map((i) => circle(180 + i * 110, 230 + (i % 2) * 40, 4, 'fill="#fff4c8" opacity=".8"')).join('')}`
}

/** A row of lit diyas, for family. */
function diyasScene() {
  const diya = (x, s) => `<g transform="translate(${x} 560) scale(${s})">
      ${circle(0, -70, 70, 'fill="#ffb347" opacity=".18"')}
      <path d="M0-120c26 30 30 55 0 85-30-30-26-55 0-85z" fill="#ffd25a"/>
      <path d="M0-95c12 15 13 28 0 45-13-17-12-30 0-45z" fill="#fffbe6"/>
      <path d="M-90-30c15 50 165 50 180 0-30-14-150-14-180 0z" fill="url(#gold)" stroke="#6b4915" stroke-width="3"/>
      <path d="M-30 10h60l14 30h-88z" fill="url(#gold)"/>
    </g>`
  return [140, 270, 400, 530, 660].map((x, i) => diya(x, [0.75, 0.9, 1.1, 0.9, 0.75][i])).join('')
}

/** A chukkala muggu (dot rangoli), drawn every morning at Telugu doorsteps. */
function mugguScene() {
  const dots = range(7)
    .flatMap((r) => range(7).map((c) => circle(220 + c * 60, 300 + r * 60, 5, 'fill="#f4ead5"')))
    .join('')
  const loops = range(6)
    .flatMap((r) =>
      range(6).map(
        (c) =>
          `<path d="M${250 + c * 60} ${300 + r * 60}q30 30 0 60q-30-30 0-60z" fill="none" stroke="#f6b21b" stroke-width="3"/>`,
      ),
    )
    .join('')
  return `${dots}${loops}
  <circle cx="400" cy="480" r="215" fill="none" stroke="#f4ead5" stroke-width="3" stroke-dasharray="4 10"/>`
}

/** Soft portrait silhouette used until real photographs are added. */
function portraitScene({ bride }) {
  const hair = bride
    ? `<path d="M310 330c0-90 50-140 90-140s90 50 90 140c0 30-8 60-20 80-4-60-30-110-70-110s-66 50-70 110c-12-20-20-50-20-80z" fill="#3b2416"/>
       <path d="M480 360c40 120 40 260 0 380" fill="none" stroke="#3b2416" stroke-width="26" stroke-linecap="round"/>
       ${range(8).map((i) => circle(488 + Math.sin(i) * 6, 420 + i * 40, 9, 'fill="#fffaf0"')).join('')}
       ${circle(400, 246, 9, 'fill="#e4c989"')}`
    : `<path d="M318 320c0-80 40-122 82-122s82 42 82 122c-10-40-40-62-82-62s-72 22-82 62z" fill="#3b2416"/>`
  return `<path d="M200 900c10-170 90-260 200-260s190 90 200 260z" fill="${bride ? '#8b1e2f' : '#f4ead5'}"/>
  ${bride ? '<path d="M230 820c80-100 230-120 340-60" fill="none" stroke="#d4af5f" stroke-width="16"/>' : '<path d="M330 650l70 90 70-90" fill="none" stroke="#d4af5f" stroke-width="8"/>'}
  <rect x="365" y="520" width="70" height="140" rx="30" fill="#c08a5e"/>
  <ellipse cx="400" cy="400" rx="92" ry="118" fill="#c99a6e"/>
  ${hair}
  ${circle(400, 330, bride ? 6 : 5, `fill="${bride ? '#b3121f' : '#b3121f'}"`)}`
}

const images = {
  'couple-1': frame({
    bg: linear([[0, '#561019'], [0.6, '#8b1e2f'], [1, '#c96a2b']]),
    scene: garlandsScene(),
  }),
  'couple-2': frame({
    bg: linear([[0, '#2a060c'], [1, '#6e1423']]),
    scene: ringsScene(),
  }),
  'bride-1': frame({
    bg: linear([[0, '#fbe3e6'], [1, '#e9b7a3']]),
    dark: false,
    scene: lotusScene(),
  }),
  'groom-1': frame({
    bg: linear([[0, '#0f3b3a'], [1, '#2a5d4f']]),
    scene: kalashScene(),
  }),
  'prewedding-araku': frame({
    bg: linear([[0, '#fde8c4'], [0.5, '#f7c59f'], [1, '#d9e6c3']]),
    dark: false,
    scene: arakuScene(),
  }),
  'prewedding-vizag': frame({
    bg: linear([[0, '#2b2a5c'], [0.45, '#e86f51'], [0.6, '#ffb347']]),
    scene: vizagScene(),
  }),
  'prewedding-gandikota': frame({
    bg: linear([[0, '#f6c98e'], [1, '#e79a5b']]),
    scene: gandikotaScene(),
  }),
  'family-1': frame({
    bg: linear([[0, '#2a0f08'], [1, '#5a2a12']]),
    scene: diyasScene(),
  }),
  'family-2': frame({
    bg: linear([[0, '#6e1423'], [1, '#3d0a12']]),
    scene: mugguScene(),
  }),
  'groom-portrait': frame({
    bg: linear([[0, '#f8efd6'], [1, '#e4c989']]),
    dark: false,
    tag: 'Sample portrait',
    scene: portraitScene({ bride: false }),
  }),
  'bride-portrait': frame({
    bg: linear([[0, '#fbe3e6'], [1, '#e4c989']]),
    dark: false,
    tag: 'Sample portrait',
    scene: portraitScene({ bride: true }),
  }),
}

mkdirSync(OUT_DIR, { recursive: true })
for (const [name, svg] of Object.entries(images)) {
  writeFileSync(join(OUT_DIR, `${name}.svg`), svg)
}
console.log(`Wrote ${Object.keys(images).length} sample images to ${OUT_DIR}`)
