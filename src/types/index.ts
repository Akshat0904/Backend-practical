/**
 * Types barrel export module.
 *
 * Re-exports all type definitions from domain-specific type files,
 * providing a single import path for consumers across the application.
 */
export {
  RegisterInput,
  LoginInput,
  UserResponse,
  AuthenticatedRequest,
} from "./auth-types";

export {
  FriendRequestResponse,
  FriendResponse,
  IncomingRequestResponse,
  ListFriendsQuery,
  PaginationQuery,
  PaginatedResponse,
  ApiSuccessResponse,
  ApiErrorResponse,
} from "./friend-types";
