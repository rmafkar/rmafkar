import { readFile, writeFile, mkdir, rename } from 'node:fs/promises'
import { activity } from './activity.mjs'
const token = process.env.GITHUB_TOKEN
if (!token) {
  console.log(
    'No GITHUB_TOKEN. Keeping the existing data. GitHub Actions supplies the token automatically.',
  )
} else {
  const { username } = JSON.parse(await readFile('profile/config.json', 'utf8'))
  const data = await activity(username, async (payload) => {
    const response = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(30000),
      body: JSON.stringify(payload),
    })
    if (!response.ok) throw Error('GitHub API returned HTTP ' + response.status)
    return response.json()
  })
  await mkdir('profile/data', { recursive: true })
  await writeFile('profile/data/github.tmp', JSON.stringify(data, null, 2))
  await rename('profile/data/github.tmp', 'profile/data/github.json')
  console.log('Fetched public data for ' + username)
}
