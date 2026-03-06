const API_BASE = '/api';

const elements = {
    todoInput: document.getElementById('todoInput'),
    addBtn: document.getElementById('addBtn'),
    todoList: document.getElementById('todoList'),
    errorMessage: document.getElementById('errorMessage'),
    loadingMessage: document.getElementById('loadingMessage')
};

let isLoading = false;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    loadTodos();
    setupEventListeners();
});

function setupEventListeners() {
    elements.addBtn.addEventListener('click', handleAddTodo);
    elements.todoInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAddTodo();
        }
    });
}

// API Functions
async function loadTodos() {
    try {
        showLoading(true);
        hideError();

        const response = await fetch(`${API_BASE}/todos`);

        if (!response.ok) {
            throw new Error('Failed to load todos');
        }

        const todos = await response.json();
        renderTodos(todos);
    } catch (error) {
        showError('Failed to load todos. Please check if the server is running.');
        console.error('Load todos error:', error);
    } finally {
        showLoading(false);
    }
}

async function handleAddTodo() {
    const title = elements.todoInput.value.trim();

    if (!title) {
        showError('Please enter a todo title');
        return;
    }

    try {
        setButtonLoading(true);
        hideError();

        const response = await fetch(`${API_BASE}/todos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ title })
        });

        if (!response.ok) {
            throw new Error('Failed to create todo');
        }

        elements.todoInput.value = '';
        await loadTodos();
    } catch (error) {
        showError('Failed to add todo. Please try again.');
        console.error('Add todo error:', error);
    } finally {
        setButtonLoading(false);
    }
}

async function toggleTodo(id, completed) {
    try {
        hideError();

        const response = await fetch(`${API_BASE}/todos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ completed: !completed })
        });

        if (!response.ok) {
            throw new Error('Failed to update todo');
        }

        await loadTodos();
    } catch (error) {
        showError('Failed to update todo. Please try again.');
        console.error('Toggle todo error:', error);
    }
}

async function deleteTodo(id) {
    try {
        hideError();

        const response = await fetch(`${API_BASE}/todos/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            throw new Error('Failed to delete todo');
        }

        await loadTodos();
    } catch (error) {
        showError('Failed to delete todo. Please try again.');
        console.error('Delete todo error:', error);
    }
}

// Render Functions
function renderTodos(todos) {
    elements.todoList.innerHTML = '';

    if (todos.length === 0) {
        elements.todoList.innerHTML = '<li class="empty-state">No todos yet. Add one above!</li>';
        return;
    }

    todos.forEach(todo => {
        const li = createTodoElement(todo);
        elements.todoList.appendChild(li);
    });
}

function createTodoElement(todo) {
    const li = document.createElement('li');
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodo(todo.id, todo.completed));

    const title = document.createElement('span');
    title.className = 'todo-title';
    title.textContent = todo.title;

    const actions = document.createElement('div');
    actions.className = 'todo-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'edit-btn';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => enterEditMode(li, todo));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-btn';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    li.appendChild(checkbox);
    li.appendChild(title);
    li.appendChild(actions);

    return li;
}

function enterEditMode(li, todo) {
    const titleSpan = li.querySelector('.todo-title');
    const actions = li.querySelector('.todo-actions');

    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'edit-input';
    input.value = todo.title;

    titleSpan.replaceWith(input);
    input.focus();

    actions.innerHTML = '';

    const saveBtn = document.createElement('button');
    saveBtn.className = 'save-btn';
    saveBtn.textContent = 'Save';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'cancel-btn';
    cancelBtn.textContent = 'Cancel';

    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);

    function save() {
        const newTitle = input.value.trim();
        if (!newTitle) {
            showError('Title cannot be empty');
            return;
        }
        updateTodo(todo.id, newTitle);
    }

    function cancel() {
        const span = document.createElement('span');
        span.className = 'todo-title';
        span.textContent = todo.title;
        input.replaceWith(span);

        actions.innerHTML = '';
        const editBtn = document.createElement('button');
        editBtn.className = 'edit-btn';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', () => enterEditMode(li, todo));

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = 'Delete';
        deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

        actions.appendChild(editBtn);
        actions.appendChild(deleteBtn);
    }

    saveBtn.addEventListener('click', save);
    cancelBtn.addEventListener('click', cancel);

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') save();
        if (e.key === 'Escape') cancel();
    });
}

async function updateTodo(id, title) {
    try {
        hideError();

        const response = await fetch(`${API_BASE}/todos/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ title })
        });

        if (!response.ok) {
            throw new Error('Failed to update todo');
        }

        await loadTodos();
    } catch (error) {
        showError('Failed to update todo. Please try again.');
        console.error('Update todo error:', error);
    }
}

// UI Helper Functions
function showLoading(show) {
    isLoading = show;
    elements.loadingMessage.classList.toggle('show', show);
    elements.todoList.style.display = show ? 'none' : 'block';
}

function setButtonLoading(loading) {
    elements.addBtn.disabled = loading;
    elements.addBtn.textContent = loading ? 'Adding...' : 'Add';
}

function showError(message) {
    elements.errorMessage.textContent = message;
    elements.errorMessage.classList.add('show');
    setTimeout(hideError, 5000);
}

function hideError() {
    elements.errorMessage.classList.remove('show');
}
