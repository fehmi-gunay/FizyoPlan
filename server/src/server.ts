import app from './app';
import { connectDatabase } from './config/database';
import { env } from './config/env';
import { syncDatabase } from './models';

async function main() {
  try {
    await connectDatabase();
    // In development (or with DB_SYNC=true) creates tables from the models; migrations will replace this later
    if (env.NODE_ENV === 'development' || env.DB_SYNC) await syncDatabase();
  } catch (err) {
    console.error('Could not connect to MySQL. Did you start the database with `npm run db:up`?');
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }

  app.listen(env.PORT, () => {
    console.log(`API ready at http://localhost:${env.PORT}/api`);
  });
}

main();
