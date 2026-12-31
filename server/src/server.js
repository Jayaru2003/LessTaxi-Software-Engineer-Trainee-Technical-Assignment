import { connectDatabase, disconnectDatabase } from './config/db.js';

async function start() {
  // Imported here so a missing variable is reported by the catch below.
  const { env } = await import('./config/env.js');
  const { createApp } = await import('./app.js');

  await connectDatabase(env.mongoUri);
  console.log('Connected to MongoDB');

  const server = createApp().listen(env.port, (error) => {
    if (error) {
      console.error(`Could not listen on port ${env.port}: ${error.message}`);
      process.exit(1);
    }
    console.log(`API listening on port ${env.port}`);
  });

  // Hosting platforms send SIGTERM when they restart or redeploy the service.
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, () => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    });
  }
}

start().catch((error) => {
  console.error(`Server failed to start: ${error.message}`);
  process.exit(1);
});
