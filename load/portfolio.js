import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 15),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<2000'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'

export default function () {
  const email = `pf.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const headers = { Authorization: `Bearer ${token}` }

  const summary = http.get(`${BASE_URL}/api/portfolio`, { headers })
  check(summary, { 'portfolio 200': (r) => r.status === 200 })

  const assets = http.get(`${BASE_URL}/api/portfolio/assets`, { headers })
  check(assets, { 'assets 200': (r) => r.status === 200 })

  const perf = http.get(`${BASE_URL}/api/portfolio/performance`, { headers })
  check(perf, { 'performance 200': (r) => r.status === 200 })

  const tx = http.get(`${BASE_URL}/api/portfolio/transactions`, { headers })
  check(tx, { 'portfolio tx 200': (r) => r.status === 200 })

  sleep(0.2)
}
