import mongoose from 'mongoose'
import Chapter from '../models/Chapter.js'

let cachedConnection = globalThis.__studyMitraMongoConnection
let cachedPromise = globalThis.__studyMitraMongoPromise

async function dropLegacyChapterIndexes() {
  try {
    const indexes = await Chapter.collection.indexes()
    const legacyIndexes = indexes.filter((index) =>
      Object.prototype.hasOwnProperty.call(index.key, 'unitId'),
    )

    for (const index of legacyIndexes) {
      await Chapter.collection.dropIndex(index.name)
    }
  } catch (error) {
    if (error?.code !== 26) {
      console.warn('Unable to drop legacy chapter indexes:', error.message)
    }
  }
}

async function connectDB() {
  const mongoUri = process.env.MONGO_URI

  if (!mongoUri) {
    throw new Error('MONGO_URI is not defined')
  }

  if (cachedConnection) {
    return cachedConnection
  }

  if (!cachedPromise) {
    // Reuse the same connection promise across cold starts and warm invocations.
    cachedPromise = mongoose.connect(mongoUri)
  }

  // strictQuery=true helps avoid ambiguous query behavior.
  mongoose.set('strictQuery', true)

  // Open one shared MongoDB connection for the entire app.
  cachedConnection = await cachedPromise
  globalThis.__studyMitraMongoConnection = cachedConnection
  globalThis.__studyMitraMongoPromise = cachedPromise

  await dropLegacyChapterIndexes()
  console.log('MongoDB connected')

  return cachedConnection
}

export default connectDB