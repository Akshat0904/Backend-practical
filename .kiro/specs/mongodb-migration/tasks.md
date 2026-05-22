# Implementation Plan: MongoDB Migration

## Overview

Migrate the Social Network API from PostgreSQL/Prisma to MongoDB/Mongoose. The implementation proceeds in layers: dependencies and configuration first, then models, then services and middleware, then validators, then server wiring, and finally documentation and cleanup. Each task builds on the previous to ensure no orphaned code.

## Tasks

- [x] 1. Update dependencies and environment configuration
  - [x] 1.1 Update package.json dependencies
    - Remove `@prisma/client`, `@prisma/adapter-pg`, `prisma`, `pg` from dependencies
    - Remove `@types/pg` from devDependencies
    - Remove `prisma:generate` and `prisma:migrate` scripts
    - Add `mongoose` as a production dependency
    - Retain all other existing dependencies unchanged
    - _Requirements: 7.1, 7.3, 7.4, 7.5_

  - [x] 1.2 Update environment configuration module
    - Replace `DATABASE_URL` export with `MONGODB_URI` in `src/config/environment.ts`
    - Default value: `"mongodb://localhost:27017/social_network"`
    - Keep `JWT_SECRET` and `PORT` exports unchanged
    - Add module-level comment describing the module's responsibility
    - Add JSDoc comment on each exported constant
    - _Requirements: 2.1, 2.4, 2.5, 6.1, 6.3_

- [x] 2. Create Mongoose models
  - [x] 2.1 Create User model (`src/models/user-model.ts`)
    - Define `IUser` interface extending `Document` with fields: name, email, password, createdAt, updatedAt
    - Create Mongoose schema with field constraints: name (String, required, maxlength 100), email (String, required, unique, maxlength 255), password (String, required, maxlength 255)
    - Enable `timestamps: true` for automatic createdAt/updatedAt
    - Export compiled model as `User`
    - Add module-level comment, JSDoc on interface and model export, inline comments on schema constraints
    - _Requirements: 1.2, 6.1, 6.3, 6.4_

  - [x] 2.2 Create FriendRequest model (`src/models/friend-request-model.ts`)
    - Define `IFriendRequest` interface extending `Document` with fields: senderId, receiverId, status, createdAt, updatedAt
    - Create Mongoose schema with: senderId (ObjectId, ref "User", required), receiverId (ObjectId, ref "User", required), status (String, enum ["PENDING", "ACCEPTED", "REJECTED"], default "PENDING")
    - Add compound unique index on `{ senderId: 1, receiverId: 1 }`
    - Enable `timestamps: true`
    - Export compiled model as `FriendRequest`
    - Add module-level comment, JSDoc on interface and model export, inline comments on schema constraints and index
    - _Requirements: 1.3, 1.4, 6.1, 6.3, 6.4_

  - [x] 2.3 Create models barrel export (`src/models/index.ts`)
    - Re-export `User` from `./user-model`
    - Re-export `FriendRequest` from `./friend-request-model`
    - Add module-level comment
    - _Requirements: 1.2, 1.3, 6.3_

- [x] 3. Rewrite database connection module
  - [x] 3.1 Rewrite `src/config/database.ts`
    - Replace Prisma client instantiation with an async `connectDatabase()` function
    - Import `mongoose` and `MONGODB_URI` from environment config
    - Implement: call `mongoose.connect(MONGODB_URI)`, log success message on connection, log error and call `process.exit(1)` on failure
    - Export `connectDatabase` as a named export
    - Add module-level comment, JSDoc on `connectDatabase`, inline comments explaining connection strategy
    - _Requirements: 1.5, 1.6, 2.2, 2.3, 6.1, 6.2, 6.3_

- [x] 4. Checkpoint - Verify models and config compile
  - Ensure all tests pass, ask the user if questions arise.

- [x] 5. Rewrite authentication service
  - [x] 5.1 Rewrite `src/services/auth-service.ts` to use Mongoose
    - Replace `import prisma` with `import { User } from "../models"`
    - `register`: use `User.findOne({ email })` to check existing, `User.create({ name, email, password: hashedPassword })` to insert, return `_id.toString()` as `id`
    - `login`: use `User.findOne({ email })` to retrieve user, use `user._id.toString()` for JWT payload
    - Maintain identical response formats, status codes, and error handling
    - Add module-level comment, JSDoc on `register` and `login`, inline comments on business logic
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 6.1, 6.2, 6.3_

- [x] 6. Rewrite friend service
  - [x] 6.1 Rewrite `src/services/friend-service.ts` to use Mongoose
    - Replace `import prisma` with imports from `"../models"`
    - `sendRequest`: use `User.findById(receiverId)` to verify receiver, `FriendRequest.findOne()` with `$or` for existing/accepted checks, `FriendRequest.deleteOne()` for rejected cleanup, `FriendRequest.create()` for new request
    - `respondToRequest`: use `FriendRequest.findById(requestId)`, `FriendRequest.findByIdAndUpdate(requestId, { status }, { new: true })`
    - `listFriends`: use `FriendRequest.find({ status: "ACCEPTED", $or: [...] }).populate("senderId", "name email").populate("receiverId", "name email").skip(skip).limit(limit)`, apply name filter with case-insensitive regex, apply sorting, use `FriendRequest.countDocuments()` for pagination
    - `listIncomingRequests`: use `FriendRequest.find({ receiverId, status: "PENDING" }).populate("senderId", "name email").sort({ createdAt: -1 }).skip(skip).limit(limit)`, use `countDocuments` for total
    - Convert `_id` to string in all response objects
    - Maintain identical response formats, status codes, and error handling
    - Add module-level comment, JSDoc on all exported functions, inline comments on query logic and edge cases
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 6.1, 6.2, 6.3_

- [x] 7. Update authentication middleware
  - [x] 7.1 Rewrite `src/middleware/auth-middleware.ts` to use Mongoose
    - Replace `import prisma` with `import { User } from "../models"`
    - Replace `prisma.user.findUnique({ where: { id } })` with `User.findById(decoded.userId)`
    - Use `user._id.toString()` for `req.user.id`
    - Maintain identical error responses and token validation behavior
    - Add module-level comment, JSDoc on `authenticate`, inline comments on token validation flow
    - _Requirements: 5.1, 5.2, 6.1, 6.2, 6.3_

- [x] 8. Update friend validator for MongoDB ObjectId
  - [x] 8.1 Update `src/validators/friend-validator.ts`
    - Replace UUID regex validation with MongoDB ObjectId validation (24-character hex string regex: `/^[0-9a-fA-F]{24}$/`)
    - Update error messages from "must be a valid UUID" to "must be a valid ObjectId"
    - Rename internal helper from `isValidUuid` to `isValidObjectId`
    - Keep all other validation logic (pagination, sort, status) unchanged
    - Add module-level comment, JSDoc on all exported functions, inline comments on validation rules
    - _Requirements: 8.4, 8.5, 6.1, 6.2, 6.3_

- [x] 9. Update server startup
  - [x] 9.1 Update `src/server.ts` to connect database before listening
    - Import `connectDatabase` from `"./config/database"`
    - Call `await connectDatabase()` before `app.listen()`
    - Wrap startup in an async IIFE or top-level async function
    - Add module-level comment, JSDoc/inline comments on startup sequence
    - _Requirements: 1.5, 2.2, 6.1, 6.3_

- [x] 10. Checkpoint - Verify full application compiles
  - Ensure all tests pass, ask the user if questions arise.

- [x] 11. Remove Prisma files and add documentation
  - [x] 11.1 Remove Prisma-related files and directories
    - Delete `prisma/` directory (schema and migrations)
    - Delete `prisma.config.ts`
    - Delete `src/generated/prisma/` directory
    - _Requirements: 1.7_

  - [x] 11.2 Add JSDoc and comments to remaining source files
    - Add module-level comments and JSDoc to: `src/app.ts`, `src/controllers/auth-controller.ts`, `src/controllers/friend-controller.ts`, `src/routes/auth-routes.ts`, `src/routes/friend-routes.ts`, `src/routes/index.ts`, `src/errors/app-error.ts`, `src/middleware/error-middleware.ts`, `src/types/auth-types.ts`, `src/types/friend-types.ts`, `src/types/index.ts`, `src/utils/pagination.ts`, `src/validators/auth-validator.ts`
    - Follow clean code commenting guidelines: explain WHY not WHAT, no obvious comments, no commented-out code
    - Add inline comments on complex business logic sections
    - _Requirements: 6.1, 6.2, 6.3, 6.5_

  - [x] 11.3 Update README.md for MongoDB
    - Update database section to reference MongoDB instead of PostgreSQL
    - Update environment variable documentation (MONGODB_URI replaces DATABASE_URL/DIRECT_URL)
    - Update setup instructions for MongoDB connection
    - Remove any Prisma-related setup steps (prisma generate, prisma migrate)
    - _Requirements: 2.5, 7.4_

- [x] 12. Final checkpoint - Ensure application compiles and starts
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- No tests are required for this migration per user specification
- The project uses TypeScript with Express v5 and follows clean code patterns
- All API behavior, response formats, status codes, and edge-case handling must remain identical
- MongoDB ObjectId (24-char hex) replaces PostgreSQL UUID (v4 format) for identifiers
- Mongoose's built-in TypeScript types are used (no separate @types/mongoose needed for Mongoose v6+)
- The `populate()` method replaces Prisma's `include` for joining related documents
- Comments follow the project's clean code standards: explain WHY, not WHAT

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "2.2"] },
    { "id": 2, "tasks": ["2.3", "3.1"] },
    { "id": 3, "tasks": ["5.1", "6.1", "7.1", "8.1"] },
    { "id": 4, "tasks": ["9.1"] },
    { "id": 5, "tasks": ["11.1", "11.2", "11.3"] }
  ]
}
```
