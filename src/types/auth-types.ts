/**
 * Authentication-related type definitions.
 *
 * Defines the data shapes used across the auth flow: input DTOs for
 * registration and login, the public user response shape, and the
 * extended Express request type that carries authenticated user info.
 */
import { Request } from "express";

/** Input data required to register a new user account. */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

/** Input data required to authenticate an existing user. */
export interface LoginInput {
  email: string;
  password: string;
}

/** Public user data returned in API responses (excludes password). */
export interface UserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

/**
 * Extended Express Request that includes the authenticated user's identity.
 * Populated by the auth middleware after successful token verification.
 */
export interface AuthenticatedRequest extends Request {
  user?: { id: string };
}
