import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 10),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.03'],
    http_req_duration: ['p(95)<2000'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'

export default function () {
  const email = `asset.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const headers = { Authorization: `Bearer ${token}` }

  const wl = http.get(`${BASE_URL}/api/assets/watchlist`, { headers })
  check(wl, { 'watchlist 200': (r) => r.status === 200 })

  const aapl = http.get(`${BASE_URL}/api/assets/AAPL`, { headers })
  check(aapl, { 'aapl 200': (r) => r.status === 200 })

  const price = http.get(`${BASE_URL}/api/assets/AAPL/price`, { headers })
  check(price, { 'price 200': (r) => r.status === 200 })

  sleep(0.2)
}
