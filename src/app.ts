/**
 * Express application configuration module.
 *
 * Assembles the middleware pipeline and mounts all route handlers.
 * Kept separate from server startup to allow independent testing
 * of the HTTP layer without binding to a port.
 */
import express from "express";
import cors from "cors";
import routes from "./routes";
import { errorHandler } from "./middleware/error-middleware";

const app = express();

app.use(cors());
app.use(express.json());
app.use(routes);
// Error handler must be registered last so it catches errors from all preceding middleware
app.use(errorHandler);

export default app;
