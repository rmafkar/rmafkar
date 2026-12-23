import sharp from 'sharp'
import { readFileSync } from 'node:fs'
import subsetFont from 'subset-font'
import * as symbols from 'simple-icons'

const icons = new Map(Object.values(symbols).map((i) => [i.slug, i.path]))
const shapes = {
  linkedin: 'M3 4h1M3.5 9v12M10 9v12M10 14c0-7 10-7 10 0v7',
  visualstudiocode: 'M3 6l2-1 15 13V6L5 19l-2-1L18 2l4 2v16l-4 2z',
  windows: 'M2 4L22 2v20L2 20ZM12 3v18M2 12h20',
}
const font = readFileSync(
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2',
)
export const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
export const many = (count, fn) => Array.from({ length: count }, (_, i) => fn(i)).join('')
export const rect = (x, y, w, h, c, r = 3) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
export const text = (x, y, s, v, c, a = 'start') =>
  `<text x="${x}" y="${y}" fill="${c}" text-anchor="${a}" font-size="${s}">${esc(v)}</text>`
export function icon(slug, x, y, size, c) {
  const path = icons.get(slug)
  if (!path && !shapes[slug]) throw Error('Unknown logo ' + slug)
  return `<g transform="translate(${x} ${y}) scale(${size / 24})"><path d="${path || shapes[slug]}" ${path ? 'fill="' + c + '"' : 'fill="none" stroke="' + c + '" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"'}/></g>`
}
export const group = (body, delay = 0, kind = 'pop') =>
  `<g class="${kind}" style="animation-delay:${delay}ms">${body}</g>`
export const themes = {
  dark: {
    bg: '#081423',
    edge: '#1e3851',
    fg: '#f5fbff',
    muted: '#a2bbd2',
    panel: '#10263d',
    hot: '#ea5563',
    sky: '#73ceff',
    grid: ['#132c44', '#164567', '#19659b', '#268ed0', '#4eb8fa', '#91ddff', '#e0f7ff'],
    lang: ['#60c7ff', '#287cb7', '#8fe1d6', '#d2e7f7', '#a79be6', '#71869c'],
  },
  light: {
    bg: '#f7fbff',
    edge: '#c3daed',
    fg: '#0d213b',
    muted: '#445f78',
    panel: '#e8f3fc',
    hot: '#b41a34',
    sky: '#036bac',
    grid: ['#e0edf8', '#b6dffc', '#79c5ff', '#379fe8', '#0a78c1', '#064c84', '#042641'],
    lang: ['#0672ad', '#70c1ed', '#198780', '#203e62', '#8669be', '#92a2b1'],
  },
}
export const arrow = (x, y, c) =>
  `<path d="M${x} ${y + 18}l18 -18m-16 0h16v16" stroke="${c}" stroke-width="3.6" stroke-linejoin="round" fill="none"/>`
export function heading(t, i, label, note = '', width = 1280) {
  return (
    rect(34, 29, 10, 10, t.sky, 2) +
    rect(47, 29, 10, 10, t.grid[2], 2) +
    rect(34, 42, 10, 10, t.grid[3], 2) +
    rect(47, 42, 10, 10, t.sky, 2) +
    text(74, 51, 29, label, t.fg) +
    text(width - 34, 49, 21, note, t.muted, 'end')
  )
}
const css = `
text{font-family:JB,monospace;font-weight:600}
@media (prefers-reduced-motion:no-preference){
.pop,.drop,.flip,.draw,.fade,.shine,.run,.load{animation:pop 12s ease-in-out infinite;transform-box:fill-box;transform-origin:center;animation-fill-mode:backwards}
.flip{animation-name:flip}.drop{animation-name:drop}.fade{animation-name:fade}.draw{animation-name:draw;transform-origin:top}.shine{animation-name:shine}.run{animation-name:run}.load{animation-name:load}
@keyframes pop{0%{opacity:0;transform:scale(.32)}4%{opacity:1;transform:scale(1.03)}6%,80%{opacity:1;transform:scale(1)}86%,100%{opacity:0;transform:scale(.32)}}
@keyframes drop{0%,86%,100%{opacity:0;transform:translateY(-14px)}5%,80%{opacity:1;transform:none}}
@keyframes fade{0%,86%,100%{opacity:0}6%,80%{opacity:1}}
@keyframes flip{0%,86%,100%{opacity:0;transform:scaleX(.02)}6%,80%{opacity:1;transform:scaleX(1)}}
@keyframes draw{0%,87%,100%{transform:scaleY(0)}15%,80%{transform:scaleY(1)}}
@keyframes shine{0%,8%,85%,100%{opacity:0}14%,79%{opacity:1}19%{filter:brightness(1.42)}26%{filter:brightness(1)}}
@keyframes run{0%,75%,100%{opacity:0}5%,61%{opacity:1}}
@keyframes load{0%,82%,100%{opacity:0}12%,70%{opacity:1}}
}
`
export async function svg(t, w, h, title, body) {
  const chars = [
    ...new Set([...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map((m) => m[1]).join('') + '&<>'),
  ]
    .sort()
    .join('')
  const face = await subsetFont(font, chars, { targetFormat: 'woff2' })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><title>${esc(title)}</title><style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${face.toString('base64')}) format('woff2');font-weight:600}${css}</style><rect x="1" y="1" width="${w - 2}" height="${h - 2}" rx="23" fill="${t.bg}" stroke="${t.edge}" stroke-width="2"/>${body}</svg>\n`
}
// Quantize luminance only. Ignore the cool grey studio backdrop of the original.
export async function pixels(cfg) {
  const { left, top, size } = cfg.crop
  const rgb = await sharp('profile/' + cfg.avatar)
    .extract({ left, top, width: size, height: size })
    .resize(40, 40)
    .removeAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer()
  return Array.from({ length: 1600 }, (_, i) => {
    const [r, g, b] = rgb.subarray(3 * i, 3 * i + 3),
      l = 0.26 * r + 0.63 * g + 0.11 * b
    if ((b > r + 14 && b > g + 5 && l > 88) || (i > 40 * 35 && l > 207)) return 0
    return 1 + [34, 60, 87, 112, 139, 175].filter((n) => l > n).length
  })
}
const letters = {
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0f10101010100f',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0f10101711110f',
  H: '1111111f111111',
  I: '1f04040404041f',
  J: '0702020212120c',
  K: '11121418141211',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11191513111111',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '1111111515150a',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  ' ': '00000000000000',
}
export function hero(t, cfg, photo, handle) {
  const dark = t === themes.dark
  const shades = dark
    ? ['#0d1b2d', '#142f4b', '#184970', '#276e9e', '#489bc9', '#7bcff7', '#d3f3ff']
    : ['#071e39', '#0c345e', '#115688', '#287fb8', '#5caadd', '#93d4ff', '#d6efff']
  let out = rect(29, 29, 362, 362, t.panel, 12)
  for (let y = 0; y < 40; y++) {
    out += group(
      many(40, (x) => {
        let shade = photo[40 * y + x]
        return rect(34 + x * 8.8, 34 + y * 8.8, 7.85, 7.85, shade ? shades[shade - 1] : t.grid[0], 1.6)
      }),
      y * 21,
      'fade',
    )
  }
  const name = cfg.shortName.toUpperCase()
  if (!/^[A-Z ]{1,8}$/.test(name)) throw Error('Use up to 8 letters in shortName')
  out += text(434, 73, 27, cfg.name, t.fg)
  const fontSize = Math.min(25, 380 / (0.6 * handle.length))
  const chipWidth = Math.ceil(0.6 * fontSize * handle.length) + 112
  const chipX = 1248 - chipWidth
  out +=
    rect(chipX, 33, chipWidth, 61, t.panel, 15) +
    icon('instagram', chipX + 18, 48, 31, t.sky) +
    text(chipX + 61, 72, fontSize, handle, t.sky) +
    arrow(1211, 54, t.sky)
  const cols = name.length * 6 - 1,
    step = Math.min(23, Math.floor(801 / cols)),
    start = 435,
    top = 185 - step * 3.5
  for (let x = 0; x < Math.floor(805 / step); x++) {
    let lit = ''
    for (let y = 0; y < 7; y++) {
      const n = (x * 51 + y * 31 + x * y * 93 + Math.floor((x * x) / 4)) % 29
      out += rect(start + x * step, top + y * step, step - 3, step - 3, t.grid[n < 6 ? 1 : 0], 3)
      if (
        x < cols &&
        x % 6 < 5 &&
        parseInt(letters[name[Math.floor(x / 6)]].slice(2 * y, 2 * y + 2), 16) & (16 >> (x % 6))
      ) {
        lit += rect(
          start + x * step,
          top + y * step,
          step - 3,
          step - 3,
          t.grid[y < 2 ? 6 : y < 5 ? 5 : 4],
          3,
        )
      }
    }
    if (lit) out += group(lit, x * 27, 'shine')
  }
  out +=
    text(434, 318, 35, cfg.role, t.fg) +
    rect(437, 352, 12, 12, t.hot, 2) +
    text(465, 368, 25, cfg.location, t.muted)
  return out
}
