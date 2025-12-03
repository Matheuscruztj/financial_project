import mongoose from 'mongoose'
import { Account } from '../src/models/Account'
import { Transaction } from '../src/models/Transaction'
import { User } from '../src/models/User'
import { Investment } from '../src/models/Investment'
import { ScheduledTransaction } from '../src/models/ScheduledTransaction'

async function run() {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/investment-portfolio'
  await mongoose.connect(uri)
  await Transaction.deleteMany({})
  await Account.deleteMany({})
  await Investment.deleteMany({})
  await ScheduledTransaction.deleteMany({})
  await User.deleteMany({})
  console.log('Teardown completed')
  await mongoose.disconnect()
}

run().catch(err => { console.error(err); process.exit(1) })

