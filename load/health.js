import http from 'k6/http'
import { check, sleep } from 'k6'

export const options = {
  vus: Number(__ENV.VUS || 30),
  duration: __ENV.DURATION || '30s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<1200'],
  },
}

const BASE_URL = __ENV.BASE_URL || 'http://localhost:30001'

// small startup sleep to avoid race with upstream init
export function setup() {
  sleep(1)
}

export default function () {
  const res = http.get(`${BASE_URL}/api/health`)
  check(res, {
    'status is 200': (r) => r.status === 200,
  })
  sleep(0.1)
}
