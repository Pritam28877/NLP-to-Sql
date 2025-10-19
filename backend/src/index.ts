// Load environment variables FIRST (before any other imports)
import './config/env';

// Now import everything else
import { createApp } from './app';
import { closeDatabase } from './database/connection';

const PORT = process.env.PORT || 3000;

const app = createApp();

const server = app.listen(PORT, () => {
  console.log(`🚀 SQL Engine AI Searcher running on port ${PORT}`);
  console.log(`📚 Swagger API Docs: http://localhost:${PORT}/api-docs`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔍 Query endpoint: http://localhost:${PORT}/api/query`);
  console.log(`📋 Schema endpoint: http://localhost:${PORT}/api/schema`);
  console.log(`OPENAI_API_KEY: ${process.env.OPENAI_API_KEY}`);
});

// Graceful shutdown
const gracefulShutdown = () => {
  console.log('\n🛑 Shutting down gracefully...');
  server.close(() => {
    console.log('✅ HTTP server closed');
    closeDatabase();
    console.log('✅ Database connection closed');
    process.exit(0);
  });
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);
