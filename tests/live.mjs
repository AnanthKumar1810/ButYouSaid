// Run against a deployment, or invoke the actual Worker with a local secret.
import assert from 'node:assert/strict'
import { handle } from '../worker/index.js'

const origin = process.argv[2] || 'https://worker.invalid'
const send = request => process.argv[2] ? fetch(request) : handle(request, process.env)
const health = await send(new Request(new URL('/api/health', origin)))
assert.equal(health.status, 200)
assert.equal((await health.json()).cloud, true, 'Gemini is not configured on the target')
const docs = ['Storage duration at least 6 months.', 'Storage duration at most 4 months.']
async function run(cloud) {
  const response = await send(new Request(new URL('/api/analyze', origin), {
    method:'POST', headers:{'content-type':'application/json','x-bys-cloud':cloud?'yes':'no'},
    body:JSON.stringify({docs})
  }))
  const data = await response.json()
  assert.equal(response.status, 200, data.error)
  return data
}
const baseline = await run(false)
assert.ok(!baseline.groups.some(g=>g.sources.length===2))
const result = await run(true)
assert.equal(result.mode, 'Gemini + local checks')
const group = result.groups.find(g=>g.sources.length===2)
assert.ok(group,'No independently checked AI match')
assert.ok(group.rows.every(r=>r.suggested && docs[r.source]===r.quote))
assert.equal(group.unit,'months')
assert.deepEqual(group.range,[6,4])
assert.equal(group.status,'No shared value')
console.log('PASS: live Gemini contributed two verified bounds absent in the local baseline.')
