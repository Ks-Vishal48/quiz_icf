const serverless = require('serverless-http');
const app = require('../../server');
const db = require('../../db');

let dbInitialized = false;
const handler = serverless(app);

module.exports.handler = async (event, context) => {
  // Prevent context timeout from waiting for active DB connections in MySQL pool
  context.callbackWaitsForEmptyEventLoop = false;

  if (!dbInitialized) {
    console.log('Function Cold Start: Booting database schema migrations & seeding...');
    try {
      const { startServer } = require('../../server');
      await startServer();
      dbInitialized = true;
      console.log('Database initialized successfully.');
    } catch (err) {
      console.error('FAILED to initialize database during cold start:', err.message);
    }
  }

  return handler(event, context);
};
