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
  const email = `agg.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const auth = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
  const headers = { Authorization: `Bearer ${token}` }

  const acc = http.post(`${BASE_URL}/api/accounts`, JSON.stringify({ type: 'checking', currency: 'BRL', balance: 1200 }), auth)
  check(acc, { 'account 201': (r) => r.status === 201 })
  const accountId = acc.json('account._id') || acc.json('account.id') || acc.json('_id')

  http.post(`${BASE_URL}/api/transactions`, JSON.stringify({ type: 'deposit', accountId, amount: 300, description: 'agg deposit' }), auth)
  http.post(`${BASE_URL}/api/transactions`, JSON.stringify({ type: 'withdraw', accountId, amount: 100, description: 'agg withdraw' }), auth)

  const bal = http.get(`${BASE_URL}/api/aggregation/balance/${accountId}`, { headers })
  check(bal, { 'balance 200': (r) => r.status === 200 })

  const now = new Date()
  const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const end = now.toISOString()
  const stmt = http.get(`${BASE_URL}/api/aggregation/statement/${accountId}?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`, { headers })
  check(stmt, { 'statement 200': (r) => r.status === 200 })

  sleep(0.2)
}
