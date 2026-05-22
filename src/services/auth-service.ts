/**
 * Authentication Service Module
 *
 * Handles user registration and login business logic for the Social Network API.
 * Uses Mongoose User model for database operations against MongoDB, bcrypt for
 * password hashing, and JWT for token generation.
 */

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../models";
import { JWT_SECRET } from "../config/environment";
import { ConflictError, UnauthorizedError } from "../errors/app-error";
import { RegisterInput, LoginInput, UserResponse } from "../types";

/**
 * Registers a new user in the system.
 *
 * Checks for email uniqueness, hashes the password, persists the user document,
 * and returns the created user's public profile data.
 *
 * @param input - The registration payload containing name, email, and password
 * @returns The newly created user's public profile (id, name, email, createdAt)
 * @throws ConflictError if a user with the given email already exists
 */
export const register = async ({ name, email, password }: RegisterInput): Promise<UserResponse> => {
  // Check if a user with this email already exists to prevent duplicates
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ConflictError("Email already exists");
  }

  // Hash the plaintext password before storing — bcrypt with 10 salt rounds
  const hashedPassword = await bcrypt.hash(password, 10);

  // Persist the new user document in MongoDB
  const user = await User.create({ name, email, password: hashedPassword });

  // Convert MongoDB ObjectId to string for consistent API response format
  return { id: user._id.toString(), name, email, createdAt: user.createdAt };
};

/**
 * Authenticates a user and issues a JWT token.
 *
 * Verifies the user exists and the password matches, then generates a signed
 * JWT containing the user's ID for subsequent authenticated requests.
 *
 * @param input - The login payload containing email and password
 * @returns An object containing the signed JWT token
 * @throws UnauthorizedError if the email is not found or the password is incorrect
 */
export const login = async ({ email, password }: LoginInput): Promise<{ token: string }> => {
  // Look up the user by email for credential verification
  const user = await User.findOne({ email });

  if (!user) {
    // Generic error message to avoid revealing whether the email exists
    throw new UnauthorizedError("Invalid email or password");
  }

  // Compare the provided password against the stored bcrypt hash
  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  // Sign a JWT with the user's MongoDB ObjectId (as string) for stateless auth
  const token = jwt.sign({ userId: user._id.toString() }, JWT_SECRET, { expiresIn: "24h" });

  return { token };
};
