// Runs BEFORE src/config is imported: tests never write to the development database.
// dotenv does not override existing variables, so the values here win over the env file.
process.env.NODE_ENV = 'test';
process.env.DB_NAME = 'fizyoplan_test';
