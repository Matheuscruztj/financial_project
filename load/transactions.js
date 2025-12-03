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

export function setup() { sleep(1) }

export default function () {
  const email = `tx.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const auth = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }

  const accA = http.post(`${BASE_URL}/api/accounts`, JSON.stringify({ type: 'checking', currency: 'BRL', balance: 1000 }), auth)
  check(accA, { 'account A created': (r) => r.status === 201 })
  const accountAId = accA.json('account._id') || accA.json('account.id') || accA.json('_id')

  const accB = http.post(`${BASE_URL}/api/accounts`, JSON.stringify({ type: 'checking', currency: 'BRL', balance: 100 }), auth)
  check(accB, { 'account B created': (r) => r.status === 201 })
  const accountBId = accB.json('account._id') || accB.json('account.id') || accB.json('_id')

  const dep = http.post(`${BASE_URL}/api/transactions`, JSON.stringify({ type: 'deposit', accountId: accountAId, amount: 200, description: 'k6 deposit' }), auth)
  check(dep, { 'deposit 201': (r) => r.status === 201 })

  const wdr = http.post(`${BASE_URL}/api/transactions`, JSON.stringify({ type: 'withdraw', accountId: accountAId, amount: 50, description: 'k6 withdraw' }), auth)
  check(wdr, { 'withdraw 201': (r) => r.status === 201 })

  const trf = http.post(`${BASE_URL}/api/transactions`, JSON.stringify({ type: 'transfer', accountId: accountAId, targetAccountId: accountBId, amount: 25, description: 'k6 transfer' }), auth)
  check(trf, { 'transfer 201': (r) => r.status === 201 })

  const list = http.get(`${BASE_URL}/api/transactions?page=1&limit=10`, { headers: { Authorization: `Bearer ${token}` } })
  check(list, { 'list 200': (r) => r.status === 200 })
  sleep(0.2)
}
