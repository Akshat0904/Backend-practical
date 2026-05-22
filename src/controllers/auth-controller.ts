/**
 * Authentication controller module.
 *
 * Handles HTTP concerns for user registration and login endpoints.
 * Delegates input validation to the auth-validator and business logic
 * to the auth-service, keeping this layer thin and focused on
 * request/response orchestration.
 */
import { Request, Response, NextFunction } from "express";
import { validateRegister, validateLogin } from "../validators/auth-validator";
import * as authService from "../services/auth-service";

/**
 * Handles user registration requests.
 *
 * Validates the request body, delegates creation to the auth service,
 * and returns the newly created user data.
 *
 * @param req - Express request containing registration fields in the body
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = validateRegister(req.body);
    const user = await authService.register(input);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Handles user login requests.
 *
 * Validates credentials, delegates authentication to the auth service,
 * and returns a signed JWT on success.
 *
 * @param req - Express request containing email and password in the body
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = validateLogin(req.body);
    const { token } = await authService.login(input);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: { token },
    });
  } catch (error) {
    next(error);
  }
}
