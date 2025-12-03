import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<2000'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'

export function setup() {
  sleep(1)
}

export default function () {
  const email = `dash.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const headers = { Authorization: `Bearer ${token}` }

  const summary = http.get(`${BASE_URL}/api/dashboard/summary`, { headers })
  check(summary, { 'summary 200': (r) => r.status === 200 })

  const accounts = http.get(`${BASE_URL}/api/accounts`, { headers })
  check(accounts, { 'accounts 200': (r) => r.status === 200 })

  sleep(0.2)
}
