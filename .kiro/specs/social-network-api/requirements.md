# Requirements Document

## Introduction

A RESTful API for a Social Network application built with Node.js, TypeScript, PostgreSQL, and Prisma ORM. The API provides user registration and authentication, friend request management (send, accept, reject), friend listing with pagination/filtering/sorting, and incoming friend request listing. The system covers all edge cases similar to Facebook's friend request behavior.

## Glossary

- **API**: The Social Network RESTful API server application
- **User**: A registered account in the system identified by a unique ID
- **Friend_Request**: A relationship record representing a pending, accepted, or rejected friendship invitation between two users
- **Sender**: The User who initiates a Friend_Request
- **Receiver**: The User who receives a Friend_Request
- **Friendship**: An accepted Friend_Request representing a mutual connection between two users
- **Authentication_Token**: A JWT token issued upon successful login, required for protected endpoints
- **Pagination**: A mechanism to limit and offset results using page and limit query parameters
- **Filtering**: A mechanism to narrow results based on query parameters such as name
- **Sorting**: A mechanism to order results based on a specified field and direction

## Requirements

### Requirement 1: User Registration

**User Story:** As a new user, I want to register an account with my credentials, so that I can access the social network.

#### Acceptance Criteria

1. WHEN a registration request is received with a valid name (1 to 100 characters, not blank), a valid email, and a valid password (minimum 8 characters, maximum 128 characters), THE API SHALL create a new User and return the user data (id, name, email, created timestamp) excluding the password, with a 201 status code.
2. WHEN a registration request is received with an email that already exists in the system, THE API SHALL reject the request and return a 409 status code with an error message indicating the email is already registered.
3. WHEN a registration request is missing required fields (name, email, or password), THE API SHALL reject the request and return a 400 status code with a validation error message indicating which fields are missing.
4. WHEN a registration request contains an invalid email format, THE API SHALL reject the request and return a 400 status code with a validation error message indicating the email format is invalid.
5. THE API SHALL hash the password before storing it in the database.
6. WHEN a registration request contains a name that is empty or consists only of whitespace, THE API SHALL reject the request and return a 400 status code with a validation error message indicating the name is invalid.
7. WHEN a registration request contains a password shorter than 8 characters or longer than 128 characters, THE API SHALL reject the request and return a 400 status code with a validation error message indicating the password length requirement.

### Requirement 2: User Login

**User Story:** As a registered user, I want to log in with my credentials, so that I can receive an Authentication_Token to access protected endpoints.

#### Acceptance Criteria

1. WHEN a login request is received with valid email and password, THE API SHALL verify the password against the stored hash, generate an Authentication_Token with an expiration time of 24 hours, and return the token in the response body with a 200 status code.
2. WHEN a login request is received with an email that does not exist, THE API SHALL reject the request and return a 401 status code with an "invalid credentials" error message.
3. WHEN a login request is received with an incorrect password, THE API SHALL reject the request and return a 401 status code with an "invalid credentials" error message.
4. WHEN a login request is missing required fields (email or password), THE API SHALL reject the request and return a 400 status code with a validation error message indicating which fields are missing.
5. WHEN a login request is received with an email that is not in valid email format, THE API SHALL reject the request and return a 400 status code with a validation error message.

### Requirement 3: Send Friend Request

**User Story:** As an authenticated user, I want to send a friend request to another user, so that I can establish a connection.

#### Acceptance Criteria

1. WHEN an authenticated User sends a friend request with a valid Receiver identifier, THE API SHALL create a Friend_Request with status "pending", return the created Friend_Request data (including request id, sender id, receiver id, status, and created timestamp), and return a 201 status code.
2. WHEN an unauthenticated request attempts to send a friend request, THE API SHALL reject the request and return a 401 status code.
3. WHEN a User attempts to send a friend request to themselves, THE API SHALL reject the request and return a 400 status code with a "cannot send friend request to yourself" error message.
4. WHEN a User attempts to send a friend request to a Receiver where a pending Friend_Request already exists between them (in either direction), THE API SHALL reject the request and return a 409 status code with a "friend request already exists" error message.
5. WHEN a User attempts to send a friend request to a Receiver who is already a friend (accepted Friend_Request exists), THE API SHALL reject the request and return a 409 status code with an "already friends" error message.
6. WHEN a User attempts to send a friend request to a non-existent User, THE API SHALL reject the request and return a 404 status code with a "user not found" error message.
7. WHEN a User attempts to send a friend request to a Receiver where a previously rejected Friend_Request exists between them, THE API SHALL create a new Friend_Request with status "pending" and return a 201 status code.
8. WHEN a User attempts to send a friend request with a missing or invalid-format receiver identifier, THE API SHALL reject the request and return a 400 status code with a validation error message indicating the invalid field.

### Requirement 4: Respond to Friend Request

**User Story:** As an authenticated user, I want to accept or reject an incoming friend request, so that I can manage my connections.

#### Acceptance Criteria

1. WHEN an authenticated Receiver sends an accept response for a pending Friend_Request, THE API SHALL update the Friend_Request status to "accepted" and return the updated Friend_Request data with a 200 status code.
2. WHEN an authenticated Receiver sends a reject response for a pending Friend_Request, THE API SHALL update the Friend_Request status to "rejected" and return the updated Friend_Request data with a 200 status code.
3. WHEN a User attempts to respond to a Friend_Request that is not addressed to them, THE API SHALL reject the request and return a 403 status code with a "not authorized to respond to this request" error message.
4. WHEN a User attempts to respond to a Friend_Request that has already been accepted or rejected, THE API SHALL reject the request and return a 400 status code with a "friend request already processed" error message.
5. WHEN a User attempts to respond to a non-existent Friend_Request, THE API SHALL reject the request and return a 404 status code with a "friend request not found" error message.
6. WHEN a response is received with an invalid status value (not "accepted" or "rejected"), THE API SHALL reject the request and return a 400 status code with a validation error message indicating the allowed values.
7. WHEN an unauthenticated request attempts to respond to a friend request, THE API SHALL reject the request and return a 401 status code.
8. WHEN a Friend_Request is accepted, THE API SHALL establish a mutual Friendship such that both Sender and Receiver appear in each other's friends list.

### Requirement 5: List Friends

**User Story:** As an authenticated user, I want to view my list of friends with pagination, filtering, and sorting, so that I can browse my connections efficiently.

#### Acceptance Criteria

1. WHEN an authenticated User requests their friends list, THE API SHALL return a paginated list of accepted friends with a 200 status code, where each friend entry includes the friend's id, name, and email.
2. THE API SHALL support pagination via "page" and "limit" query parameters with default values of page=1 and limit=10, where limit accepts a maximum value of 100.
3. WHEN a "name" filter query parameter is provided, THE API SHALL return only friends whose name contains the filter value (case-insensitive partial match).
4. WHEN a "sort" query parameter is provided with a valid field and direction in the format "field:direction" (where field is one of "name" or "createdAt" and direction is one of "asc" or "desc"), THE API SHALL return friends sorted accordingly with a default sort of "name:asc" when no sort parameter is provided.
5. IF a "sort" query parameter is provided with an invalid field or direction value, THEN THE API SHALL reject the request and return a 400 status code with a validation error message indicating the allowed sort fields and directions.
6. THE API SHALL include pagination metadata in the response (total count, current page, total pages, limit), returning an empty list with total count of 0 when the user has no friends matching the criteria.
7. WHEN an unauthenticated request attempts to list friends, THE API SHALL reject the request and return a 401 status code.

### Requirement 6: List Incoming Friend Requests

**User Story:** As an authenticated user, I want to view my incoming friend requests with pagination, so that I can see who wants to connect with me.

#### Acceptance Criteria

1. WHEN an authenticated User requests their incoming friend requests, THE API SHALL return a paginated list of pending Friend_Requests addressed to the User, ordered by creation date descending (most recent first), with a 200 status code.
2. THE API SHALL support pagination via "page" and "limit" query parameters with default values of page=1 and limit=10, where limit accepts a maximum value of 100.
3. THE API SHALL include the Sender's information (id, name, email) and the friend request creation timestamp in each friend request entry.
4. THE API SHALL include pagination metadata in the response (total count, current page, total pages, limit).
5. WHEN an unauthenticated request attempts to list friend requests, THE API SHALL reject the request and return a 401 status code.
6. IF the requested page exceeds the total number of available pages, THEN THE API SHALL return an empty list with correct pagination metadata and a 200 status code.

### Requirement 7: Authentication Middleware

**User Story:** As the system, I want to protect endpoints with authentication, so that only authorized users can perform friend operations.

#### Acceptance Criteria

1. WHEN a request to a protected endpoint includes a valid Authentication_Token in the Authorization header using the format "Bearer <token>", THE API SHALL extract the User identity from the token, attach it to the request context, and proceed with the request.
2. WHEN a request to a protected endpoint includes an expired Authentication_Token, THE API SHALL reject the request and return a 401 status code with a "token expired" error message.
3. WHEN a request to a protected endpoint includes a malformed or invalid Authentication_Token, or the Authorization header value does not follow the "Bearer <token>" format, THE API SHALL reject the request and return a 401 status code with an "invalid token" error message.
4. WHEN a request to a protected endpoint does not include an Authorization header or the header value is empty, THE API SHALL reject the request and return a 401 status code with a "no token provided" error message.
5. IF the Authentication_Token is valid but the User identified by the token no longer exists in the system, THEN THE API SHALL reject the request and return a 401 status code with an "invalid token" error message.

### Requirement 8: Input Validation and Error Handling

**User Story:** As a developer, I want consistent error responses and input validation across all endpoints, so that API consumers receive clear and predictable feedback.

#### Acceptance Criteria

1. THE API SHALL return error responses in a consistent JSON format containing "success" (boolean set to false), "message" (string, maximum 500 characters), and optionally "errors" (array of field-specific error objects each containing "field" (string) and "message" (string)).
2. IF a request body fails validation due to missing required fields or invalid data types, THEN THE API SHALL return a 400 status code with the standard error response format including the "errors" array identifying each invalid field.
3. IF an unexpected server error occurs, THEN THE API SHALL return a 500 status code with a generic "internal server error" message without exposing stack traces, file paths, or database details.
4. IF pagination parameters (page, limit) are provided with non-integer values, values less than 1, or a limit value greater than 100, THEN THE API SHALL return a 400 status code with an error message indicating the invalid parameter.
5. THE API SHALL return success responses in a consistent JSON format containing "success" (boolean set to true), "message" (string), and "data" (object or array containing the response payload).
