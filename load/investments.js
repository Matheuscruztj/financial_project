import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 15),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.03'],
    http_req_duration: ['p(95)<1000'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'

export default function () {
  const email = `inv.${__VU}.${Date.now()}@example.com`
  const password = 'Password123!'

  const reg = http.post(`${BASE_URL}/api/auth/register`, JSON.stringify({ name: 'K User', email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(reg, { 'register ok': (r) => r.status === 201 || r.status === 200 })

  const login = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), { headers: { 'Content-Type': 'application/json' } })
  check(login, { 'login 200': (r) => r.status === 200 })
  const token = login.json('accessToken') || login.json('token')
  const auth = { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }

  const acc = http.post(`${BASE_URL}/api/accounts`, JSON.stringify({ type: 'investment', currency: 'BRL', balance: 5000 }), auth)
  check(acc, { 'investment account 201': (r) => r.status === 201 })
  const accountId = acc.json('account._id') || acc.json('account.id') || acc.json('_id')

  const create = http.post(`${BASE_URL}/api/investments`, JSON.stringify({ accountId, assetType: 'stock', symbol: 'AAPL', amountInvested: 1000, quantity: 5, purchasePrice: 200, currentPrice: 210 }), auth)
  check(create, { 'create investment 201': (r) => r.status === 201 })
  const investmentId = create.json('investment._id') || create.json('investment.id') || create.json('_id')

  const list = http.get(`${BASE_URL}/api/investments/account/${accountId}`, { headers: { Authorization: `Bearer ${token}` } })
  check(list, { 'list investments 200': (r) => r.status === 200 })

  const update = http.put(`${BASE_URL}/api/investments/${investmentId}`, JSON.stringify({ currentPrice: 215 }), auth)
  check(update, { 'update investment 200': (r) => r.status === 200 })

  sleep(0.2)
}

