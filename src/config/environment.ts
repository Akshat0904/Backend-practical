/**
 * Environment configuration module.
 * Centralizes access to environment variables used throughout the application,
 * providing typed constants with sensible defaults for local development.
 */

import dotenv from "dotenv";

dotenv.config();

/** MongoDB connection URI used by Mongoose to establish the database connection. */
export const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/social_network";

/** Secret key used to sign and verify JSON Web Tokens for authentication. */
export const JWT_SECRET = process.env.JWT_SECRET || "default-jwt-secret";

/** Port number the Express server listens on. */
export const PORT = parseInt(process.env.PORT || "3000", 10);
