import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  try {
    await connectDatabase();
    console.log(`Connected to MongoDB (${env.MONGODB_URI.replace(/\/\/.*@/, '//***@')})`);

    const app = createApp();
    app.listen(env.PORT, () => {
      console.log(`Backend server running on http://localhost:${env.PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
