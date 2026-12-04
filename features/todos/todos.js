const fs = require("node:fs");
const path = require("node:path");
const { json, readJson } = require("../../http");

const dataFile = process.env.TODOS_FILE || path.join(__dirname, "todos.json");

function saveTodos(data) {
  const temporaryFile = dataFile + ".tmp";
  fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2) + "\n");
  fs.renameSync(temporaryFile, dataFile);
}

function loadTodos() {
  try {
    return JSON.parse(fs.readFileSync(dataFile, "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;

    const data = {
      nextId: 3,
      todos: [
        { id: 1, title: "Learn fetch", done: false },
        { id: 2, title: "Read a JSON response", done: true },
      ],
    };
    saveTodos(data);
    return data;
  }
}

module.exports = async function handleTodos(request, response, pathname) {
  const { method } = request;
  const match = /^\/todos\/([0-9]+)$/.exec(pathname);
  const isCollection =
    pathname === "/todos" && ["GET", "POST"].includes(method);
  const isItem = match && ["GET", "PUT", "PATCH", "DELETE"].includes(method);
  if (!isCollection && !isItem) {
    return json(response, 404, { error: "Route not found" });
  }

  let body;
  if (["POST", "PUT", "PATCH"].includes(method)) {
    body = await readJson(request).catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json(response, 400, { error: "Send a JSON object" });
    }

    const { title, done } = body;
    const needsTitle = method !== "PATCH" || title !== undefined;
    const needsDone = method === "PUT" || done !== undefined;
    if (needsTitle && (typeof title !== "string" || !title.trim())) {
      return json(response, 400, { error: "Send a non-empty title" });
    }
    if (needsDone && typeof done !== "boolean") {
      return json(response, 400, { error: "Send done as true or false" });
    }
    if (method === "PATCH" && title === undefined && done === undefined) {
      return json(response, 400, { error: "Send title, done, or both" });
    }
  }

  // Read and save without yielding so requests cannot overwrite each other's changes.
  const data = loadTodos();

  if (isCollection) {
    if (method === "GET") return json(response, 200, data.todos);

    const todo = {
      id: data.nextId++,
      title: body.title.trim(),
      done: body.done ?? false,
    };
    data.todos.push(todo);
    saveTodos(data);
    return json(response, 201, todo);
  }

  const id = Number(match[1]);
  const index = data.todos.findIndex((todo) => todo.id === id);
  if (index === -1) return json(response, 404, { error: "Todo not found" });

  const todo = data.todos[index];
  if (method === "GET") return json(response, 200, todo);

  if (method === "DELETE") {
    data.todos.splice(index, 1);
    saveTodos(data);
    response.writeHead(204);
    return response.end();
  }

  if (body.title !== undefined) todo.title = body.title.trim();
  if (body.done !== undefined) todo.done = body.done;
  saveTodos(data);
  return json(response, 200, todo);
}
