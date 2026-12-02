import { Sequelize } from 'sequelize';
import { env } from './env';

export const sequelize = new Sequelize(env.DB_NAME, env.DB_USER, env.DB_PASSWORD, {
  host: env.DB_HOST,
  port: env.DB_PORT,
  dialect: 'mysql',
  logging: false,
  timezone: '+03:00',
});

// Retries a few times if the database is not up yet (e.g. first start in Docker)
export async function connectDatabase(retries = 10, delayMs = 3000): Promise<void> {
  for (let attempt = 1; ; attempt++) {
    try {
      await sequelize.authenticate();
      console.log('MySQL connection established');
      return;
    } catch (err) {
      if (attempt >= retries) throw err;
      console.warn(`Could not connect to MySQL (attempt ${attempt}/${retries}), retrying in ${delayMs / 1000} s…`);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
