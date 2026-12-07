// Drizzle schema index: every table file is re-exported from here (drizzle-kit and the db client read this file).
// Each table arrives with the work package that needs it (docs/PLAN.md "Data model").
export { errorLog } from './error-log.js';
export { user } from './user.js';
export { loginLog } from './login-log.js';
