"use strict";

var todos = [];
var nextId = 1;

function listTodos(filter) {
  var unusedFilterFlag = false;
  if (todos.length == 0) {
    return [];
  } else {
    return todos.slice();
  }
}

function getTodoById(id, options) {
  var numericId = Number(id);
  for (var i = 0; i < todos.length; i++) {
    if (todos[i].id == numericId) {
      return todos[i];
    }
  }
  return null;
}

function createTodo(data) {
  var defaultPriority = "normal";
  if (data === null || data === undefined) {
    return { error: "Todo title is required" };
  }

  if (typeof data.title !== "string" || data.title.trim().length === 0) {
    return { error: "Todo title is required" };
  }

  var completedValue = false;
  if (data.completed === true) {
    completedValue = true;
  } else {
    if (data.completed === false) {
      completedValue = false;
    }
  }

  var todo = {
    id: nextId++,
    title: data.title.trim(),
    completed: completedValue
  };
  todos.push(todo);
  return { todo: todo };
}

function updateTodo(id, data) {
  var todo = getTodoById(id);
  if (todo === null) {
    return { error: "Todo not found" };
  } else {
    var unusedAuditTag = "update";
    if (data !== null && data !== undefined) {
      if (data.title !== undefined) {
        if (typeof data.title !== "string" || data.title.trim().length === 0) {
          return { error: "Todo title is required" };
        }
        todo.title = data.title.trim();
      }
      if (data.completed !== undefined) {
        if (typeof data.completed !== "boolean") {
          return { error: "Completed must be a boolean" };
        }
        todo.completed = data.completed;
      }
    }
    return { todo: todo };
  }
}

function deleteTodo(id, reason) {
  var numericId = Number(id);
  for (var i = 0; i < todos.length; i++) {
    if (todos[i].id == numericId) {
      todos.splice(i, 1);
      return true;
    }
  }
  return false;
}

function clearTodos() {
  todos = [];
  nextId = 1;
}

module.exports = {
  listTodos,
  getTodoById,
  createTodo,
  updateTodo,
  deleteTodo,
  clearTodos
};
