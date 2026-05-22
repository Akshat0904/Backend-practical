/**
 * Friend controller module.
 *
 * Handles HTTP concerns for friend request and friend list endpoints.
 * Each handler validates input, extracts the authenticated user's ID,
 * delegates to the friend-service, and formats the JSON response.
 */
import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../types";
import {
  validateSendRequest,
  validateRespondToRequest,
  validateListFriends,
  validatePagination,
} from "../validators/friend-validator";
import * as friendService from "../services/friend-service";

/**
 * Sends a friend request from the authenticated user to the specified receiver.
 *
 * @param req - Authenticated request with receiverId in the body
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function sendFriendRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { receiverId } = validateSendRequest(req.body);
    const userId = req.user!.id;
    const data = await friendService.sendRequest(userId, receiverId);

    res.status(201).json({
      success: true,
      message: "Friend request sent successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Accepts or rejects a friend request directed at the authenticated user.
 *
 * @param req - Authenticated request with request ID in params and status in body
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function respondToFriendRequest(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { requestId, status } = validateRespondToRequest(req.params, req.body);
    const userId = req.user!.id;
    const data = await friendService.respondToRequest(userId, requestId, status);

    res.status(200).json({
      success: true,
      message: "Friend request updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists the authenticated user's accepted friends with optional filtering,
 * sorting, and pagination.
 *
 * @param req - Authenticated request with optional query params: page, limit, name, sort
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function listFriends(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { page, limit, name, sort } = validateListFriends(req.query as Record<string, unknown>);
    const userId = req.user!.id;
    const data = await friendService.listFriends(userId, {
      page,
      limit,
      name,
      sort: sort ? `${sort.field}:${sort.direction}` : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Friends retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists pending friend requests received by the authenticated user,
 * ordered by most recent first.
 *
 * @param req - Authenticated request with optional pagination query params
 * @param res - Express response
 * @param next - Passes errors to the centralized error handler
 */
export async function listIncomingRequests(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = validatePagination(req.query as Record<string, unknown>);
    const userId = req.user!.id;
    const data = await friendService.listIncomingRequests(userId, query);

    res.status(200).json({
      success: true,
      message: "Friend requests retrieved successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
}
