# Implementation Plan: Social Network API

## Overview

Build a RESTful Social Network API using Node.js, TypeScript, Express, PostgreSQL, and Prisma ORM. The implementation follows a modular layered architecture (routes → middleware → controllers → services → Prisma) with clean code patterns (DRY, KISS, YAGNI, SOLID). No code comments. No tests.

## Tasks

- [x] 1. Set up project structure and configuration
  - [x] 1.1 Initialize project with TypeScript, Express, Prisma, and dependencies
    - Initialize npm project, install dependencies (express, prisma, @prisma/client, bcrypt, jsonwebtoken, dotenv, cors)
    - Install dev dependencies (typescript, ts-node, @types/express, @types/bcrypt, @types/jsonwebtoken, @types/cors, nodemon)
    - Create tsconfig.json with strict mode, ES2020 target, outDir dist
    - Create .env file with DATABASE_URL, JWT_SECRET, PORT
    - Create nodemon.json for development
    - Create package.json scripts (dev, build, start, prisma:generate, prisma:migrate)
    - _Requirements: 1.1, 2.1, 7.1_

  - [x] 1.2 Create Prisma schema and database models
    - Create prisma/schema.prisma with User and FriendRequest models
    - User model: id (uuid), name (varchar 100), email (unique, varchar 255), password (varchar 255), createdAt, updatedAt
    - FriendRequest model: id (uuid), senderId, receiverId, status (enum PENDING/ACCEPTED/REJECTED), createdAt, updatedAt
    - Add @@unique([senderId, receiverId]) constraint on FriendRequest
    - Add relations between User and FriendRequest (sentRequests, receivedRequests)
    - Run prisma generate
    - _Requirements: 1.1, 1.5, 3.1, 4.1, 4.8_

  - [x] 1.3 Create directory structure and base files
    - Create src/ directory with subdirectories: config, routes, controllers, services, middleware, validators, types, errors, utils
    - Create src/config/database.ts with Prisma client singleton instance
    - Create src/config/environment.ts to load and export environment variables with defaults
    - _Requirements: 8.3_

- [x] 2. Implement types, errors, and utilities
  - [x] 2.1 Define TypeScript types and interfaces
    - Create src/types/index.ts exporting all shared types
    - Create src/types/auth-types.ts with RegisterInput, LoginInput, UserResponse interfaces
    - Create src/types/friend-types.ts with FriendRequestResponse, FriendResponse, IncomingRequestResponse, ListFriendsQuery, PaginationQuery, PaginatedResponse, ApiSuccessResponse, ApiErrorResponse interfaces
    - Extend Express Request type to include user property (AuthenticatedRequest)
    - _Requirements: 8.1, 8.5_

  - [x] 2.2 Create custom error classes
    - Create src/errors/app-error.ts with base AppError class (message, statusCode, isOperational)
    - Create ValidationError (400), NotFoundError (404), ConflictError (409), UnauthorizedError (401), ForbiddenError (403) extending AppError
    - Each error class accepts a message and optional errors array for field-specific errors
    - _Requirements: 8.1, 8.2, 8.3_

  - [x] 2.3 Create pagination utility
    - Create src/utils/pagination.ts with buildPaginationMeta function
    - Accept total count, page, limit; return total, page, totalPages, limit
    - Create parsePaginationParams function to parse and validate page/limit from query params (defaults: page=1, limit=10, max limit=100)
    - _Requirements: 5.2, 5.6, 6.2, 6.4, 8.4_

- [x] 3. Implement middleware layer
  - [x] 3.1 Create authentication middleware
    - Create src/middleware/auth-middleware.ts
    - Extract Bearer token from Authorization header
    - Return 401 "no token provided" if header missing or empty
    - Return 401 "invalid token" if token is malformed or fails verification
    - Return 401 "token expired" if token is expired
    - Verify JWT, extract userId, query database to confirm user exists
    - Return 401 "invalid token" if user no longer exists
    - Attach user id to request object and call next()
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5_

  - [x] 3.2 Create error handling middleware
    - Create src/middleware/error-middleware.ts
    - Handle AppError instances: return appropriate status code and structured error response
    - Handle unknown errors: return 500 with generic "internal server error" message
    - Never expose stack traces, file paths, or database details in responses
    - Format all errors as { success: false, message: string, errors?: array }
    - _Requirements: 8.1, 8.3_

- [x] 4. Implement validators
  - [x] 4.1 Create auth validators
    - Create src/validators/auth-validator.ts
    - validateRegister: check name (1-100 chars, not blank/whitespace-only), email (valid format), password (8-128 chars)
    - validateLogin: check email (valid format, required), password (required)
    - Return field-specific error arrays on validation failure
    - Throw ValidationError with errors array if validation fails
    - _Requirements: 1.1, 1.3, 1.4, 1.6, 1.7, 2.4, 2.5_

  - [x] 4.2 Create friend validators
    - Create src/validators/friend-validator.ts
    - validateSendRequest: check receiverId is present and valid UUID format
    - validateRespondToRequest: check status is "accepted" or "rejected", requestId is valid UUID
    - validateListFriends: validate page (integer ≥1), limit (integer 1-100), sort format ("field:direction" where field is name|createdAt, direction is asc|desc)
    - validatePagination: validate page and limit for incoming requests endpoint
    - Throw ValidationError with errors array if validation fails
    - _Requirements: 3.8, 4.6, 5.2, 5.4, 5.5, 6.2, 8.4_

- [x] 5. Checkpoint - Ensure project compiles
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement auth service and controller
  - [x] 6.1 Implement auth service
    - Create src/services/auth-service.ts
    - register method: check email uniqueness (throw ConflictError 409 if exists), hash password with bcrypt, create user via Prisma, return UserResponse (id, name, email, createdAt) excluding password
    - login method: find user by email (throw UnauthorizedError if not found), compare password with bcrypt (throw UnauthorizedError if mismatch), generate JWT with userId payload and 24h expiry, return token
    - Use async/await, early returns, object destructuring
    - _Requirements: 1.1, 1.2, 1.5, 2.1, 2.2, 2.3_

  - [x] 6.2 Implement auth controller
    - Create src/controllers/auth-controller.ts
    - register handler: call validateRegister, call authService.register, return 201 with { success: true, message: "User registered successfully", data: user }
    - login handler: call validateLogin, call authService.login, return 200 with { success: true, message: "Login successful", data: { token } }
    - Wrap in try-catch, pass errors to next()
    - _Requirements: 1.1, 2.1, 8.5_

- [x] 7. Implement friend service and controller
  - [x] 7.1 Implement friend service
    - Create src/services/friend-service.ts
    - sendRequest method: validate sender ≠ receiver (400), check receiver exists (404), check no pending request in either direction (409 "friend request already exists"), check no accepted request (409 "already friends"), if rejected request exists delete it then create new pending request, create FriendRequest with status PENDING, return FriendRequestResponse
    - respondToRequest method: find request by id (404 if not found), check request.receiverId matches userId (403), check status is PENDING (400 "already processed"), update status to accepted/rejected, return updated FriendRequestResponse
    - listFriends method: query accepted FriendRequests where user is sender or receiver, apply name filter (case-insensitive contains), apply sort (default name:asc), apply pagination (skip/take), return PaginatedResponse with friend data (id, name, email)
    - listIncomingRequests method: query pending FriendRequests where receiverId = userId, order by createdAt desc, apply pagination, include sender info (id, name, email), return PaginatedResponse
    - _Requirements: 3.1, 3.3, 3.4, 3.5, 3.6, 3.7, 4.1, 4.2, 4.3, 4.4, 4.5, 4.8, 5.1, 5.2, 5.3, 5.4, 5.6, 6.1, 6.2, 6.3, 6.4, 6.6_

  - [x] 7.2 Implement friend controller
    - Create src/controllers/friend-controller.ts
    - sendFriendRequest handler: call validateSendRequest, extract userId from req.user, call friendService.sendRequest, return 201
    - respondToFriendRequest handler: call validateRespondToRequest, extract userId from req.user, call friendService.respondToRequest, return 200
    - listFriends handler: call validateListFriends, extract userId from req.user, call friendService.listFriends with parsed query, return 200
    - listIncomingRequests handler: call validatePagination, extract userId from req.user, call friendService.listIncomingRequests, return 200
    - All responses use { success: true, message: string, data: payload } format
    - Wrap in try-catch, pass errors to next()
    - _Requirements: 3.1, 3.2, 4.1, 4.7, 5.1, 5.7, 6.1, 6.5, 8.5_

- [x] 8. Implement routes and wire application
  - [x] 8.1 Create route files
    - Create src/routes/auth-routes.ts with POST /register and POST /login
    - Create src/routes/friend-routes.ts with POST /friend (auth), PUT /friends-request/:id (auth), GET /friends (auth), GET /friends-request (auth)
    - Apply auth middleware to protected routes
    - Create src/routes/index.ts to aggregate all routes
    - _Requirements: 1.1, 2.1, 3.1, 3.2, 4.1, 4.7, 5.1, 5.7, 6.1, 6.5, 7.1_

  - [x] 8.2 Create Express app and server entry point
    - Create src/app.ts: initialize Express, apply cors, json body parser, mount routes, apply error middleware as last middleware
    - Create src/server.ts: import app, connect to database, start listening on configured PORT
    - Ensure graceful error handling on startup failures
    - _Requirements: 8.1, 8.3, 8.5_

- [x] 9. Final checkpoint - Ensure project compiles and runs
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- No tests are included per user request
- No code comments per user request
- All code follows clean code patterns: DRY, KISS, YAGNI, SOLID
- Naming: camelCase for variables/functions, PascalCase for classes/interfaces, UPPER_SNAKE_CASE for constants
- Small focused functions with early returns, async/await, object destructuring
- Custom error classes for all error scenarios
- Modular structure: routes → controllers → services → validators → middleware

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 3, "tasks": ["3.1", "3.2"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["6.1", "6.2"] },
    { "id": 6, "tasks": ["7.1", "7.2"] },
    { "id": 7, "tasks": ["8.1", "8.2"] }
  ]
}
```
