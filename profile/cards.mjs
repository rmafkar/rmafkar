import { createHash } from 'node:crypto'
import { arrow, heading, rect, text, group, many, icon, hero } from './graphics.mjs'
import { calendar, splitLanguages } from './activity.mjs'
const num = (n) => n.toLocaleString('en-US')
const label = (data, normal) => (data.sample ? 'Sample data' : normal)
function about(t, cfg) {
  let out = heading(t, 1, 'About me', 'git log --graph')
  out += group(rect(53, 107, 4, (cfg.about.length - 1) * 53, t.grid[3], 1), 0, 'draw')
  for (const [i, [message, date]] of cfg.about.entries()) {
    const hash = createHash('sha256').update(message).digest('hex').slice(0, 7)
    const y = 115 + i * 53,
      tag = i === 0 ? '(HEAD -> main)  ' : ''
    const size = Math.min(25, Math.floor(951 / (0.61 * (message.length + tag.length))))
    out += group(
      rect(45, y - 17, 20, 20, i ? t.sky : t.hot, 4) +
        text(84, y, 23, hash, t.sky) +
        text(215, y, size, tag, t.sky) +
        text(215 + tag.length * size * 0.6, y, size, message, t.fg) +
        text(1242, y, 22, date, t.muted, 'end'),
      160 + i * 330,
      'fade',
    )
  }
  return out
}
function stack(t, cfg) {
  return (
    heading(t, 2, 'Tech stack', 'Languages & tools') +
    cfg.stack
      .map(([slug, name], i) => {
        const x = 32 + (i % 8) * 153,
          y = 82 + Math.floor(i / 8) * 149
        return group(
          rect(x, y, 140, 136, t.panel, 13) +
            icon(slug, x + 43, y + 22, 54, t.sky) +
            text(x + 70, y + 111, Math.min(20, 210 / name.length), name, t.fg, 'middle'),
          i * 88,
          'flip',
        )
      })
      .join('')
  )
}
function stats(t, data) {
  const max = Math.max(1, ...data.counts)
  let out = heading(t, 3, 'GitHub stats', label(data, 'Public'), 630)
  const names = ['Commits', 'PRs', 'Issues', 'Stars', 'Repos']
  for (const [i, n] of data.counts.entries()) {
    const x = 78 + i * 118,
      amount = Math.ceil((10 * Math.log1p(n)) / Math.log1p(max))
    for (let j = 0; j < 10; j++) {
      const r = rect(
        x - 36,
        278 - j * 19,
        72,
        15,
        j < amount ? t.grid[2 + Math.floor(j * 0.34)] : t.grid[0],
        3,
      )
      out += j < amount ? group(r, j * 107 + i * 71, 'drop') : ''
    }
    out += group(
      text(x, 283 - amount * 19, 26, num(n), t.fg, 'middle'),
      220 + i * 80 + amount * 105,
      'fade',
    )
    out += text(x, 328, 22, names[i], t.muted, 'middle')
  }
  return out + text(315, 377, 18, 'Activity over 365 days  /  Total stars & repos', t.muted, 'middle')
}
function languages(t, data, parts) {
  let out = heading(t, 4, 'Languages', label(data, 'By code size'), 630)
  const colors = parts.flatMap(({ p }, i) => Array(p).fill(t.lang[i]))
  out += many(100, (i) =>
    group(
      rect(34 + (i % 10) * 26, 90 + Math.floor(i / 10) * 26, 22, 22, colors[i] || t.grid[0], 4),
      i * 15,
    ),
  )
  if (!parts.length) out += text(318, 220, 21, 'No code to count yet', t.muted)
  for (const [i, { name, p }] of parts.entries()) {
    const y = 227 + (i - (parts.length - 1) / 2) * 46
    out += group(
      rect(319, y - 16, 17, 17, t.lang[i], 4) +
        text(350, y, Math.min(22, (164 / name.length) * 1.62), name, t.fg) +
        text(594, y, 23, p + '%', t.sky, 'end'),
      i * 160,
      'fade',
    )
  }
  return out + text(315, 377, 18, '1 square = 1% of code in public repos', t.muted, 'middle')
}
const pretty = (date) =>
  new Date(date).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
function streak(t, data, cal) {
  const { days, best, current, start, stop, total } = cal
  let out = heading(
    t,
    5,
    'Contribution streak',
    label(data, pretty(days[0].date) + '  /  ' + pretty(data.asOf)),
  )
  const offset = new Date(days[0].date).getUTCDay()
  const maximum = Math.max(1, ...days.map((d) => d.n))
  let lastLabel = -80
  const columns = Array(53).fill('')
  days.forEach(({ date, n }, i) => {
    const k = offset + i,
      col = Math.floor(k / 7),
      row = k % 7,
      x = 39 + col * 16,
      y = 122 + row * 16
    if (date.endsWith('-01') && x - lastLabel >= 58 && x < 850) {
      out += text(x, 104, 18, pretty(date).split(' ')[1], t.muted)
      lastLabel = x
    }
    columns[col] += rect(x, y, 13, 13, t.grid[n ? Math.ceil((n / maximum) * 3) + 1 : 0], 2)
    if (i >= start && i <= stop)
      columns[col] += group(
        rect(x, y, 13, 13, t.grid[6], 2),
        1340 + Math.round(((i - start) * 1500) / best),
        'run',
      )
  })
  out += columns.map((s, i) => group(s, i * 19, 'fade')).join('')
  out +=
    rect(38, 261, 15, 15, t.grid[6], 3) +
    text(
      67,
      275,
      20,
      best
        ? 'Longest run   ' + pretty(days[start].date) + ' - ' + pretty(days[stop].date)
        : 'No streak in this period',
      t.muted,
    )
  out +=
    text(698, 275, 18, 'Less', t.muted) +
    many(5, (i) => rect(750 + 17 * i, 262, 13, 13, t.grid[i], 2)) +
    text(841, 275, 18, 'More', t.muted)
  out += rect(912, 83, 2, 202, t.edge, 1)
  for (const [i, [value, name]] of [
    [num(total), 'Contributions'],
    [current + 'd', 'Current streak'],
    [best + 'd', 'Longest streak'],
  ].entries()) {
    out += group(
      text(942, 122 + i * 70, 21, name, t.muted) +
        text(1240, 123 + i * 70, 30, value, i === 2 ? t.sky : t.fg, 'end'),
      i * 210,
      'fade',
    )
  }
  return out
}
const glyphs = {
  bag: ['0011100', '0100010', '1111111', '1101011', '1111111', '1111111', '0111110'],
  grid: ['1100111', '1100111', '0000111', '1110000', '1110111', '1110111', '1110111'],
  browser: ['1111111', '1000001', '1111111', '1000001', '1011001', '1000001', '1111111'],
  heart: ['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'],
}
function project(t, p) {
  const rows = glyphs[p.icon] || glyphs.grid
  let out = rows
    .map((row, y) =>
      many(row.length, (x) =>
        row[x] === '1' ? group(rect(32 + x * 7, 31 + y * 7, 6, 6, t.sky, 1), y * 97 + x * 52) : '',
      ),
    )
    .join('')
  out += text(103, 65, Math.min(30, 735 / p.repo.length), p.repo, t.fg) + arrow(574, 43, t.sky)
  const lines = ['']
  for (const word of p.description.split(' ')) {
    if (lines.at(-1).length + word.length > 40) lines.push('')
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + word
  }
  if (lines.length > 3) throw Error('Shorten the description of ' + p.repo)
  out += group(lines.map((line, i) => text(33, 122 + 32 * i, 23, line, t.muted)).join(''), 460, 'fade')
  out +=
    `<circle cx="41" cy="226" r="8" fill="${{ JavaScript: '#e1b93e', PHP: '#929cde', HTML: '#e86652' }[p.language] || t.sky}"/>` +
    text(61, 234, 22, p.language, t.fg)
  let x = 600
  for (const tag of [...p.tags].reverse()) {
    const w = tag.length * 12 + 30
    x -= w
    out += group(
      rect(x, 206, w, 40, t.panel, 9) + text(x + w / 2, 233, 20, tag, t.sky, 'middle'),
      790 + x,
      'fade',
    )
    x -= 10
  }
  return out
}
function footer(t) {
  return (
    text(34, 63, 25, '$ git push origin main', t.fg) +
    many(
      31,
      (i) =>
        rect(409 + i * 16, 47, 13, 15, t.grid[0], 2) +
        group(rect(409 + i * 16, 47, 13, 15, t.sky, 2), i * 50, 'run'),
    ) +
    group(text(1240, 63, 24, 'Everything up-to-date', t.sky, 'end'), 1650, 'load')
  )
}

export function cards(t, cfg, photo, data) {
  const cal = calendar(data),
    parts = splitLanguages(data.languages),
    note = data.sample ? 'Sample data. ' : ''
  const list = [],
    add = (name, width, height, title, content, href) =>
      list.push({ name, width, height, title, content, href })
  // The entire image is a single link. Keep the portfolio links just below it.
  const instagram = cfg.links.find(([slug]) => slug === 'instagram')?.[2]
  const handle = new URL(instagram).pathname.split('/').filter(Boolean)[0]
  if (!handle) throw Error('Set an Instagram profile URL in config.json')
  add(
    'header',
    1280,
    420,
    cfg.name + ' · ' + cfg.role + ' · ' + cfg.location + ' · Instagram: ' + handle,
    hero(t, cfg, photo, handle),
    instagram,
  )
  add(
    'about',
    1280,
    107 + 53 * cfg.about.length,
    cfg.about.map((r) => r.join(' ')).join('. '),
    about(t, cfg),
  )
  add(
    'stack',
    1280,
    100 + 149 * Math.ceil(cfg.stack.length / 8),
    cfg.stack.map((r) => r[1]).join(', '),
    stack(t, cfg),
  )
  add(
    'stats',
    630,
    410,
    note +
      data.counts
        .map((n, i) => n + ' ' + ['commits', 'pull requests', 'issues', 'stars', 'repositories'][i])
        .join(', '),
    stats(t, data),
  )
  add(
    'languages',
    630,
    410,
    note + 'Languages. ' + parts.map((l) => l.name + ' ' + l.p + '%').join(', '),
    languages(t, data, parts),
  )
  add(
    'streak',
    1280,
    318,
    note +
      cal.total +
      ' contributions, current streak ' +
      cal.current +
      ' days, longest ' +
      cal.best +
      ' days',
    streak(t, data, cal),
  )
  add(
    'projects',
    1280,
    82,
    'Selected projects',
    heading(t, 6, 'Selected projects', 'github.com/' + cfg.username),
  )
  for (const [i, p] of cfg.projects.entries())
    add(
      'repo-' + (i + 1),
      630,
      272,
      p.repo + '. ' + p.description + ' ' + p.language,
      project(t, p),
      'https://github.com/' + cfg.username + '/' + p.repo,
    )
  for (const [slug, name, url] of cfg.links) {
    const x = (296 - 50 - 15.6 * name.length) / 2
    add(
      'link-' + slug,
      296,
      92,
      name,
      group(icon(slug, x, 28, 36, t.sky) + text(x + 51, 55, 26, name, t.fg), 190, 'flip'),
      url,
    )
  }
  add('footer', 1280, 108, 'git push origin main. Everything up-to-date.', footer(t))
  return list
}
