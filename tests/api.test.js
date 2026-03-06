const request = require('supertest');
const express = require('express');
const cors = require('cors');
const { v4: uuidv4 } = require('uuid');

// Mock uuid to make tests predictable
jest.mock('uuid');

// Create test app instance
function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  let todos = [];

  // GET /api/todos - Get all todos
  app.get('/api/todos', (req, res) => {
    res.json(todos);
  });

  // POST /api/todos - Create a new todo
  app.post('/api/todos', (req, res) => {
    const { title } = req.body;

    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required and must be a non-empty string' });
    }

    const newTodo = {
      id: uuidv4(),
      title: title.trim(),
      completed: false,
      createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    res.status(201).json(newTodo);
  });

  // PUT /api/todos/:id - Update a todo
  app.put('/api/todos/:id', (req, res) => {
    const { id } = req.params;
    const { title, completed } = req.body;

    const todoIndex = todos.findIndex(todo => todo.id === id);

    if (todoIndex === -1) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    // Validate inputs if provided
    if (title !== undefined) {
      if (typeof title !== 'string' || title.trim() === '') {
        return res.status(400).json({ error: 'Title must be a non-empty string' });
      }
      todos[todoIndex].title = title.trim();
    }

    if (completed !== undefined) {
      if (typeof completed !== 'boolean') {
        return res.status(400).json({ error: 'Completed must be a boolean' });
      }
      todos[todoIndex].completed = completed;
    }

    res.json(todos[todoIndex]);
  });

  // DELETE /api/todos/:id - Delete a todo
  app.delete('/api/todos/:id', (req, res) => {
    const { id } = req.params;

    const todoIndex = todos.findIndex(todo => todo.id === id);

    if (todoIndex === -1) {
      return res.status(404).json({ error: 'Todo not found' });
    }

    const deletedTodo = todos.splice(todoIndex, 1)[0];
    res.json(deletedTodo);
  });

  // Error handling middleware
  app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
  });

  // Reset function for tests
  app.resetTodos = () => { todos = []; };

  return app;
}

describe('Todo API Tests', () => {
  let app;

  beforeEach(() => {
    app = createApp();
    // Mock uuid to return predictable IDs
    uuidv4.mockReturnValue('test-uuid-123');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/todos', () => {
    test('should return empty array initially', async () => {
      const response = await request(app).get('/api/todos');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    test('should return all todos', async () => {
      // Create two todos
      await request(app)
        .post('/api/todos')
        .send({ title: 'First todo' });

      uuidv4.mockReturnValue('test-uuid-456');
      await request(app)
        .post('/api/todos')
        .send({ title: 'Second todo' });

      const response = await request(app).get('/api/todos');

      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(2);
      expect(response.body[0].title).toBe('First todo');
      expect(response.body[1].title).toBe('Second todo');
    });
  });

  describe('POST /api/todos', () => {
    test('should create todo with valid data', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({ title: 'New todo' });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        id: 'test-uuid-123',
        title: 'New todo',
        completed: false
      });
      expect(response.body.createdAt).toBeDefined();
    });

    test('should trim whitespace from title', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({ title: '  Trimmed todo  ' });

      expect(response.status).toBe(201);
      expect(response.body.title).toBe('Trimmed todo');
    });

    test('should reject empty title', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({ title: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title is required and must be a non-empty string');
    });

    test('should reject whitespace-only title', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({ title: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title is required and must be a non-empty string');
    });

    test('should reject missing title', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title is required and must be a non-empty string');
    });

    test('should reject non-string title', async () => {
      const response = await request(app)
        .post('/api/todos')
        .send({ title: 123 });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title is required and must be a non-empty string');
    });
  });

  describe('PUT /api/todos/:id', () => {
    let todoId;

    beforeEach(async () => {
      // Create a todo to update
      const response = await request(app)
        .post('/api/todos')
        .send({ title: 'Original todo' });
      todoId = response.body.id;
    });

    test('should update todo title', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Updated title' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Updated title');
      expect(response.body.completed).toBe(false);
    });

    test('should toggle completed status', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ completed: true });

      expect(response.status).toBe(200);
      expect(response.body.completed).toBe(true);
      expect(response.body.title).toBe('Original todo');
    });

    test('should update both title and completed', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'New title', completed: true });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('New title');
      expect(response.body.completed).toBe(true);
    });

    test('should trim whitespace from updated title', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: '  Trimmed update  ' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Trimmed update');
    });

    test('should reject empty title update', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: '' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title must be a non-empty string');
    });

    test('should reject whitespace-only title update', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: '   ' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Title must be a non-empty string');
    });

    test('should reject non-boolean completed value', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ completed: 'true' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBe('Completed must be a boolean');
    });

    test('should handle non-existent todo ID', async () => {
      const response = await request(app)
        .put('/api/todos/non-existent-id')
        .send({ title: 'Updated' });

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Todo not found');
    });

    test('should allow partial updates', async () => {
      // Update only completed
      const response1 = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ completed: true });

      expect(response1.status).toBe(200);
      expect(response1.body.title).toBe('Original todo');
      expect(response1.body.completed).toBe(true);

      // Update only title
      const response2 = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'New title' });

      expect(response2.status).toBe(200);
      expect(response2.body.title).toBe('New title');
      expect(response2.body.completed).toBe(true);
    });

    test('should update title and return updated todo object', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Brand new title' });

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(todoId);
      expect(response.body.title).toBe('Brand new title');
      expect(response.body.completed).toBeDefined();
      expect(response.body.createdAt).toBeDefined();
    });

    test('should not change completed status when only updating title', async () => {
      // First mark as completed
      await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ completed: true });

      // Then update only title
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Title changed' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Title changed');
      expect(response.body.completed).toBe(true);
    });

    test('should not change createdAt when updating title', async () => {
      // Get original createdAt
      const getResponse = await request(app).get('/api/todos');
      const originalCreatedAt = getResponse.body[0].createdAt;

      // Update title
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Changed title' });

      expect(response.status).toBe(200);
      expect(response.body.createdAt).toBe(originalCreatedAt);
    });

    test('should update both title and completed simultaneously', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'New title', completed: true });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('New title');
      expect(response.body.completed).toBe(true);
    });

    test('should succeed when updating title to the same value', async () => {
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: 'Original todo' });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe('Original todo');
    });

    test('should succeed with a very long title', async () => {
      const longTitle = 'A'.repeat(1000);
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: longTitle });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe(longTitle);
    });

    test('should succeed with special characters in title', async () => {
      const specialTitle = '<script>alert("xss")</script> & "quotes" \'single\' 中文 émojis 🎉 \n\ttabs';
      const response = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ title: specialTitle });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe(specialTitle);
    });
  });

  describe('DELETE /api/todos/:id', () => {
    let todoId;

    beforeEach(async () => {
      // Create a todo to delete
      const response = await request(app)
        .post('/api/todos')
        .send({ title: 'Todo to delete' });
      todoId = response.body.id;
    });

    test('should delete existing todo', async () => {
      const response = await request(app)
        .delete(`/api/todos/${todoId}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(todoId);
      expect(response.body.title).toBe('Todo to delete');

      // Verify todo is deleted
      const getResponse = await request(app).get('/api/todos');
      expect(getResponse.body).toHaveLength(0);
    });

    test('should handle non-existent todo ID', async () => {
      const response = await request(app)
        .delete('/api/todos/non-existent-id');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Todo not found');
    });

    test('should return deleted todo data', async () => {
      const response = await request(app)
        .delete(`/api/todos/${todoId}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: todoId,
        title: 'Todo to delete',
        completed: false
      });
      expect(response.body.createdAt).toBeDefined();
    });
  });

  describe('Error Handling', () => {
    test('should return 400 for invalid JSON', async () => {
      const response = await request(app)
        .post('/api/todos')
        .set('Content-Type', 'application/json')
        .send('invalid json');

      expect(response.status).toBe(400);
    });

    test('should return 404 for non-existent routes', async () => {
      const response = await request(app).get('/api/nonexistent');

      expect(response.status).toBe(404);
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete CRUD workflow', async () => {
      // Create
      const createResponse = await request(app)
        .post('/api/todos')
        .send({ title: 'Integration test todo' });

      expect(createResponse.status).toBe(201);
      const todoId = createResponse.body.id;

      // Read
      const readResponse = await request(app).get('/api/todos');
      expect(readResponse.status).toBe(200);
      expect(readResponse.body).toHaveLength(1);

      // Update
      const updateResponse = await request(app)
        .put(`/api/todos/${todoId}`)
        .send({ completed: true });

      expect(updateResponse.status).toBe(200);
      expect(updateResponse.body.completed).toBe(true);

      // Delete
      const deleteResponse = await request(app)
        .delete(`/api/todos/${todoId}`);

      expect(deleteResponse.status).toBe(200);

      // Verify deletion
      const finalReadResponse = await request(app).get('/api/todos');
      expect(finalReadResponse.body).toHaveLength(0);
    });

    test('should handle multiple todos independently', async () => {
      // Create multiple todos
      uuidv4.mockReturnValueOnce('id-1');
      await request(app).post('/api/todos').send({ title: 'Todo 1' });

      uuidv4.mockReturnValueOnce('id-2');
      await request(app).post('/api/todos').send({ title: 'Todo 2' });

      uuidv4.mockReturnValueOnce('id-3');
      await request(app).post('/api/todos').send({ title: 'Todo 3' });

      // Update one
      await request(app).put('/api/todos/id-2').send({ completed: true });

      // Delete one
      await request(app).delete('/api/todos/id-1');

      // Verify state
      const response = await request(app).get('/api/todos');
      expect(response.body).toHaveLength(2);
      expect(response.body[0].id).toBe('id-2');
      expect(response.body[0].completed).toBe(true);
      expect(response.body[1].id).toBe('id-3');
      expect(response.body[1].completed).toBe(false);
    });
  });
});

