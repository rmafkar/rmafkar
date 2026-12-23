const day = 86400000
export const dateKey = (ms) => new Date(ms).toISOString().slice(0, 10)
export const query = `query Profile($login:String!, $after:String, $start:DateTime!, $end:DateTime!){
  user(login:$login) {
    followers { totalCount }
    contributionsCollection(from:$start,to:$end) {
      totalCommitContributions totalPullRequestContributions totalIssueContributions
      contributionCalendar { weeks { contributionDays {date contributionCount} } }
    }
    repositories(first:50,after:$after,ownerAffiliations:[OWNER],privacy:PUBLIC,isFork:false) {
      pageInfo {hasNextPage endCursor}
      nodes { stargazerCount languages(first:100,orderBy:{field:SIZE,direction:DESC}) {
        edges {size node {name}}
      }}
    }
  }
}`

export async function activity(username, request, now = Date.now()) {
  // Use UTC calendar days to match GitHub's daily contribution buckets.
  const end = new Date(now).toISOString(),
    start = dateKey(now - 364 * day) + 'T00:00:00Z'
  const repos = [],
    languages = {}
  let after = null,
    user
  do {
    const result = await request({ query, variables: { login: username, after, start, end } })
    if (result.errors?.length || !result.data?.user)
      throw Error(result.errors?.[0]?.message ?? 'Profile unavailable')
    user = result.data.user
    const { nodes, pageInfo } = user.repositories
    repos.push(...nodes)
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null
  } while (after)
  for (const repo of repos)
    for (const { node, size } of repo.languages.edges) {
      languages[node.name] = (languages[node.name] ?? 0) + size
    }
  const c = user.contributionsCollection
  const days = Object.fromEntries(
    c.contributionCalendar.weeks.flatMap((w) =>
      w.contributionDays.map((d) => [d.date, d.contributionCount]),
    ),
  )
  if (!Object.keys(days).length) throw Error('Empty GitHub calendar')
  return {
    username,
    asOf: end.slice(0, 10),
    followers: user.followers.totalCount,
    counts: [
      c.totalCommitContributions,
      c.totalPullRequestContributions,
      c.totalIssueContributions,
      repos.reduce((s, r) => s + r.stargazerCount, 0),
      repos.length,
    ],
    languages,
    days,
  }
}

export function calendar(data) {
  const last = Date.parse(data.asOf)
  const days = Array.from({ length: 365 }, (_, i) => {
    const date = dateKey(last - (364 - i) * day)
    return { date, n: data.days[date] ?? 0 }
  })
  let run = 0,
    best = 0,
    stop = -1,
    current = 0,
    total = 0
  for (const [i, { n }] of days.entries()) {
    total += n
    run = n ? run + 1 : 0
    if (run >= best && run) {
      best = run
      stop = i
    }
    // A streak through yesterday stays active until the end of today.
    if (i === 363 || (i === 364 && n)) current = run
  }
  return { days, total, current, best, stop, start: stop - best + 1 }
}

// The largest-remainder method keeps the grid and percentages at exactly 100.
export function splitLanguages(bytes) {
  const groups = Object.entries(bytes)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  if (groups.length > 6) groups.push(['Other', groups.splice(5).reduce((s, [, n]) => s + n, 0)])
  const total = groups.reduce((s, [, n]) => s + n, 0)
  if (!total) return []
  const parts = groups.map(([name, n]) => ({
    name,
    p: Math.floor((n * 100) / total),
    rem: (n * 100) % total,
  }))
  const missing = 100 - parts.reduce((s, r) => s + r.p, 0)
  for (const p of [...parts].sort((a, b) => b.rem - a.rem).slice(0, missing)) p.p++
  return parts.filter((x) => x.p)
}

export function example() {
  const asOf = '2026-12-20',
    days = {}
  for (let i = 0; i < 365; i++) {
    const n = (i * i * 7 + i * 29 + 13) % 113
    days[dateKey(Date.parse(asOf) - i * day)] =
      i >= 31 && i < 44 ? 4 : i === 30 || i === 44 || n < 67 ? 0 : 1 + (n % 6)
  }
  return {
    sample: true,
    asOf,
    counts: [121, 9, 4, 7, 12],
    languages: { JavaScript: 35, PHP: 27, HTML: 21, CSS: 12, Kotlin: 5 },
    days,
  }
}
