import mongoose from 'mongoose';

// Connects to MongoDB. Throws on failure so the caller can exit with a clear message.
export default async function connectDB(uri) {
  if (!uri) throw new Error('MONGO_URI is missing. Copy .env.example to .env and fill it in.');
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('MongoDB connected');
}
