/**
 * Friend Service Module
 *
 * Handles all business logic for friend request operations including sending,
 * responding to, and listing friend requests. Uses Mongoose models to interact
 * with the MongoDB database. Maintains identical API behavior, response formats,
 * status codes, and edge-case handling as the original implementation.
 */

import { User, FriendRequest } from "../models";
import { ConflictError, NotFoundError, ForbiddenError, ValidationError } from "../errors/app-error";
import { FriendRequestResponse, PaginatedResponse, FriendResponse, IncomingRequestResponse, ListFriendsQuery, PaginationQuery } from "../types";
import { buildPaginationMeta } from "../utils/pagination";

/**
 * Sends a friend request from one user to another.
 *
 * Validates that the receiver exists, checks for existing pending requests
 * or accepted friendships in either direction, cleans up previously rejected
 * requests, and creates a new pending friend request.
 *
 * @param senderId - The ObjectId string of the user sending the request
 * @param receiverId - The ObjectId string of the user receiving the request
 * @returns The created friend request data
 * @throws ValidationError if sender tries to friend themselves
 * @throws NotFoundError if the receiver user does not exist
 * @throws ConflictError if a pending request already exists or users are already friends
 */
export const sendRequest = async (senderId: string, receiverId: string): Promise<FriendRequestResponse> => {
  // Prevent self-friending
  if (senderId === receiverId) {
    throw new ValidationError("Cannot send friend request to yourself", [
      { field: "receiverId", message: "Cannot send friend request to yourself" },
    ]);
  }

  // Verify the receiver exists in the database
  const receiver = await User.findById(receiverId);

  if (!receiver) {
    throw new NotFoundError("User not found");
  }

  // Check for existing pending request in either direction to prevent duplicates
  const existingRequest = await FriendRequest.findOne({
    $or: [
      { senderId, receiverId, status: "PENDING" },
      { senderId: receiverId, receiverId: senderId, status: "PENDING" },
    ],
  });

  if (existingRequest) {
    throw new ConflictError("Friend request already exists");
  }

  // Check if users are already friends (accepted request in either direction)
  const existingFriendship = await FriendRequest.findOne({
    $or: [
      { senderId, receiverId, status: "ACCEPTED" },
      { senderId: receiverId, receiverId: senderId, status: "ACCEPTED" },
    ],
  });

  if (existingFriendship) {
    throw new ConflictError("Already friends");
  }

  // Clean up any previously rejected request to allow re-requesting
  const rejectedRequest = await FriendRequest.findOne({
    $or: [
      { senderId, receiverId, status: "REJECTED" },
      { senderId: receiverId, receiverId: senderId, status: "REJECTED" },
    ],
  });

  if (rejectedRequest) {
    await FriendRequest.deleteOne({ _id: rejectedRequest._id });
  }

  // Create the new pending friend request
  const friendRequest = await FriendRequest.create({
    senderId,
    receiverId,
    status: "PENDING",
  });

  return {
    id: friendRequest._id.toString(),
    senderId: friendRequest.senderId.toString(),
    receiverId: friendRequest.receiverId.toString(),
    status: friendRequest.status,
    createdAt: friendRequest.createdAt,
  };
};

/**
 * Responds to an incoming friend request by accepting or rejecting it.
 *
 * Validates that the request exists, the responding user is the receiver,
 * and the request hasn't already been processed.
 *
 * @param userId - The ObjectId string of the user responding to the request
 * @param requestId - The ObjectId string of the friend request to respond to
 * @param status - The response action: "accepted" or "rejected"
 * @returns The updated friend request data
 * @throws NotFoundError if the friend request does not exist
 * @throws ForbiddenError if the user is not the receiver of the request
 * @throws ValidationError if the request has already been processed
 */
export const respondToRequest = async (
  userId: string,
  requestId: string,
  status: "accepted" | "rejected"
): Promise<FriendRequestResponse> => {
  const friendRequest = await FriendRequest.findById(requestId);

  if (!friendRequest) {
    throw new NotFoundError("Friend request not found");
  }

  // Only the receiver of the request can respond to it
  if (friendRequest.receiverId.toString() !== userId) {
    throw new ForbiddenError("Not authorized to respond to this request");
  }

  // Prevent responding to already-processed requests
  if (friendRequest.status !== "PENDING") {
    throw new ValidationError("Friend request already processed", [
      { field: "status", message: "Friend request already processed" },
    ]);
  }

  // Update the request status using findByIdAndUpdate with { new: true } to get the updated doc
  const updatedRequest = await FriendRequest.findByIdAndUpdate(
    requestId,
    { status: status === "accepted" ? "ACCEPTED" : "REJECTED" },
    { new: true }
  );

  return {
    id: updatedRequest!._id.toString(),
    senderId: updatedRequest!.senderId.toString(),
    receiverId: updatedRequest!.receiverId.toString(),
    status: updatedRequest!.status,
    createdAt: updatedRequest!.createdAt,
  };
};

/**
 * Lists friends for a given user with optional name filtering, sorting, and pagination.
 *
 * Retrieves all accepted friend requests where the user is either the sender or receiver,
 * populates user details, applies optional name filtering with case-insensitive matching,
 * and sorts the results.
 *
 * @param userId - The ObjectId string of the user whose friends to list
 * @param query - Query parameters for pagination, name filter, and sort order
 * @returns Paginated list of friends with their id, name, and email
 */
export const listFriends = async (
  userId: string,
  query: ListFriendsQuery
): Promise<PaginatedResponse<FriendResponse>> => {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  // Base query: find all accepted friend requests involving this user
  const whereClause: Record<string, unknown> = {
    status: "ACCEPTED",
    $or: [{ senderId: userId }, { receiverId: userId }],
  };

  // Get total count for pagination metadata
  const total = await FriendRequest.countDocuments(whereClause);

  // Retrieve accepted requests with populated user details for both sides
  const requests = await FriendRequest.find(whereClause)
    .populate("senderId", "name email")
    .populate("receiverId", "name email")
    .skip(skip)
    .limit(limit);

  // Extract the friend (the other user) from each request
  const friends: FriendResponse[] = requests
    .map((r) => {
      // Determine which side of the relationship is the friend (not the current user)
      const friend = r.senderId._id.toString() === userId
        ? r.receiverId as unknown as { _id: { toString(): string }; name: string; email: string }
        : r.senderId as unknown as { _id: { toString(): string }; name: string; email: string };
      return {
        id: friend._id.toString(),
        name: friend.name,
        email: friend.email,
      };
    })
    .filter((friend) => {
      // Apply case-insensitive name filter if provided
      if (!query.name) return true;
      return friend.name.toLowerCase().includes(query.name.toLowerCase());
    });

  // Apply sorting (default: name ascending)
  const sortField = query.sort?.split(":")[0] || "name";
  const sortDirection = query.sort?.split(":")[1] || "asc";

  friends.sort((a, b) => {
    const fieldA = sortField === "name" ? a.name.toLowerCase() : a.id;
    const fieldB = sortField === "name" ? b.name.toLowerCase() : b.id;
    if (sortDirection === "asc") return fieldA < fieldB ? -1 : fieldA > fieldB ? 1 : 0;
    return fieldA > fieldB ? -1 : fieldA < fieldB ? 1 : 0;
  });

  return {
    data: friends,
    pagination: buildPaginationMeta(total, page, limit),
  };
};

/**
 * Lists incoming pending friend requests for a given user with pagination.
 *
 * Retrieves all pending friend requests where the user is the receiver,
 * ordered by creation date (newest first), with sender details populated.
 *
 * @param userId - The ObjectId string of the user whose incoming requests to list
 * @param query - Query parameters for pagination (page, limit)
 * @returns Paginated list of incoming friend requests with sender details
 */
export const listIncomingRequests = async (
  userId: string,
  query: PaginationQuery
): Promise<PaginatedResponse<IncomingRequestResponse>> => {
  const page = query.page || 1;
  const limit = query.limit || 10;
  const skip = (page - 1) * limit;

  // Only retrieve pending requests where this user is the receiver
  const whereClause = { receiverId: userId, status: "PENDING" };

  const total = await FriendRequest.countDocuments(whereClause);

  // Populate sender details and sort by newest first
  const requests = await FriendRequest.find(whereClause)
    .populate("senderId", "name email")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  // Map to response format with sender info extracted from populated field
  const data: IncomingRequestResponse[] = requests.map((r) => {
    const sender = r.senderId as unknown as { _id: { toString(): string }; name: string; email: string };
    return {
      id: r._id.toString(),
      sender: {
        id: sender._id.toString(),
        name: sender.name,
        email: sender.email,
      },
      createdAt: r.createdAt,
    };
  });

  return {
    data,
    pagination: buildPaginationMeta(total, page, limit),
  };
};
