import 'dotenv/config';
import app from './app.js';
import connectDB from './config/db.js';

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is missing. Copy .env.example to .env and fill it in.');
  if (!process.env.CLIENT_URL) console.warn('CLIENT_URL is not set: browsers will be blocked by CORS.');
  await connectDB(process.env.MONGO_URI);
  app.listen(PORT, () => console.log(`EduNest API listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('Failed to start:', err.message);
  process.exit(1);
});
