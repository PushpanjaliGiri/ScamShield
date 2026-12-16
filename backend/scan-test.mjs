import assert from 'node:assert/strict'

const url = 'http://127.0.0.1:8091/api/scan'
const session = await fetch(new URL('/api/session', url))
const cookie = session.headers.get('set-cookie').split(';')[0]
const {token} = await session.json()
async function scan(category, content, status = 200) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {cookie, 'X-CSRF-TOKEN': token, 'Content-Type': 'application/json'},
    body: JSON.stringify({category, content})
  })
  assert.equal(response.status, status)
  if (status === 200) return response.json()
}

for (const [category, text, score] of [
  ['message', 'Meeting tomorrow at noon', 0],
  ['message', 'Never share your OTP', 0],
  ['message', 'URGENT urgent urgent', 20],
  ['message', 'You won a prize', 40],
  ['message', 'Share your OTP immediately', 95],
  ['url', 'https://example.org/news', 0],
  ['url', 'http://192.0.2.1/verify-account', 100],
  ['url', 'https://bit.ly/example', 45],
  ['job', 'No interview. Pay a registration fee', 95],
  ['payment', 'Scan this QR code to receive a refund', 85],
  ['message', 'URGENT! Claim your prize and send your OTP', 100]
]) {
  const result = await scan(category, text)
  console.log(category, text, result.score, result.level)
  assert.equal(result.score, score)
  assert.equal(result.level, score >= 67 ? 'High' : score >= 33 ? 'Medium' : 'Low')
  assert.equal(result.signs.length > 0, score > 0)
  assert.ok(result.recommendations.length)
}
for (const input of ['', '   ', null, 'x'.repeat(5001)]) await scan('message', input, 400)
await scan('other', 'hello', 400)
console.log('16 checks passed')
