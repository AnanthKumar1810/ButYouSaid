import { mkdir, writeFile } from 'node:fs/promises'
import { handle } from '../worker/index.js'
import assert from 'node:assert/strict'
import health from '../api/health.js'
import analyze from '../api/analyze.js'

const origin = 'https://build.invalid'
const html = await (await handle(new Request(origin))).text()
assert.ok(html.includes('id="compare"'))
const status = await health.fetch(new Request(origin + '/api/health'))
assert.equal((await status.json()).ok, true)
const result = await analyze.fetch(new Request(origin + '/api/analyze', {
  method: 'POST', headers: {'Content-Type':'application/json'},
  body: JSON.stringify({docs:['Each team must have at least 5 members.', 'Teams may have at most 3 participants.']})
}))
assert.equal(result.status, 200)
assert.deepEqual((await result.json()).groups[0].range, [5, 3])
await mkdir('dist', {recursive: true})
await writeFile('dist/index.html', html)
console.log('Verified the page, health endpoint and team conflict.')
