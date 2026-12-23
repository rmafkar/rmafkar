import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calendar, splitLanguages, activity } from './activity.mjs'

test('streak rolls over New Year and allows an unfinished day', () => {
  const data = { asOf: '2026-01-02', days: { '2025-12-31': 1, '2026-01-01': 4 } }
  const a = calendar(data)
  assert.deepEqual([a.days.length, a.current, a.best, a.total], [365, 2, 2, 5])
  assert.equal(a.days[a.start].date, '2025-12-31')
  assert.equal(calendar({ ...data, asOf: '2026-01-03' }).current, 0)
  assert.equal(calendar({ ...data, days: {} }).best, 0)
})
test('100 squares even with rounding and a long tail', () => {
  for (const bytes of [
    { a: 1, b: 1, c: 1 },
    { a: 7, b: 2, c: 2, d: 2, e: 1, f: 1, g: 1 },
  ]) {
    const parts = splitLanguages(bytes)
    assert.equal(
      parts.reduce((sum, x) => sum + x.p, 0),
      100,
    )
    assert.ok(parts.length <= 6)
  }
  assert.deepEqual(splitLanguages({}), [])
})
test('public repo totals across pages', async () => {
  const a = await activity('demo', async ({ variables: { after } }) => ({
    data: {
      user: {
        followers: { totalCount: 2 },
        contributionsCollection: {
          totalCommitContributions: 5,
          totalPullRequestContributions: 2,
          totalIssueContributions: 1,
          contributionCalendar: {
            weeks: [{ contributionDays: [{ date: '2026-01-01', contributionCount: 8 }] }],
          },
        },
        repositories: {
          pageInfo: { hasNextPage: !after, endCursor: 'next' },
          nodes: [{ stargazerCount: 2, languages: { edges: [{ size: 14, node: { name: 'PHP' } }] } }],
        },
      },
    },
  }))
  assert.deepEqual(a.counts, [5, 2, 1, 4, 2])
  assert.equal(a.languages.PHP, 28)
  await assert.rejects(
    activity('demo', async () => ({ errors: [{ message: 'API error' }] })),
    /API error/,
  )
})
