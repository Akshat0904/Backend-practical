/**
 * Friend-related type definitions.
 *
 * Defines response shapes for friend requests and friend lists,
 * query parameter interfaces for filtering/pagination, and the
 * generic paginated response wrapper used across list endpoints.
 * Also includes the standard API response envelopes.
 */

/** Shape of a friend request as returned in API responses. */
export interface FriendRequestResponse {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  createdAt: Date;
}

/** Shape of a friend entry in the friends list response. */
export interface FriendResponse {
  id: string;
  name: string;
  email: string;
}

/** Shape of an incoming friend request with populated sender info. */
export interface IncomingRequestResponse {
  id: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: Date;
}

/** Query parameters accepted by the list-friends endpoint. */
export interface ListFriendsQuery {
  page?: number;
  limit?: number;
  name?: string;
  sort?: string;
}

/** Query parameters for basic pagination (page and limit). */
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

/** Generic wrapper for paginated list responses with metadata. */
export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    totalPages: number;
    limit: number;
  };
}

/** Standard success response envelope. */
export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

/** Standard error response envelope with optional field-level errors. */
export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}
