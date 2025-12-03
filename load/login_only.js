import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 20),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<6000'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'
const USERS_COUNT = Number(__ENV.USERS || __ENV.VUS || 20)

export function setup() {
  const users = []
  const stamp = Date.now()
  for (let i = 0; i < USERS_COUNT; i++) {
    const email = `loginonly.${stamp}.${i}@example.com`
    const password = 'Password123!'
    users.push({ email, password })
    const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
    check(reg, { 'register ok/exists': (r) => r.status === 201 || r.status === 200 || r.status === 409 })
    sleep(0.01)
  }
  return { users }
}

export default function (data) {
  const idx = (__VU - 1) % data.users.length
  const { email, password } = data.users[idx]
  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  sleep(0.1)
}
