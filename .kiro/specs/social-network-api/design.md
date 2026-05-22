# Design Document: Social Network API

## Overview

A RESTful API for a Social Network application providing user registration/authentication and friend request management. The system is built with Node.js, TypeScript, Express.js, PostgreSQL (via Prisma ORM), and JWT-based authentication. It follows a modular architecture with clear separation between routing, business logic, data access, and validation layers.

The API supports:
- User registration with password hashing (bcrypt)
- User login with JWT token issuance (24h expiry)
- Sending friend requests with duplicate/self-request prevention
- Accepting/rejecting friend requests with authorization checks
- Listing friends with pagination, filtering, and sorting
- Listing incoming friend requests with pagination

## Architecture

```mermaid
graph TD
    Client[Client] -->|HTTP Request| Router[Express Router]
    Router -->|Route Matching| Middleware[Auth Middleware]
    Middleware -->|Validated Request| Controller[Controller]
    Controller -->|Business Logic| Service[Service Layer]
    Service -->|Data Access| Prisma[Prisma ORM]
    Prisma -->|SQL| DB[(PostgreSQL)]
    
    Controller -->|Validation| Validator[Validators]
    Service -->|Error| ErrorHandler[Error Handler Middleware]
```

### Layered Architecture

1. **Routes Layer** — Defines HTTP endpoints and maps them to controllers
2. **Middleware Layer** — Handles authentication, error handling, and request preprocessing
3. **Controller Layer** — Receives requests, invokes validators, delegates to services, formats responses
4. **Service Layer** — Contains business logic, enforces rules, interacts with Prisma
5. **Validator Layer** — Input validation and sanitization
6. **Types Layer** — TypeScript interfaces and type definitions
7. **Config Layer** — Environment variables, constants, database configuration

### Request Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Router
    participant A as Auth Middleware
    participant V as Validator
    participant Ctrl as Controller
    participant S as Service
    participant DB as PostgreSQL

    C->>R: HTTP Request
    R->>A: Protected route check
    A->>A: Verify JWT token
    A->>Ctrl: Attach user to request
    Ctrl->>V: Validate input
    V-->>Ctrl: Validation result
    Ctrl->>S: Call service method
    S->>DB: Query/Mutate
    DB-->>S: Result
    S-->>Ctrl: Business result
    Ctrl-->>C: JSON Response
```

## Components and Interfaces

### Project Structure

```
src/
├── app.ts                    # Express app setup
├── server.ts                 # Server entry point
├── config/
│   ├── database.ts           # Prisma client instance
│   └── environment.ts        # Environment variable loading
├── routes/
│   ├── index.ts              # Route aggregator
│   ├── auth-routes.ts        # /register, /login
│   └── friend-routes.ts      # /friends, /friend, /friends-request
├── controllers/
│   ├── auth-controller.ts    # Registration and login handlers
│   └── friend-controller.ts  # Friend request and list handlers
├── services/
│   ├── auth-service.ts       # Auth business logic
│   └── friend-service.ts     # Friend request business logic
├── middleware/
│   ├── auth-middleware.ts    # JWT verification
│   └── error-middleware.ts   # Global error handler
├── validators/
│   ├── auth-validator.ts     # Registration/login validation
│   └── friend-validator.ts   # Friend request validation
├── types/
│   ├── index.ts              # Shared types
│   ├── auth-types.ts         # Auth-related interfaces
│   └── friend-types.ts       # Friend-related interfaces
├── errors/
│   └── app-error.ts          # Custom error classes
└── utils/
    └── pagination.ts         # Pagination helper
```

### API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /register | No | Register a new user |
| POST | /login | No | Login and receive JWT |
| POST | /friend | Yes | Send a friend request |
| PUT | /friends-request/:id | Yes | Accept or reject a friend request |
| GET | /friends | Yes | List friends (paginated, filtered, sorted) |
| GET | /friends-request | Yes | List incoming friend requests (paginated) |

### Controller Interfaces

```typescript
interface AuthController {
  register(req: Request, res: Response, next: NextFunction): Promise<void>;
  login(req: Request, res: Response, next: NextFunction): Promise<void>;
}

interface FriendController {
  sendFriendRequest(req: Request, res: Response, next: NextFunction): Promise<void>;
  respondToFriendRequest(req: Request, res: Response, next: NextFunction): Promise<void>;
  listFriends(req: Request, res: Response, next: NextFunction): Promise<void>;
  listIncomingRequests(req: Request, res: Response, next: NextFunction): Promise<void>;
}
```

### Service Interfaces

```typescript
interface AuthService {
  register(data: RegisterInput): Promise<UserResponse>;
  login(data: LoginInput): Promise<{ token: string }>;
}

interface FriendService {
  sendRequest(senderId: string, receiverId: string): Promise<FriendRequestResponse>;
  respondToRequest(userId: string, requestId: string, status: "accepted" | "rejected"): Promise<FriendRequestResponse>;
  listFriends(userId: string, query: ListFriendsQuery): Promise<PaginatedResponse<FriendResponse>>;
  listIncomingRequests(userId: string, query: PaginationQuery): Promise<PaginatedResponse<IncomingRequestResponse>>;
}
```

### Middleware Interfaces

```typescript
interface AuthMiddleware {
  authenticate(req: Request, res: Response, next: NextFunction): Promise<void>;
}
```

## Data Models

### Prisma Schema

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id                String          @id @default(uuid())
  name              String          @db.VarChar(100)
  email             String          @unique @db.VarChar(255)
  password          String          @db.VarChar(255)
  createdAt         DateTime        @default(now()) @map("created_at")
  updatedAt         DateTime        @updatedAt @map("updated_at")
  sentRequests      FriendRequest[] @relation("SentRequests")
  receivedRequests  FriendRequest[] @relation("ReceivedRequests")

  @@map("users")
}

model FriendRequest {
  id         String              @id @default(uuid())
  senderId   String              @map("sender_id")
  receiverId String              @map("receiver_id")
  status     FriendRequestStatus @default(PENDING)
  createdAt  DateTime            @default(now()) @map("created_at")
  updatedAt  DateTime            @updatedAt @map("updated_at")
  sender     User                @relation("SentRequests", fields: [senderId], references: [id])
  receiver   User                @relation("ReceivedRequests", fields: [receiverId], references: [id])

  @@unique([senderId, receiverId])
  @@map("friend_requests")
}

enum FriendRequestStatus {
  PENDING
  ACCEPTED
  REJECTED
}
```

### TypeScript Types

```typescript
interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  email: string;
  password: string;
}

interface UserResponse {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
}

interface FriendRequestResponse {
  id: string;
  senderId: string;
  receiverId: string;
  status: string;
  createdAt: Date;
}

interface FriendResponse {
  id: string;
  name: string;
  email: string;
}

interface IncomingRequestResponse {
  id: string;
  sender: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: Date;
}

interface ListFriendsQuery {
  page?: number;
  limit?: number;
  name?: string;
  sort?: string;
}

interface PaginationQuery {
  page?: number;
  limit?: number;
}

interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    page: number;
    totalPages: number;
    limit: number;
  };
}

interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: { field: string; message: string }[];
}
```

