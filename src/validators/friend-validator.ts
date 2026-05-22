/**
 * Friend request validation module.
 *
 * Provides input validation for friend-related API endpoints including
 * send request, respond to request, list friends, and pagination.
 * Validates MongoDB ObjectId format for identifier fields and enforces
 * allowed values for sort, status, and pagination parameters.
 */

import { ValidationError, FieldError } from "../errors/app-error";
import { parsePaginationParams } from "../utils/pagination";

// MongoDB ObjectId is a 24-character hexadecimal string
const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;
const ALLOWED_SORT_FIELDS = ["name", "createdAt"];
const ALLOWED_SORT_DIRECTIONS = ["asc", "desc"];

/**
 * Checks whether a string is a valid MongoDB ObjectId format.
 * ObjectIds are exactly 24 hexadecimal characters.
 *
 * @param value - The string to validate
 * @returns true if the value matches the ObjectId pattern
 */
function isValidObjectId(value: string): boolean {
  return OBJECT_ID_REGEX.test(value);
}

/**
 * Validates the request body for sending a friend request.
 * Ensures receiverId is present and is a valid MongoDB ObjectId.
 *
 * @param body - The raw request body
 * @returns The validated receiverId
 * @throws ValidationError if receiverId is missing or not a valid ObjectId
 */
export function validateSendRequest(body: unknown): { receiverId: string } {
  const errors: FieldError[] = [];

  if (!body || typeof body !== "object") {
    throw new ValidationError("Validation failed", [
      { field: "receiverId", message: "receiverId is required" },
    ]);
  }

  const { receiverId } = body as Record<string, unknown>;

  // receiverId must be present and non-empty
  if (!receiverId || typeof receiverId !== "string" || receiverId.trim() === "") {
    errors.push({ field: "receiverId", message: "receiverId is required" });
  } else if (!isValidObjectId(receiverId)) {
    // Validate that receiverId conforms to MongoDB ObjectId format
    errors.push({ field: "receiverId", message: "receiverId must be a valid ObjectId" });
  }

  if (errors.length > 0) {
    throw new ValidationError("Validation failed", errors);
  }

  return { receiverId: receiverId as string };
}

/**
 * Validates the route params and request body for responding to a friend request.
 * Ensures the request ID is a valid ObjectId and the status is an allowed value.
 *
 * @param params - The route parameters containing the request ID
 * @param body - The raw request body containing the status
 * @returns The validated requestId and status
 * @throws ValidationError if requestId is invalid or status is not accepted/rejected
 */
export function validateRespondToRequest(
  params: { id?: string },
  body: unknown
): { requestId: string; status: "accepted" | "rejected" } {
  const errors: FieldError[] = [];

  // Validate that the route param :id is a valid MongoDB ObjectId
  if (!params.id || !isValidObjectId(params.id)) {
    errors.push({ field: "requestId", message: "requestId must be a valid ObjectId" });
  }

  if (!body || typeof body !== "object") {
    errors.push({ field: "status", message: "status must be one of: accepted, rejected" });
  } else {
    const { status } = body as Record<string, unknown>;

    if (!status || (status !== "accepted" && status !== "rejected")) {
      errors.push({ field: "status", message: "status must be one of: accepted, rejected" });
    }
  }

  if (errors.length > 0) {
    throw new ValidationError("Validation failed", errors);
  }

  const { status } = body as Record<string, unknown>;

  return {
    requestId: params.id as string,
    status: status as "accepted" | "rejected",
  };
}

/**
 * Validates query parameters for listing friends.
 * Parses pagination, optional name filter, and optional sort parameter.
 *
 * @param query - The raw query parameters from the request
 * @returns Validated pagination, optional name filter, and optional sort configuration
 * @throws ValidationError if sort format or values are invalid
 */
export function validateListFriends(query: Record<string, unknown>): {
  page: number;
  limit: number;
  name?: string;
  sort?: { field: string; direction: string };
} {
  const { page, limit } = parsePaginationParams({
    page: query.page as string | undefined,
    limit: query.limit as string | undefined,
  });

  const result: {
    page: number;
    limit: number;
    name?: string;
    sort?: { field: string; direction: string };
  } = { page, limit };

  // Optional name filter for case-insensitive partial matching
  if (query.name && typeof query.name === "string" && query.name.trim() !== "") {
    result.name = query.name.trim();
  }

  // Optional sort in "field:direction" format
  if (query.sort && typeof query.sort === "string") {
    const errors: FieldError[] = [];
    const parts = query.sort.split(":");

    if (parts.length !== 2) {
      errors.push({
        field: "sort",
        message: `sort must be in format "field:direction" where field is one of ${ALLOWED_SORT_FIELDS.join(", ")} and direction is one of ${ALLOWED_SORT_DIRECTIONS.join(", ")}`,
      });
    } else {
      const [field, direction] = parts;

      if (!ALLOWED_SORT_FIELDS.includes(field)) {
        errors.push({
          field: "sort",
          message: `sort field must be one of: ${ALLOWED_SORT_FIELDS.join(", ")}`,
        });
      }

      if (!ALLOWED_SORT_DIRECTIONS.includes(direction)) {
        errors.push({
          field: "sort",
          message: `sort direction must be one of: ${ALLOWED_SORT_DIRECTIONS.join(", ")}`,
        });
      }
    }

    if (errors.length > 0) {
      throw new ValidationError("Validation failed", errors);
    }

    const [field, direction] = parts;
    result.sort = { field, direction };
  }

  return result;
}

/**
 * Validates pagination query parameters for listing incoming friend requests.
 *
 * @param query - The raw query parameters from the request
 * @returns Validated page and limit values with defaults applied
 */
export function validatePagination(query: Record<string, unknown>): {
  page: number;
  limit: number;
} {
  return parsePaginationParams({
    page: query.page as string | undefined,
    limit: query.limit as string | undefined,
  });
}
