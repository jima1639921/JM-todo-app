# Todo API Documentation

Base URL: `http://localhost:3000`

## Endpoints

### 1. Get All Todos

**Endpoint:** `GET /api/todos`

**Description:** Retrieves all todos from the server.

**Request:**
- Method: GET
- Headers: None required
- Body: None

**Response:**
- Status: 200 OK
- Body: Array of todo objects

**Example Response:**
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Buy groceries",
    "completed": false,
    "createdAt": "2026-03-06T10:30:00.000Z"
  },
  {
    "id": "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
    "title": "Finish project",
    "completed": true,
    "createdAt": "2026-03-06T09:15:00.000Z"
  }
]
```

---

### 2. Create New Todo

**Endpoint:** `POST /api/todos`

**Description:** Creates a new todo item.

**Request:**
- Method: POST
- Headers: `Content-Type: application/json`
- Body: JSON object with todo data

**Request Body:**
```json
{
  "title": "Buy groceries"
}
```

**Response:**
- Status: 201 Created
- Body: Created todo object

**Example Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Buy groceries",
  "completed": false,
  "createdAt": "2026-03-06T10:30:00.000Z"
}
```

**Error Responses:**
- Status: 400 Bad Request
```json
{
  "error": "Title is required and must be a non-empty string"
}
```

---

### 3. Update Todo

**Endpoint:** `PUT /api/todos/:id`

**Description:** Updates an existing todo item. Can update title, completed status, or both.

**Request:**
- Method: PUT
- Headers: `Content-Type: application/json`
- URL Parameters: `id` (string, UUID)
- Body: JSON object with fields to update

**Request Body (toggle completed):**
```json
{
  "completed": true
}
```

**Request Body (edit title):**
```json
{
  "title": "Buy groceries and cook dinner"
}
```

**Request Body (update both):**
```json
{
  "title": "Buy groceries and cook dinner",
  "completed": true
}
```

**Response:**
- Status: 200 OK
- Body: Updated todo object

**Example Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Buy groceries and cook dinner",
  "completed": true,
  "createdAt": "2026-03-06T10:30:00.000Z"
}
```

**Error Responses:**
- Status: 404 Not Found
```json
{
  "error": "Todo not found"
}
```

- Status: 400 Bad Request
```json
{
  "error": "Title must be a non-empty string"
}
```
or
```json
{
  "error": "Completed must be a boolean"
}
```

---

### 4. Delete Todo

**Endpoint:** `DELETE /api/todos/:id`

**Description:** Deletes a todo item by ID.

**Request:**
- Method: DELETE
- URL Parameters: `id` (string, UUID)
- Body: None

**Response:**
- Status: 200 OK
- Body: Deleted todo object

**Example Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Buy groceries",
  "completed": false,
  "createdAt": "2026-03-06T10:30:00.000Z"
}
```

**Error Responses:**
- Status: 404 Not Found
```json
{
  "error": "Todo not found"
}
```

---

## Data Structure

### Todo Object

```javascript
{
  id: string,        // UUID v4 format
  title: string,     // Non-empty string
  completed: boolean, // true or false
  createdAt: string  // ISO 8601 timestamp
}
```

---

## Status Codes

- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request data
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## CORS

CORS is enabled for all origins to allow frontend integration.

---

## Installation & Usage

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

3. Server runs on `http://localhost:3000`
