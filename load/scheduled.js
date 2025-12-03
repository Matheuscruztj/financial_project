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
  const email = `sched.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const auth = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
  const headers = { Authorization: `Bearer ${token}` }

  const acc = http.post(`${BASE_URL}/api/accounts`, JSON.stringify({ type: 'checking', currency: 'BRL', balance: 800 }), auth)
  check(acc, { 'account 201': (r) => r.status === 201 })
  const accountId = acc.json('account._id') || acc.json('account.id') || acc.json('_id')

  const scheduledDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  const create = http.post(`${BASE_URL}/api/scheduled-transactions`, JSON.stringify({ accountId, type: 'deposit', amount: 123.45, description: 'k6 scheduled', scheduledDate }), auth)
  check(create, { 'scheduled 201': (r) => r.status === 201 })
  const stId = create.json('scheduledTransaction._id') || create.json('scheduledTransaction.id') || create.json('_id')

  const list = http.get(`${BASE_URL}/api/scheduled-transactions/account/${accountId}`, { headers })
  check(list, { 'scheduled list 200': (r) => r.status === 200 })

  const update = http.put(`${BASE_URL}/api/scheduled-transactions/${stId}`, JSON.stringify({ amount: 150.00 }), auth)
  check(update, { 'scheduled update 200': (r) => r.status === 200 })

  sleep(0.2)
}
