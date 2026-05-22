/**
 * Authentication Middleware
 *
 * Validates JWT tokens from incoming requests and attaches the authenticated
 * user's identity to the request object. Acts as a gatekeeper for protected
 * routes by verifying both token validity and user existence in MongoDB.
 */

import { Response, NextFunction } from "express";
import jwt, { TokenExpiredError } from "jsonwebtoken";
import { JWT_SECRET } from "../config/environment";
import { User } from "../models";
import { UnauthorizedError } from "../errors/app-error";
import { AuthenticatedRequest } from "../types";

/**
 * Authenticates an incoming request by validating the JWT Bearer token.
 *
 * Extracts the token from the Authorization header, verifies its signature
 * and expiration, then confirms the referenced user still exists in the database.
 * On success, attaches `req.user` with the user's ID for downstream handlers.
 *
 * @param req - The incoming request, extended with optional `user` property
 * @param res - The Express response object
 * @param next - The next middleware function in the chain
 * @throws UnauthorizedError if token is missing, invalid, expired, or user not found
 */
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    // Reject requests without a properly formatted Bearer token
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new UnauthorizedError("no token provided");
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      throw new UnauthorizedError("no token provided");
    }

    // Verify token signature and decode the payload to extract userId
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };

    // Confirm the user referenced by the token still exists in MongoDB
    const user = await User.findById(decoded.userId);

    if (!user) {
      throw new UnauthorizedError("invalid token");
    }

    // Attach user identity using string representation of MongoDB ObjectId
    req.user = { id: user._id.toString() };
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      next(error);
      return;
    }

    // Handle expired tokens with a specific error message
    if (error instanceof TokenExpiredError) {
      next(new UnauthorizedError("token expired"));
      return;
    }

    // Any other JWT errors (malformed, invalid signature) are treated as invalid
    next(new UnauthorizedError("invalid token"));
  }
};
