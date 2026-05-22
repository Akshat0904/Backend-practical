# Design Document: MongoDB Migration

## Overview

This design describes the migration of the Social Network API's data access layer from PostgreSQL (via Prisma ORM) to MongoDB (via Mongoose ODM). The migration preserves the existing modular architecture (routes → controllers → services → validators → middleware) and all API behavior, response formats, status codes, and edge-case handling. The changes are confined to:

1. Database connection configuration (Prisma → Mongoose)
2. Data models (Prisma schema → Mongoose schemas/models)
3. Service layer queries (Prisma client calls → Mongoose model methods)
4. Authentication middleware (Prisma user lookup → Mongoose findById)
5. Environment configuration (DATABASE_URL → MONGODB_URI)
6. Package dependencies (remove Prisma/pg, add mongoose)
7. Code documentation (JSDoc, module-level, and inline comments)

The API endpoints, request/response contracts, validation rules, and error handling remain identical to ensure zero client-side impact.

## Architecture

The existing layered architecture is preserved:

```mermaid
graph TD
    A[Express Routes] --> B[Controllers]
    B --> C[Services]
    C --> D[Mongoose Models]
    D --> E[MongoDB]
    B --> F[Validators]
    A --> G[Auth Middleware]
    G --> D
```

### Key Architectural Decisions

1. **Mongoose replaces Prisma as the sole data access layer.** Mongoose provides schema validation, middleware hooks, and population (joins) natively, making it a direct replacement for Prisma's relational query capabilities.

2. **MongoDB ObjectId replaces UUID.** PostgreSQL used UUIDs as primary keys. MongoDB uses ObjectId natively. The `_id` field is converted to a string when returned in API responses to maintain the same response shape (a string `id` field).

3. **Mongoose `populate()` replaces Prisma `include`.** For friend request queries that need sender/receiver user data, Mongoose's `populate()` method provides equivalent functionality to Prisma's `include` with `select`.

4. **Connection management moves from Prisma Client singleton to `mongoose.connect()`.** Mongoose manages its own connection pool internally once `connect()` is called.

5. **Schema validation supplements application-level validation.** Mongoose schema constraints (required, maxlength, enum, unique) provide a second layer of validation at the data layer, complementing the existing express-validator rules.

## Components and Interfaces

### Modified Files

| File | Change Description |
|------|-------------------|
| `src/config/environment.ts` | Replace `DATABASE_URL` export with `MONGODB_URI` |
| `src/config/database.ts` | Replace Prisma client with `mongoose.connect()` function |
| `src/services/auth-service.ts` | Replace Prisma queries with Mongoose User model methods |
| `src/services/friend-service.ts` | Replace Prisma queries with Mongoose FriendRequest model methods |
| `src/middleware/auth-middleware.ts` | Replace Prisma user lookup with Mongoose `findById` |
| `src/server.ts` | Call `connectDatabase()` before `app.listen()` |
| `package.json` | Remove Prisma/pg deps, add mongoose |

### New Files

| File | Purpose |
|------|---------|
| `src/models/user-model.ts` | Mongoose schema and model for User documents |
| `src/models/friend-request-model.ts` | Mongoose schema and model for FriendRequest documents |
| `src/models/index.ts` | Barrel export for all models |

### Removed Files/Directories

| Path | Reason |
|------|--------|
| `prisma/` | Prisma schema and migrations no longer needed |
| `prisma.config.ts` | Prisma configuration no longer needed |
| `src/generated/prisma/` | Generated Prisma client no longer needed |

### Interface: `src/config/database.ts`

```typescript
/**
 * Connects to MongoDB using the MONGODB_URI environment variable.
 * Logs success on connection, logs error and exits process on failure.
 */
export async function connectDatabase(): Promise<void>;
```

### Interface: `src/models/user-model.ts`

```typescript
import { Document, Model } from "mongoose";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

export const User: Model<IUser>;
```

### Interface: `src/models/friend-request-model.ts`

```typescript
import { Document, Model, Types } from "mongoose";

export interface IFriendRequest extends Document {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: Date;
  updatedAt: Date;
}

export const FriendRequest: Model<IFriendRequest>;
```

## Data Models

### User Schema (MongoDB)

```typescript
const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      maxlength: 255,
    },
    password: {
      type: String,
      required: true,
      maxlength: 255,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);
```

### FriendRequest Schema (MongoDB)

```typescript
const friendRequestSchema = new Schema(
  {
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiverId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED"],
      default: "PENDING",
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index to prevent duplicate friend requests
friendRequestSchema.index({ senderId: 1, receiverId: 1 }, { unique: true });
```

### Data Model Mapping (PostgreSQL → MongoDB)

| PostgreSQL (Prisma) | MongoDB (Mongoose) | Notes |
|--------------------|--------------------|-------|
| `User.id` (UUID) | `User._id` (ObjectId) | Auto-generated, converted to string in responses |
| `User.name` (VARCHAR 100) | `User.name` (String, maxlength 100) | Same constraint |
| `User.email` (VARCHAR 255, unique) | `User.email` (String, maxlength 255, unique) | Same constraint |
| `User.password` (VARCHAR 255) | `User.password` (String, maxlength 255) | Same constraint |
| `User.created_at` (timestamp) | `User.createdAt` (Date, auto) | Mongoose timestamps option |
| `User.updated_at` (timestamp) | `User.updatedAt` (Date, auto) | Mongoose timestamps option |
| `FriendRequest.id` (UUID) | `FriendRequest._id` (ObjectId) | Auto-generated |
| `FriendRequest.sender_id` (FK) | `FriendRequest.senderId` (ObjectId ref) | Mongoose ref for populate |
| `FriendRequest.receiver_id` (FK) | `FriendRequest.receiverId` (ObjectId ref) | Mongoose ref for populate |
| `FriendRequest.status` (enum) | `FriendRequest.status` (String enum) | Same values |
| `@@unique([senderId, receiverId])` | Compound index `{ senderId: 1, receiverId: 1 }` unique | Same constraint |

### Query Migration Mapping

| Operation | Prisma | Mongoose |
|-----------|--------|----------|
| Find by email | `prisma.user.findUnique({ where: { email } })` | `User.findOne({ email })` |
| Find by ID | `prisma.user.findUnique({ where: { id } })` | `User.findById(id)` |
| Create user | `prisma.user.create({ data })` | `User.create(data)` |
| Find friend request | `prisma.friendRequest.findFirst({ where })` | `FriendRequest.findOne(where)` |
| Find by ID | `prisma.friendRequest.findUnique({ where: { id } })` | `FriendRequest.findById(id)` |
| Create request | `prisma.friendRequest.create({ data })` | `FriendRequest.create(data)` |
| Update request | `prisma.friendRequest.update({ where, data })` | `FriendRequest.findByIdAndUpdate(id, data, { new: true })` |
| Delete request | `prisma.friendRequest.delete({ where: { id } })` | `FriendRequest.deleteOne({ _id: id })` |
| Count | `prisma.friendRequest.count({ where })` | `FriendRequest.countDocuments(where)` |
| Find with include | `prisma.friendRequest.findMany({ include })` | `FriendRequest.find(where).populate(...)` |
| Skip/take | `skip, take` | `.skip(n).limit(n)` |
| Order by | `orderBy: { createdAt: "desc" }` | `.sort({ createdAt: -1 })` |

## Error Handling

Error handling remains unchanged from the existing implementation. The same custom error classes (`ConflictError`, `NotFoundError`, `ForbiddenError`, `ValidationError`, `UnauthorizedError`) are thrown by services and middleware, and caught by the centralized `errorHandler` middleware.

### Mongoose-Specific Error Handling

| Mongoose Error | Mapped Application Error | Scenario |
|---------------|-------------------------|----------|
| `MongoServerError` (code 11000) | `ConflictError` | Duplicate key violation (e.g., duplicate email, duplicate friend request) |
| `CastError` (invalid ObjectId) | `NotFoundError` | Invalid ID format passed to `findById` |
| `ValidationError` (Mongoose) | `ValidationError` (App) | Schema validation failure |
| Connection failure | Process exit with error log | Startup connection failure |

### Connection Error Strategy

```typescript
// On startup: fail fast
mongoose.connect(MONGODB_URI).catch((error) => {
  console.error("MongoDB connection error:", error);
  process.exit(1);
});
```

### ObjectId Validation

When a route parameter is expected to be a MongoDB ObjectId (e.g., `:id` in PUT `/friends-request/:id`), invalid ObjectId strings will cause Mongoose to throw a `CastError`. This is caught and converted to a `NotFoundError` to maintain the same 404 behavior as the PostgreSQL implementation (which returned 404 for non-existent UUIDs).

## Testing Strategy

### Why Property-Based Testing Does Not Apply

This migration replaces one data access layer (Prisma/PostgreSQL) with another (Mongoose/MongoDB) while preserving identical API behavior. The changes are:

- **CRUD operations** — database reads/writes with no new transformation logic
- **Configuration changes** — connection strings, environment variables
- **Query translation** — Prisma syntax → Mongoose syntax (same semantics)
- **Code documentation** — comments (not testable)

There are no new pure functions, parsers, serializers, or algorithms being introduced. The business logic (password hashing, JWT signing, pagination calculation) remains unchanged. Property-based testing is not appropriate for this feature.

### Recommended Testing Approach

#### Integration Tests (Primary)

Integration tests against a real MongoDB instance (or MongoDB Memory Server for CI) verify behavior parity:

1. **Auth endpoints**: Register with valid/invalid data, login with correct/incorrect credentials, duplicate email handling
2. **Friend request endpoints**: Send request, duplicate prevention, self-request prevention, re-request after rejection, respond to request (accept/reject), authorization checks, already-processed checks
3. **Friend list endpoints**: Pagination, name filtering (case-insensitive), sorting, empty results
4. **Incoming requests endpoint**: Pagination, ordering by createdAt descending
5. **Auth middleware**: Valid token, expired token, invalid token, missing token, deleted user

#### Example-Based Unit Tests

- `connectDatabase()` — verify it calls `mongoose.connect()` with correct URI
- ObjectId to string conversion in service responses
- Mongoose schema validation (required fields, maxlength, enum values, unique index)
- Error mapping (MongoServerError 11000 → ConflictError, CastError → NotFoundError)

#### Smoke Tests

- Application starts successfully with valid MONGODB_URI
- Application fails gracefully with invalid MONGODB_URI
- All six endpoints are reachable and return expected status codes

### Test Tools

- **Test runner**: Jest or Vitest (whichever is already configured or preferred)
- **MongoDB for tests**: `mongodb-memory-server` for isolated, fast integration tests
- **HTTP testing**: `supertest` for endpoint-level integration tests

### Test Coverage Goals

| Area | Coverage Type | Priority |
|------|--------------|----------|
| Auth service (register/login) | Integration | High |
| Friend service (all operations) | Integration | High |
| Auth middleware | Integration | High |
| Database connection | Unit + Smoke | Medium |
| Schema validation | Unit | Medium |
| Error mapping | Unit | Medium |
| Code comments existence | Manual review | Low |

