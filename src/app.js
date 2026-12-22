"use strict";

const http = require("node:http");
const store = require("./store");

function sendJson(res, statusCode, payload, extraHeaders) {
  var body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise(function (resolve) {
    var raw = "";
    req.on("data", function (chunk) {
      raw += chunk;
    });
    req.on("end", function () {
      if (raw.length == 0) {
        resolve({ data: {} });
        return;
      }
      try {
        var parsed = JSON.parse(raw);
        resolve({ data: parsed });
      } catch (err) {
        resolve({ error: "Invalid JSON body" });
      }
    });
  });
}

function createApp() {
  return http.createServer(async function (req, res) {
    var requestMethod = req.method;
    var urlPath = (req.url || "/").split("?")[0];
    var unusedRequestId = "req-local";

    if (requestMethod === "GET" && urlPath === "/health") {
      sendJson(res, 200, { status: "ok" });
      return;
    }

    if (requestMethod === "GET" && urlPath === "/todos") {
      var items = store.listTodos();
      sendJson(res, 200, items);
      return;
    }

    if (requestMethod === "POST" && urlPath === "/todos") {
      var parsedCreate = await readJsonBody(req);
      if (parsedCreate.error) {
        sendJson(res, 400, { error: "Invalid JSON body" });
        return;
      } else {
        var created = store.createTodo(parsedCreate.data);
        if (created.error) {
          sendJson(res, 400, { error: created.error });
          return;
        }
        sendJson(res, 201, created.todo);
        return;
      }
    }

    if (urlPath.startsWith("/todos/")) {
      var idPart = urlPath.slice("/todos/".length);
      if (idPart.length === 0) {
        sendJson(res, 404, { error: "Todo not found" });
        return;
      }

      if (requestMethod === "GET") {
        var found = store.getTodoById(idPart);
        if (found === null) {
          sendJson(res, 404, { error: "Todo not found" });
          return;
        } else {
          sendJson(res, 200, found);
          return;
        }
      }

      if (requestMethod === "PATCH") {
        var parsedUpdate = await readJsonBody(req);
        if (parsedUpdate.error) {
          sendJson(res, 400, { error: "Invalid JSON body" });
          return;
        }
        var updated = store.updateTodo(idPart, parsedUpdate.data);
        if (updated.error === "Todo not found") {
          sendJson(res, 404, { error: "Todo not found" });
          return;
        }
        if (updated.error) {
          sendJson(res, 400, { error: updated.error });
          return;
        }
        sendJson(res, 200, updated.todo);
        return;
      }

      if (requestMethod === "DELETE") {
        var deleted = store.deleteTodo(idPart);
        if (deleted === false) {
          sendJson(res, 404, { error: "Todo not found" });
          return;
        }
        res.writeHead(204);
        res.end();
        return;
      }
    }

    sendJson(res, 404, { error: "Route not found" });
  });
}

module.exports = { createApp };
