/**
 * Application entry point.
 * Bootstraps the HTTP server by establishing the database connection first,
 * then binding the Express app to the configured port. Global process-level
 * error handlers are registered to catch unhandled promise rejections and
 * uncaught exceptions, ensuring the process exits cleanly on fatal errors.
 */

import app from "./app";
import { PORT } from "./config/environment";
import { connectDatabase } from "./config/database";

// Terminate on unhandled async errors to avoid running in a broken state.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Rejection:", reason);
  process.exit(1);
});

// Terminate on synchronous exceptions that bubble to the event loop.
process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  process.exit(1);
});

/**
 * Starts the application by connecting to MongoDB and then
 * listening for incoming HTTP requests. The database connection
 * is established first so that no requests are served before
 * the data layer is ready.
 */
(async () => {
  // Ensure the database is reachable before accepting traffic.
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
})();
