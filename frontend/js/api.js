const categoryKeys = ['message', 'url', 'job', 'payment']

async function request(path, fields) {
  const options = {signal: AbortSignal.timeout(12000), cache: 'no-store'}
  if (fields) {
    const session = await request('session')
    const login = path === 'login'
    options.method = 'POST'
    options.headers = {'X-CSRF-TOKEN': session.token}
    options.body = login ? new URLSearchParams(fields) : JSON.stringify(fields)
    if (!login) options.headers['Content-Type'] = 'application/json'
  }
  const response = await fetch('/api/' + path, options)
  if (!response.ok) {
    const error = new Error(response.status === 400 ? 'invalid' : 'unavailable')
    error.status = response.status
    throw error
  }
  if (response.status === 200) return response.json()
}

const api = {
  session: () => request('session'),
  logout: () => request('logout', {}),
  account: (action, fields) => request(action, fields),
  analyze: ({category, content}) => request('scan', {category: categoryKeys[category], content}),
  async history() {
    const records = await request('history')
    return records.map(record => ({...record, category: categoryKeys.indexOf(record.category)}))
  }
}
