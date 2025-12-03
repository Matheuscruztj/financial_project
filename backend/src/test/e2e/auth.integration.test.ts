import request from 'supertest'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { connectDatabase } from '../../config/database'
import { authMiddleware } from '../../middleware/auth'
import authRoutes from '../../routes/auth'
import userRoutes from '../../routes/users'

const app = express()
app.use(helmet())
app.use(cors())
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/users', authMiddleware, userRoutes)

describe('Auth integration', () => {
  beforeAll(async () => {
    await connectDatabase()
  })

  it('registers and logs in a user, then accesses profile', async () => {
    const register = await request(app).post('/api/auth/register').send({
      name: 'Test User', email: 'integration@example.com', password: 'TestPass123'
    })
    expect(register.status).toBe(201)

    const login = await request(app).post('/api/auth/login').send({
      email: 'integration@example.com', password: 'TestPass123'
    })
    expect(login.status).toBe(200)
    const token = login.body?.accessToken
    expect(token).toBeTruthy()

    const profile = await request(app).get('/api/users/profile').set('Authorization', `Bearer ${token}`)
    expect(profile.status).toBe(200)
    expect(profile.body?.user?.email).toBe('integration@example.com')
  })
})
