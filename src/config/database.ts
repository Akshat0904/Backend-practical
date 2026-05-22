/**
 * Database connection module.
 * Manages the MongoDB connection lifecycle using Mongoose.
 * The connection is established once at application startup and reused
 * throughout the application via Mongoose's internal connection pool.
 */

import mongoose from "mongoose";
import { MONGODB_URI } from "./environment";

/**
 * Connects to MongoDB using the configured MONGODB_URI.
 * This function should be called once during application startup,
 * before the HTTP server begins accepting requests.
 *
 * On success, logs a confirmation message.
 * On failure, logs the error and terminates the process to prevent
 * the application from running without a database connection.
 *
 * @returns A promise that resolves when the connection is established.
 */
export async function connectDatabase(): Promise<void> {
  try {
    // Attempt connection using the URI from environment configuration.
    // Mongoose manages its own connection pool internally once connected.
    await mongoose.connect(MONGODB_URI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    // Fail fast on startup — running without a database would cause
    // cascading errors on every request, so exit immediately.
    console.error("MongoDB connection error:", error);
    process.exit(1);
  }
}
