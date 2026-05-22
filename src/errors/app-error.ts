/**
 * Application error hierarchy module.
 *
 * Provides a structured error system where each error class maps to a
 * specific HTTP status code. This allows the centralized error handler
 * to translate thrown errors into consistent API responses without
 * scattering status code logic across the codebase.
 */

/** Represents a single field-level validation failure. */
export interface FieldError {
  field: string;
  message: string;
}

/**
 * Base application error that all domain-specific errors extend.
 *
 * The `isOperational` flag distinguishes expected business errors
 * (e.g., invalid input) from unexpected programming errors, enabling
 * different handling strategies in production monitoring.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly errors?: FieldError[];

  constructor(message: string, statusCode: number, isOperational = true, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    this.errors = errors;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Thrown when request input fails validation rules (HTTP 400). */
export class ValidationError extends AppError {
  constructor(message: string, errors?: FieldError[]) {
    super(message, 400, true, errors);
  }
}

/** Thrown when authentication is missing or invalid (HTTP 401). */
export class UnauthorizedError extends AppError {
  constructor(message: string, errors?: FieldError[]) {
    super(message, 401, true, errors);
  }
}

/** Thrown when the user lacks permission for the requested action (HTTP 403). */
export class ForbiddenError extends AppError {
  constructor(message: string, errors?: FieldError[]) {
    super(message, 403, true, errors);
  }
}

/** Thrown when a referenced resource does not exist (HTTP 404). */
export class NotFoundError extends AppError {
  constructor(message: string, errors?: FieldError[]) {
    super(message, 404, true, errors);
  }
}

/** Thrown when an action conflicts with existing state, e.g., duplicate entries (HTTP 409). */
export class ConflictError extends AppError {
  constructor(message: string, errors?: FieldError[]) {
    super(message, 409, true, errors);
  }
}
