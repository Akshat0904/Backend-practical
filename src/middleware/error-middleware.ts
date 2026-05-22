/**
 * Centralized error handling middleware.
 *
 * Catches all errors propagated via next(error) and translates them
 * into a consistent JSON response format. Operational errors (AppError
 * subclasses) are returned with their specific status codes; unexpected
 * errors default to a generic 500 response to avoid leaking internals.
 */
import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app-error";
import { ApiErrorResponse } from "../types";

/**
 * Express error-handling middleware.
 *
 * Must be registered after all route handlers so it acts as the
 * final catch-all for errors thrown or passed via next().
 *
 * @param err - The error thrown or forwarded by upstream middleware
 * @param req - Express request (unused but required by Express signature)
 * @param res - Express response used to send the error JSON
 * @param next - Next function (unused but required by Express signature)
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (err instanceof AppError) {
    const response: ApiErrorResponse = {
      success: false,
      message: err.message,
    };

    if (err.errors && err.errors.length > 0) {
      response.errors = err.errors;
    }

    res.status(err.statusCode).json(response);
    return;
  }

  // Non-operational errors get a generic message to avoid exposing internal details
  const response: ApiErrorResponse = {
    success: false,
    message: "internal server error",
  };

  res.status(500).json(response);
};
