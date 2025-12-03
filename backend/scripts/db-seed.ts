import mongoose from 'mongoose'
import { Account } from '../src/models/Account'
import { User } from '../src/models/User'

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-portfolio'
  await mongoose.connect(uri)
  const user = await User.create({ name: 'Seed User', email: 'seed@example.com', password: 'hashed' })
  await Account.create([
    { userId: user._id, type: 'checking', currency: 'BRL', balance: 1000 },
    { userId: user._id, type: 'investment', currency: 'BRL', balance: 5000 },
  ])
  console.log('Seed completed:', user._id.toString())
  await mongoose.disconnect()
}

run().catch(err => { console.error(err); process.exit(1) })

