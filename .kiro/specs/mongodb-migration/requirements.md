# Requirements Document

## Introduction

Migration of the existing Social Network API from PostgreSQL (Prisma ORM with Supabase) to MongoDB (Mongoose ODM). The API functionality, endpoints, response formats, status codes, and edge-case handling remain identical. The migration replaces the data access layer, updates the database connection configuration, introduces Mongoose schemas/models, and adds code comments (JSDoc and inline) throughout the codebase. The modular architecture (routes → controllers → services → validators → middleware) is preserved.

## Glossary

- **API**: The Social Network RESTful API server application built with Express.js and TypeScript
- **Mongoose**: The MongoDB Object Data Modeling (ODM) library used to define schemas, models, and interact with MongoDB
- **Schema**: A Mongoose schema definition that describes the structure and validation rules for a MongoDB document
- **Model**: A Mongoose model compiled from a Schema, providing the interface for CRUD operations on a MongoDB collection
- **ObjectId**: A 24-character hexadecimal string used as the unique identifier for MongoDB documents
- **Connection_String**: The MongoDB URI used to establish a database connection (format: mongodb+srv://... or mongodb://...)
- **JSDoc_Comment**: A structured documentation comment preceding a function or module using the /** ... */ format
- **Inline_Comment**: A single-line comment within function bodies explaining complex logic or non-obvious decisions
- **User_Document**: A MongoDB document in the users collection representing a registered user
- **FriendRequest_Document**: A MongoDB document in the friend_requests collection representing a friendship invitation

## Requirements

### Requirement 1: Replace Prisma ORM with Mongoose ODM

**User Story:** As a developer, I want to replace Prisma ORM and PostgreSQL dependencies with Mongoose and MongoDB, so that the application uses MongoDB as its database.

#### Acceptance Criteria

1. THE API SHALL use Mongoose as the sole ODM for all database operations, removing all Prisma ORM dependencies (@prisma/client, @prisma/adapter-pg, prisma, pg).
2. THE API SHALL define a Mongoose Schema for User_Document with fields: name (String, required, max 100 characters), email (String, required, unique, max 255 characters), password (String, required, max 255 characters), and automatic timestamps (createdAt, updatedAt).
3. THE API SHALL define a Mongoose Schema for FriendRequest_Document with fields: senderId (ObjectId reference to User_Document, required), receiverId (ObjectId reference to User_Document, required), status (String enum of "PENDING", "ACCEPTED", "REJECTED", default "PENDING"), and automatic timestamps (createdAt, updatedAt).
4. THE API SHALL enforce a compound unique index on the FriendRequest_Document Schema for the combination of senderId and receiverId to prevent duplicate friend requests.
5. WHEN the application starts, THE API SHALL connect to MongoDB using the Connection_String from the MONGODB_URI environment variable via mongoose.connect().
6. IF the MongoDB connection fails during startup, THEN THE API SHALL log the connection error and terminate the process with a non-zero exit code.
7. THE API SHALL remove the prisma directory (schema, migrations), the src/generated/prisma directory, and the prisma.config.ts file from the project.

### Requirement 2: Update Database Connection Configuration

**User Story:** As a developer, I want the database configuration to use a MongoDB connection string, so that the application connects to MongoDB instead of PostgreSQL.

#### Acceptance Criteria

1. THE API SHALL read the MongoDB Connection_String from the MONGODB_URI environment variable in the environment configuration module.
2. THE API SHALL export a database connection function from the config/database module that calls mongoose.connect() with the MONGODB_URI value.
3. WHEN the database connection is established successfully, THE API SHALL log a confirmation message indicating the MongoDB connection is active.
4. IF the MONGODB_URI environment variable is not set or is empty, THEN THE API SHALL use a default connection string of "mongodb://localhost:27017/social_network".
5. THE API SHALL remove the DATABASE_URL and DIRECT_URL environment variables from the configuration, replacing them with MONGODB_URI.

### Requirement 3: Update Authentication Service for Mongoose

**User Story:** As a developer, I want the authentication service to use Mongoose queries, so that user registration and login work with MongoDB.

#### Acceptance Criteria

1. WHEN a registration request is processed, THE API SHALL use the User Model's findOne method to check for existing email and the create method to insert a new User_Document.
2. WHEN a login request is processed, THE API SHALL use the User Model's findOne method to retrieve the User_Document by email for credential verification.
3. THE API SHALL return the MongoDB-generated _id field (converted to string) as the user identifier in registration and login responses.
4. THE API SHALL maintain identical response formats, status codes, and error messages as the existing PostgreSQL implementation for all authentication operations.

### Requirement 4: Update Friend Service for Mongoose

**User Story:** As a developer, I want the friend service to use Mongoose queries, so that friend request operations work with MongoDB.

#### Acceptance Criteria

1. WHEN a friend request is sent, THE API SHALL use the User Model's findById method to verify the receiver exists and the FriendRequest Model's findOne method to check for existing requests.
2. WHEN a friend request is sent to a user where a previously rejected request exists, THE API SHALL use the FriendRequest Model's deleteOne method to remove the rejected request before creating a new pending request.
3. WHEN responding to a friend request, THE API SHALL use the FriendRequest Model's findById method to retrieve the request and findByIdAndUpdate method to update the status.
4. WHEN listing friends, THE API SHALL use the FriendRequest Model's find method with populate to retrieve accepted friend requests and include the friend's id, name, and email.
5. WHEN listing friends with a name filter, THE API SHALL use a MongoDB case-insensitive regex query to perform partial name matching.
6. WHEN listing friends with pagination, THE API SHALL use Mongoose's skip and limit methods combined with countDocuments to provide accurate pagination metadata.
7. WHEN listing incoming friend requests, THE API SHALL use the FriendRequest Model's find method with populate on the sender field, ordered by createdAt descending, with skip and limit for pagination.
8. THE API SHALL maintain identical response formats, status codes, error messages, and edge-case handling as the existing PostgreSQL implementation for all friend operations.

### Requirement 5: Update Authentication Middleware for Mongoose

**User Story:** As a developer, I want the authentication middleware to use Mongoose for user lookup, so that token validation works with MongoDB.

#### Acceptance Criteria

1. WHEN validating an Authentication_Token, THE API SHALL use the User Model's findById method to verify the user identified by the token still exists in MongoDB.
2. THE API SHALL maintain identical error responses, status codes, and token validation behavior as the existing PostgreSQL implementation.

### Requirement 6: Add Code Comments Throughout the Codebase

**User Story:** As a developer, I want the codebase to include JSDoc comments on all exported functions and inline comments on complex logic, so that the code is properly documented and maintainable.

#### Acceptance Criteria

1. THE API SHALL include a JSDoc_Comment on every exported function describing its purpose, parameters, return type, and any thrown errors.
2. THE API SHALL include Inline_Comments within service functions to explain business logic decisions, database query intent, and edge-case handling.
3. THE API SHALL include a module-level comment at the top of each source file describing the module's responsibility.
4. THE API SHALL include Inline_Comments on Mongoose Schema definitions explaining field constraints, indexes, and relationships.
5. THE API SHALL follow the commenting guidelines from the project's clean code standards: comments explain WHY (not WHAT), no obvious comments, and no commented-out code.

### Requirement 7: Update Package Dependencies

**User Story:** As a developer, I want the package.json to reflect the MongoDB stack, so that the project installs the correct dependencies.

#### Acceptance Criteria

1. THE API SHALL add mongoose as a production dependency.
2. THE API SHALL add @types/mongoose as a dev dependency if required for TypeScript type support (or rely on Mongoose's built-in types if available in the installed version).
3. THE API SHALL remove @prisma/client, @prisma/adapter-pg, prisma, pg, and @types/pg from the dependencies.
4. THE API SHALL remove Prisma-related scripts (prisma:generate, prisma:migrate) from the package.json scripts section.
5. THE API SHALL retain all other existing dependencies (express, bcrypt, jsonwebtoken, cors, dotenv) and dev dependencies (TypeScript tooling, nodemon) unchanged.

### Requirement 8: Maintain API Behavior Parity

**User Story:** As an API consumer, I want the migrated API to behave identically to the original, so that no client-side changes are required.

#### Acceptance Criteria

1. THE API SHALL expose the same six endpoints with identical HTTP methods, paths, and authentication requirements: POST /register, POST /login, POST /friend, PUT /friends-request/:id, GET /friends, GET /friends-request.
2. THE API SHALL return identical JSON response structures for success responses (containing "success", "message", and "data" fields) and error responses (containing "success", "message", and optionally "errors" fields).
3. THE API SHALL return identical HTTP status codes for all success and error scenarios as documented in the original requirements.
4. THE API SHALL maintain identical validation rules: name (1-100 chars, not blank), email (valid format, unique), password (8-128 chars), pagination (page >= 1, limit 1-100), sort format (field:direction).
5. THE API SHALL maintain identical edge-case handling for friend requests: self-request prevention (400), duplicate pending request prevention (409), already-friends check (409), re-request after rejection (201), authorization check on respond (403), already-processed check (400).
6. THE API SHALL maintain identical pagination behavior with default values (page=1, limit=10), metadata structure (total, page, totalPages, limit), and empty-list handling.
7. THE API SHALL maintain the modular architecture with separate route, controller, service, validator, middleware, and type modules.
