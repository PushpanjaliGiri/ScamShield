const onPages = location.hostname.endsWith('.github.io')
const find = selector => document.querySelector(selector)
const paths = {
  shield: 'M12 2L3 6v6q1 7 9 10 8-3 9-10V6Z M8 12l3 3 5-6',
  scan: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M2 12h20',
  message: 'M6 3h12q3 0 3 3v9q0 3-3 3H9l-6 4V6q0-3 3-3Z M8 9h8m-8 4h5',
  link: 'M10 13q-3-3 1-7l2-2a5 5 0 0 1 7 7l-2 2m-4-2q3 3-1 7l-2 2a5 5 0 0 1-7-7l2-2',
  case: 'M2 7h20v14H2ZM8 7V3h8v4M2 12q10 4 20 0M12 13v3',
  card: 'M2 5h20v14H2ZM2 10h20M6 15h4'
}
function icon(name) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[name] + '"/></svg>'
}

const categories = [
  ['Suspicious messages','message','Spot urgent requests in texts and emails.','Contact the sender through a known channel.'],
  ['Phishing URLs','link','Check links for common phishing language.','Visit the official site independently.'],
  ['Fake job offers','case','Look for upfront fees and unrealistic promises.','Check the vacancy on the employer’s careers page.'],
  ['Payment scams','card','Review unexpected requests for money.','Confirm the recipient before sending money.']
]

const logo = '<a class="logo" href="index.html">' + icon('shield') + 'Scam<em>Shield</em></a>'
const links = ['Home','Scan','Dashboard','History','About'].map(label => {
  const path = label === 'Home' ? 'index.html' : label.toLowerCase() + '.html'
  const active = (location.pathname.split('/').pop() || 'index.html') === path
  return `<a href="${path}" ${active ? 'aria-current="page"' : ''}>${label}</a>`
}).join('')

find('header').innerHTML = `<div class="bar">${logo}
  <button id="menu" aria-expanded="false" aria-controls="nav">Menu ☰</button>
  <nav id="nav">${links}<a href="login.html">Login</a><a class="btn" href="register.html">Register</a></nav></div>`
find('footer').innerHTML = `<div class="bar">${logo}<div class="row">${links}</div>© 2026 ScamShield</div>`
find('#menu').onclick = event => {
  event.currentTarget.setAttribute('aria-expanded', find('nav').classList.toggle('open'))
}
document.querySelectorAll('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon))

if (find('#features')) {
  find('#features').innerHTML = categories.map(([name, symbol, description], i) =>
    `<a class="panel feature" href="scan.html?category=${i}">
      <span>${icon(symbol)}</span><b>↗</b><h3>${name}</h3><p>${description}</p></a>`
  ).join('')
}

if (find('#scanner')) {
  let selected = Number(new URLSearchParams(location.search).get('category'))
  if (!categories[selected]) selected = 0
  const input = find('#content')
  const results = find('#results')
  if (onPages) results.textContent = 'Run ScamShield locally to analyze content and see results.'
  const initial = results.innerHTML
  const submit = find('#scanner .btn')
  let revision = 0
  function resetResult() {
    revision++
    submit.disabled = onPages
    input.setCustomValidity('')
    results.innerHTML = initial
    find('#score').textContent = '— / 100'
    find('#score').className = ''
  }
  function selectCategory(index) {
    selected = index
    find('#prompt').textContent = categories[index][0]
    input.placeholder = ['Paste a message…','Paste a URL…','Paste a job offer…','Paste a payment request…'][index]
    document.querySelectorAll('#categories button').forEach((button, i) =>
      button.setAttribute('aria-pressed', i === index))
    resetResult()
  }
  categories.forEach(([name, symbol], index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'panel'
    button.innerHTML = icon(symbol) + name
    button.onclick = () => selectCategory(index)
    find('#categories').append(button)
  })
  selectCategory(selected)
  input.oninput = resetResult
  find('#scanner').onreset = resetResult
  find('#scanner').onsubmit = async event => {
    event.preventDefault()
    if (onPages) return
    if (!input.value.trim()) {
      input.setCustomValidity('Enter content.')
      return input.reportValidity()
    }
    resetResult()
    const current = revision
    submit.disabled = true
    results.textContent = 'Analyzing content...'
    try {
      const result = await api.analyze({category: selected, content: input.value})
      if (current !== revision) return
      find('#score').className = result.level
      find('#score').textContent = result.score + ' / 100 - ' + result.level
      results.replaceChildren()
      function section(title, items) {
        const heading = document.createElement('h3')
        heading.textContent = title
        results.append(heading)
        for (const item of items) {
          const line = document.createElement('p')
          line.textContent = item
          results.append(line)
        }
      }
      section('Detected warning signs', result.signs.length ? result.signs : ['No rules matched. This does not guarantee safety.'])
      section('Safety recommendations', result.recommendations)
    } catch (error) {
      if (current !== revision) return
      results.textContent = error.message === 'invalid'
        ? 'Enter 1 to 5,000 characters of visible text.'
        : 'Scanner unavailable. Check that Spring Boot is running and try again.'
    } finally {
      if (current === revision) {
        submit.disabled = false
        results.parentElement.scrollIntoView({block:'start'})
      }
    }
  }
}

function dateLabel(scan) {
  return new Date(scan.date).toLocaleString('en-GB', {dateStyle:'medium', timeStyle:'short'})
}

function dashboard(scans) {
  find('#stats').innerHTML = ['Total','High','Medium','Low'].map(label => {
    const count = scans.filter(scan => label === 'Total' || scan.level === label).length
    return `<div class="panel">${label === 'Total' ? 'Total scans' : label + '-risk scans'}<strong class="${label}">${count}</strong></div>`
  }).join('')
  categories.forEach(([name], index) => {
    const count = scans.filter(scan => scan.category === index).length
    find('#chart').innerHTML += `<label>${name} · ${count}<progress value="${count}" max="${scans.length || 1}"></progress></label>`
  })
  if (!scans.length) find("#recent").textContent = "No scans saved yet."
  scans.slice(0,4).forEach(scan => {
    const risk = scan.level
    find('#recent').innerHTML += `<div class="activity"><div>${categories[scan.category][0]}<br>${dateLabel(scan)}</div><b class="${risk}">${risk} · ${Number(scan.score)}</b></div>`
  })
}

function historyTable(scans) {
  const category = find('#category')
  categories.forEach(([name], i) => category.add(new Option(name, i)))
  function render() {
    const body = find('tbody')
    body.replaceChildren()
    for (const scan of scans) {
      const risk = scan.level
      const values = [categories[scan.category][0], dateLabel(scan), scan.score, risk]
      if (category.value && category.value !== String(scan.category)) continue
      if (find('#risk').value && find('#risk').value !== risk) continue
      if (!values.join(' ').toLowerCase().includes(find('#search').value.trim().toLowerCase())) continue
      const row = body.insertRow()
      values.forEach(value => row.insertCell().textContent = value)
      row.lastChild.className = risk
    }
    find('#empty').hidden = body.rows.length > 0
  }
  find('.filters').oninput = render
  render()
}
async function loadAccount() {
  const privatePage = find('#stats') || find('table')
  try {
    const session = await api.session()
    if (session.signedIn) {
      find('nav a[href="register.html"]').remove()
      const logout = document.createElement('button')
      logout.className = 'btn'
      logout.textContent = 'Logout'
      logout.onclick = async () => {
        try {
          await api.logout()
          location.replace('index.html')
        } catch {
          alert('Logout failed. Please try again.')
        }
      }
      find('nav a[href="login.html"]').replaceWith(logout)
    }
    if (find('#saving')) {
      find('#saving').innerHTML = session.signedIn
        ? 'Results are saved to your account.'
        : '<a href="login.html">Login</a> to save your results. Guest scans are temporary.'
    }
    if (privatePage) {
      if (!session.signedIn) return location.replace('login.html')
      const scans = await api.history()
      if (find('#stats')) dashboard(scans)
      else historyTable(scans)
    }
  } catch (error) {
    if (error.status === 401) return location.replace('login.html')
    if (privatePage) find('main p').textContent = 'Could not load saved scans. Please reload.'
  }
}
if (onPages) {
  const notice = document.createElement('aside')
  notice.className = 'pages-notice'
  notice.innerHTML = `Scanning, accounts, dashboard and history require Spring Boot and MySQL running locally.
    <a href="https://github.com/PushpanjaliGiri/ScamShield#local-setup">Local setup instructions</a>`
  find('header').after(notice)
  document.querySelectorAll('#account input, #account button, #scanner textarea, #scanner .row button, .filters input, .filters select')
    .forEach(control => control.disabled = true)
  if (find('#account')) find('#account p').textContent = 'Account access is available only in the local app.'
  if (find('#stats') || find('table')) find('main p').textContent = 'Open the local app and sign in to view your saved scans.'
} else {
  loadAccount()
}
window.addEventListener('pageshow', event => {
  if (event.persisted) location.reload()
})

if (!onPages && find('#account')) {
  const password = find('#password')
  const confirmPassword = find('#confirm')
  find('#toggle').onclick = event => {
    const show = password.type === 'password'
    password.type = show ? 'text' : 'password'
    event.currentTarget.textContent = show ? 'Hide' : 'Show'
  }
  find('#account').oninput = () => {
    find('[role=status]').textContent = ''
    if (confirmPassword) confirmPassword.setCustomValidity(
      password.value === confirmPassword.value ? '' : 'Passwords must match.')
  }
  find('#account').onsubmit = async event => {
    event.preventDefault()
    const action = confirmPassword ? 'register' : 'login'
    const status = find('[role=status]')
    const fields = {email: find('#email').value.trim(), password: password.value}
    if (confirmPassword) fields.name = find('#full').value.trim()
    status.textContent = 'Please wait...'
    try {
      await api.account(action, fields)
      location.replace(confirmPassword ? 'login.html?registered=1' : 'dashboard.html')
    } catch (error) {
      const messages = {
        400: 'Check your name, email and password (8 characters minimum, 72 bytes maximum).',
        401: 'Incorrect email or password.',
        409: 'That email is already registered.'
      }
      status.textContent = messages[error.status] || 'Could not reach ScamShield. Please try again.'
    }
  }
  if (!confirmPassword && location.search === '?registered=1') {
    find('[role=status]').textContent = 'Account created. Please log in.'
  }
}
