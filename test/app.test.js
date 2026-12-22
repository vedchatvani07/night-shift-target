"use strict";

const { describe, it, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { createApp } = require("../src/app");
const store = require("../src/store");

let server;
let baseUrl;

before(async () => {
  server = createApp();
  await new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => {
    server.close(resolve);
  });
});

beforeEach(() => {
  store.clearTodos();
});

describe("Todo API", () => {
  it("GET /health returns ok", async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: "ok" });
  });

  it("GET /todos returns empty array initially", async () => {
    const res = await fetch(`${baseUrl}/todos`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, []);
  });

  it("POST /todos creates a todo and GET /todos/:id retrieves it", async () => {
    const createRes = await fetch(`${baseUrl}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Buy milk" })
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.title, "Buy milk");
    assert.equal(created.completed, false);
    assert.equal(typeof created.id, "number");

    const getRes = await fetch(`${baseUrl}/todos/${created.id}`);
    assert.equal(getRes.status, 200);
    const fetched = await getRes.json();
    assert.deepEqual(fetched, created);
  });

  it("POST /todos returns 400 when title is missing or invalid", async () => {
    const res = await fetch(`${baseUrl}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "   " })
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, "Todo title is required");
  });

  it("POST /todos returns 400 on malformed JSON", async () => {
    const res = await fetch(`${baseUrl}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error, "Invalid JSON body");
  });

  it("PATCH /todos/:id updates title and completed", async () => {
    const createRes = await fetch(`${baseUrl}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Write tests" })
    });
    const created = await createRes.json();

    const patchRes = await fetch(`${baseUrl}/todos/${created.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Write more tests", completed: true })
    });
    assert.equal(patchRes.status, 200);
    const updated = await patchRes.json();
    assert.equal(updated.title, "Write more tests");
    assert.equal(updated.completed, true);
  });

  it("DELETE /todos/:id removes a todo and returns 404 afterwards", async () => {
    const createRes = await fetch(`${baseUrl}/todos`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "Clean up" })
    });
    const created = await createRes.json();

    const delRes = await fetch(`${baseUrl}/todos/${created.id}`, {
      method: "DELETE"
    });
    assert.equal(delRes.status, 204);

    const getRes = await fetch(`${baseUrl}/todos/${created.id}`);
    assert.equal(getRes.status, 404);
  });

  it("returns 404 for unknown todo id", async () => {
    const res = await fetch(`${baseUrl}/todos/999`);
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.error, "Todo not found");
  });
});
