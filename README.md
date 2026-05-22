# Social Network API

A RESTful API for a Social Network application built with Node.js, TypeScript, Express.js, MongoDB, and Mongoose ODM. The API provides user authentication, friend request management (send, accept, reject), friend listing with pagination/filtering/sorting, and incoming friend request listing.

## Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js v5
- **Database**: MongoDB
- **ODM**: Mongoose v8
- **Authentication**: JWT (JSON Web Tokens)
- **Password Hashing**: bcrypt

## Project Structure

```
src/
├── app.ts                    # Express app setup
├── server.ts                 # Server entry point
├── config/
│   ├── database.ts           # MongoDB connection via Mongoose
│   └── environment.ts        # Environment variable loading
├── models/
│   ├── index.ts              # Model barrel exports
│   ├── user-model.ts         # Mongoose User schema and model
│   └── friend-request-model.ts # Mongoose FriendRequest schema and model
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

## Setup & Installation

### Prerequisites

- Node.js (v18+)
- MongoDB (local instance or MongoDB Atlas account)

### Installation

```bash
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
MONGODB_URI="mongodb://localhost:27017/social_network"
JWT_SECRET="your-secret-key"
PORT=3000
```

- `MONGODB_URI` — MongoDB connection string (defaults to `mongodb://localhost:27017/social_network` if not set)
- `JWT_SECRET` — Secret key for signing JWT tokens
- `PORT` — Server port (default: 3000)

For MongoDB Atlas, use a connection string like:

```env
MONGODB_URI="mongodb+srv://username:password@cluster.mongodb.net/social_network?retryWrites=true&w=majority"
```

### Database Setup

No manual migration steps are required. Mongoose automatically creates collections and indexes when the application connects to MongoDB for the first time.

### Run Development Server

```bash
npm run dev
```

### Build for Production

```bash
npm run build
npm start
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /register | No | Register a new user |
| POST | /login | No | Login and receive JWT token |
| POST | /friend | Yes | Send a friend request |
| PUT | /friends-request/:id | Yes | Accept or reject a friend request |
| GET | /friends | Yes | List friends (paginated, filtered, sorted) |
| GET | /friends-request | Yes | List incoming friend requests (paginated) |

## API Usage

### Authentication

Protected endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <token>
```

### Register User

```bash
curl -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "password123"}'
```

**Response (201):**
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "createdAt": "2026-05-21T10:00:00.000Z"
  }
}
```

### Login

```bash
curl -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "password123"}'
```

**Response (200):**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### Send Friend Request

```bash
curl -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"receiverId": "507f1f77bcf86cd799439012"}'
```

**Response (201):**
```json
{
  "success": true,
  "message": "Friend request sent successfully",
  "data": {
    "id": "507f1f77bcf86cd799439013",
    "senderId": "507f1f77bcf86cd799439011",
    "receiverId": "507f1f77bcf86cd799439012",
    "status": "PENDING",
    "createdAt": "2026-05-21T10:00:00.000Z"
  }
}
```

### Accept/Reject Friend Request

```bash
curl -X PUT http://localhost:3000/friends-request/<request-id> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"status": "accepted"}'
```

Status can be `"accepted"` or `"rejected"`.

**Response (200):**
```json
{
  "success": true,
  "message": "Friend request updated successfully",
  "data": {
    "id": "507f1f77bcf86cd799439013",
    "senderId": "507f1f77bcf86cd799439011",
    "receiverId": "507f1f77bcf86cd799439012",
    "status": "ACCEPTED",
    "createdAt": "2026-05-21T10:00:00.000Z"
  }
}
```

### List Friends

```bash
curl -X GET "http://localhost:3000/friends?page=1&limit=10&name=john&sort=name:asc" \
  -H "Authorization: Bearer <token>"
```

**Query Parameters:**
- `page` — Page number (default: 1)
- `limit` — Items per page (default: 10, max: 100)
- `name` — Filter by name (case-insensitive partial match)
- `sort` — Sort by field:direction (e.g., `name:asc`, `name:desc`, `createdAt:asc`, `createdAt:desc`)

**Response (200):**
```json
{
  "success": true,
  "message": "Friends retrieved successfully",
  "data": {
    "data": [
      { "id": "507f1f77bcf86cd799439012", "name": "Jane Doe", "email": "jane@example.com" }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "totalPages": 1,
      "limit": 10
    }
  }
}
```

### List Incoming Friend Requests

```bash
curl -X GET "http://localhost:3000/friends-request?page=1&limit=10" \
  -H "Authorization: Bearer <token>"
```

**Response (200):**
```json
{
  "success": true,
  "message": "Friend requests retrieved successfully",
  "data": {
    "data": [
      {
        "id": "507f1f77bcf86cd799439013",
        "sender": { "id": "507f1f77bcf86cd799439011", "name": "John Doe", "email": "john@example.com" },
        "createdAt": "2026-05-21T10:00:00.000Z"
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "totalPages": 1,
      "limit": 10
    }
  }
}
```

## Error Responses

All errors follow a consistent format:

```json
{
  "success": false,
  "message": "Error description",
  "errors": [
    { "field": "email", "message": "Email format is invalid" }
  ]
}
```

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Validation error / Bad request |
| 401 | Unauthorized (missing/invalid/expired token) |
| 403 | Forbidden (not authorized for this action) |
| 404 | Resource not found |
| 409 | Conflict (duplicate email, duplicate request, already friends) |
| 500 | Internal server error |

## Edge Cases Handled

- Cannot send friend request to yourself
- Cannot send duplicate friend requests
- Cannot send request if one already exists in either direction
- Cannot send request to someone who is already a friend
- Can re-send request after a previous rejection
- Cannot accept/reject an already processed request
- Only the receiver can accept/reject a friend request
- Token expiry and invalid token handling
- Deleted user token invalidation
- Pagination boundary handling (page beyond total returns empty list)
- Input validation on all endpoints with field-specific error messages

## Database Schema

### Users Collection

| Field | Type | Constraints |
|-------|------|-------------|
| _id | ObjectId | Primary Key, auto-generated |
| name | String | Required, max 100 characters |
| email | String | Required, unique, max 255 characters |
| password | String | Required, max 255 characters (hashed) |
| createdAt | Date | Auto-generated (timestamps) |
| updatedAt | Date | Auto-updated (timestamps) |

### Friend Requests Collection

| Field | Type | Constraints |
|-------|------|-------------|
| _id | ObjectId | Primary Key, auto-generated |
| senderId | ObjectId | Reference → Users collection |
| receiverId | ObjectId | Reference → Users collection |
| status | String | Enum: PENDING / ACCEPTED / REJECTED |
| createdAt | Date | Auto-generated (timestamps) |
| updatedAt | Date | Auto-updated (timestamps) |

**Compound unique index**: `{ senderId: 1, receiverId: 1 }`

## Step-by-Step API Testing Guide (curl)

Below is a complete walkthrough to test every endpoint and edge case. Run the dev server first:

```bash
npm run dev
```

### Step 1: Register Users

**Register User 1 (John):**
```bash
curl -s -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Doe", "email": "john@example.com", "password": "password123"}'
```

**Register User 2 (Jane):**
```bash
curl -s -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Jane Smith", "email": "jane@example.com", "password": "password123"}'
```

**Register User 3 (Bob):**
```bash
curl -s -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "Bob Wilson", "email": "bob@example.com", "password": "password123"}'
```

> Save the `id` values from each response — you'll need them for friend requests.

### Step 2: Test Registration Validation

**Missing/invalid fields (expect 400):**
```bash
curl -s -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "", "email": "invalid", "password": "short"}'
```

**Duplicate email (expect 409):**
```bash
curl -s -X POST http://localhost:3000/register \
  -H "Content-Type: application/json" \
  -d '{"name": "John Again", "email": "john@example.com", "password": "password123"}'
```

### Step 3: Login

**Login as John:**
```bash
curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "password123"}'
```

> Save the `token` from the response. Use it as `JOHN_TOKEN` below.

**Login as Jane:**
```bash
curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "jane@example.com", "password": "password123"}'
```

> Save as `JANE_TOKEN`.

**Login as Bob:**
```bash
curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "bob@example.com", "password": "password123"}'
```

> Save as `BOB_TOKEN`.

### Step 4: Test Login Validation

**Wrong password (expect 401):**
```bash
curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "john@example.com", "password": "wrongpassword"}'
```

**Non-existent email (expect 401):**
```bash
curl -s -X POST http://localhost:3000/login \
  -H "Content-Type: application/json" \
  -d '{"email": "nobody@example.com", "password": "password123"}'
```

### Step 5: Send Friend Request

**John sends friend request to Jane (expect 201):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "<JANE_ID>"}'
```

> Save the `id` from the response as `REQUEST_ID`.

### Step 6: Test Friend Request Edge Cases

**Self-request — John sends to himself (expect 400):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "<JOHN_ID>"}'
```

**Duplicate request — John sends to Jane again (expect 409):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "<JANE_ID>"}'
```

**Invalid ObjectId (expect 400):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "not-a-valid-id"}'
```

**Non-existent user (expect 404):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "aaaaaaaaaaaaaaaaaaaaaaaa"}'
```

### Step 7: List Incoming Friend Requests

**Jane lists her incoming requests (expect 200):**
```bash
curl -s -X GET "http://localhost:3000/friends-request?page=1&limit=10" \
  -H "Authorization: Bearer <JANE_TOKEN>"
```

### Step 8: Accept Friend Request

**Jane accepts John's request (expect 200):**
```bash
curl -s -X PUT http://localhost:3000/friends-request/<REQUEST_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JANE_TOKEN>" \
  -d '{"status": "accepted"}'
```

### Step 9: Test Respond Edge Cases

**Already processed — Jane tries to reject the same request (expect 400):**
```bash
curl -s -X PUT http://localhost:3000/friends-request/<REQUEST_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JANE_TOKEN>" \
  -d '{"status": "rejected"}'
```

**Forbidden — sender tries to accept own request (expect 403):**

First, Bob sends a request to John:
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <BOB_TOKEN>" \
  -d '{"receiverId": "<JOHN_ID>"}'
```

Then Bob tries to accept it himself:
```bash
curl -s -X PUT http://localhost:3000/friends-request/<BOB_REQUEST_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <BOB_TOKEN>" \
  -d '{"status": "accepted"}'
```

### Step 10: List Friends

**John lists his friends (expect 200 with Jane):**
```bash
curl -s -X GET "http://localhost:3000/friends?page=1&limit=10" \
  -H "Authorization: Bearer <JOHN_TOKEN>"
```

**With name filter:**
```bash
curl -s -X GET "http://localhost:3000/friends?name=jane" \
  -H "Authorization: Bearer <JOHN_TOKEN>"
```

**With sorting:**
```bash
curl -s -X GET "http://localhost:3000/friends?sort=name:asc" \
  -H "Authorization: Bearer <JOHN_TOKEN>"
```

### Step 11: Test Already-Friends Check

**John sends request to Jane again (expect 409 "Already friends"):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"receiverId": "<JANE_ID>"}'
```

### Step 12: Test Re-Request After Rejection

**John rejects Bob's request:**
```bash
curl -s -X PUT http://localhost:3000/friends-request/<BOB_REQUEST_ID> \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <JOHN_TOKEN>" \
  -d '{"status": "rejected"}'
```

**Bob re-sends request to John (expect 201 — allowed after rejection):**
```bash
curl -s -X POST http://localhost:3000/friend \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <BOB_TOKEN>" \
  -d '{"receiverId": "<JOHN_ID>"}'
```

### Step 13: Test Authentication Middleware

**No token (expect 401):**
```bash
curl -s -X GET "http://localhost:3000/friends"
```

**Invalid token (expect 401):**
```bash
curl -s -X GET "http://localhost:3000/friends" \
  -H "Authorization: Bearer invalidtoken123"
```

### Quick Test Script (Bash)

For convenience, you can run all tests with variables:

```bash
# Register users
JOHN=$(curl -s -X POST http://localhost:3000/register -H "Content-Type: application/json" -d '{"name":"John Doe","email":"john@test.com","password":"password123"}')
JANE=$(curl -s -X POST http://localhost:3000/register -H "Content-Type: application/json" -d '{"name":"Jane Smith","email":"jane@test.com","password":"password123"}')

# Extract IDs
JOHN_ID=$(echo $JOHN | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")
JANE_ID=$(echo $JANE | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")

# Login
JOHN_TOKEN=$(curl -s -X POST http://localhost:3000/login -H "Content-Type: application/json" -d '{"email":"john@test.com","password":"password123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")
JANE_TOKEN=$(curl -s -X POST http://localhost:3000/login -H "Content-Type: application/json" -d '{"email":"jane@test.com","password":"password123"}' | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# Send friend request
RESULT=$(curl -s -X POST http://localhost:3000/friend -H "Content-Type: application/json" -H "Authorization: Bearer $JOHN_TOKEN" -d "{\"receiverId\":\"$JANE_ID\"}")
REQUEST_ID=$(echo $RESULT | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['id'])")

# Accept request
curl -s -X PUT http://localhost:3000/friends-request/$REQUEST_ID -H "Content-Type: application/json" -H "Authorization: Bearer $JANE_TOKEN" -d '{"status":"accepted"}'

# List friends
curl -s -X GET "http://localhost:3000/friends" -H "Authorization: Bearer $JOHN_TOKEN" | python3 -m json.tool
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Compile TypeScript to JavaScript |
| `npm start` | Run compiled production build |
