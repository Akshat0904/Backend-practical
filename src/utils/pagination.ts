/**
 * Pagination utility module.
 *
 * Provides helpers for parsing, validating, and computing pagination
 * metadata. Centralizes pagination logic so that all list endpoints
 * share consistent defaults and validation rules.
 */
import { ValidationError } from "../errors/app-error";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 100;

/**
 * Computes pagination metadata from a total count, current page, and page size.
 *
 * @param total - Total number of matching documents
 * @param page - Current page number (1-indexed)
 * @param limit - Number of items per page
 * @returns Object containing total, page, totalPages, and limit
 */
export function buildPaginationMeta(total: number, page: number, limit: number) {
  return {
    total,
    page,
    totalPages: Math.ceil(total / limit),
    limit,
  };
}

/**
 * Parses and validates page/limit query parameters.
 *
 * Applies defaults when parameters are absent and enforces bounds
 * (page >= 1, 1 <= limit <= 100) to prevent unreasonable queries.
 *
 * @param query - Raw query string values for page and limit
 * @returns Validated page and limit as integers
 * @throws ValidationError if values are non-integer or out of bounds
 */
export function parsePaginationParams(query: { page?: string; limit?: string }): {
  page: number;
  limit: number;
} {
  const page = query.page ? parseIntStrict(query.page, "page") : DEFAULT_PAGE;
  const limit = query.limit ? parseIntStrict(query.limit, "limit") : DEFAULT_LIMIT;

  if (page < 1) {
    throw new ValidationError("Invalid pagination parameters", [
      { field: "page", message: "Page must be greater than or equal to 1" },
    ]);
  }

  if (limit < 1) {
    throw new ValidationError("Invalid pagination parameters", [
      { field: "limit", message: "Limit must be greater than or equal to 1" },
    ]);
  }

  if (limit > MAX_LIMIT) {
    throw new ValidationError("Invalid pagination parameters", [
      { field: "limit", message: "Limit must not exceed 100" },
    ]);
  }

  return { page, limit };
}

/**
 * Parses a string as a strict integer, rejecting floats and non-numeric values.
 *
 * @param value - The raw string to parse
 * @param field - Field name used in the error message if parsing fails
 * @returns The parsed integer
 * @throws ValidationError if the value is not a valid integer
 */
function parseIntStrict(value: string, field: string): number {
  const parsed = Number(value);

  if (!Number.isInteger(parsed)) {
    throw new ValidationError("Invalid pagination parameters", [
      { field, message: `${field} must be a valid integer` },
    ]);
  }

  return parsed;
}
