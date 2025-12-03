import request from 'supertest'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { connectDatabase } from '../../config/database'
import { authMiddleware } from '../../middleware/auth'
import authRoutes from '../../routes/auth'
import accountRoutes from '../../routes/accounts'
import transactionRoutes from '../../routes/transactions'

const app = express()
app.use(helmet())
app.use(cors())
app.use(express.json())
app.use('/api/auth', authRoutes)
app.use('/api/accounts', authMiddleware, accountRoutes)
app.use('/api/transactions', authMiddleware, transactionRoutes)

describe('Accounts & Transactions integration', () => {
  let token: string = ''

  beforeAll(async () => {
    await connectDatabase()
    const register = await request(app).post('/api/auth/register').send({
      name: 'Flow User', email: 'flow@example.com', password: 'TestPass123'
    })
    expect(register.status).toBe(201)
    const login = await request(app).post('/api/auth/login').send({
      email: 'flow@example.com', password: 'TestPass123'
    })
    expect(login.status).toBe(200)
    token = login.body?.accessToken
    expect(token).toBeTruthy()
  })

  it('creates account and performs deposit and transfer', async () => {
    const createChecking = await request(app)
      .post('/api/accounts')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'checking', currency: 'BRL', balance: 1000 })
    expect(createChecking.status).toBe(201)
    const acc1 = createChecking.body?.account
    expect(acc1?._id).toBeTruthy()

    const createInvestment = await request(app)
      .post('/api/accounts')
      .set('Authorization', `Bearer ${token}`)
      .send({ type: 'investment', currency: 'BRL', balance: 0 })
    expect(createInvestment.status).toBe(201)
    const acc2 = createInvestment.body?.account
    expect(acc2?._id).toBeTruthy()

    const deposit = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ accountId: acc1._id, type: 'deposit', amount: 200, description: 'Test deposit' })
    expect(deposit.status).toBe(201)

    const transfer = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${token}`)
      .send({ accountId: acc1._id, type: 'transfer', amount: 100, description: 'Test transfer', targetAccountId: acc2._id })
    expect(transfer.status).toBe(201)

    const listAcc1Txs = await request(app)
      .get(`/api/transactions/account/${acc1._id}`)
      .set('Authorization', `Bearer ${token}`)
    expect(listAcc1Txs.status).toBe(200)
    expect(Array.isArray(listAcc1Txs.body?.transactions)).toBe(true)
  })
})
