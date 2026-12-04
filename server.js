const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const countries = require("./country.json");
const students = require("./students.json");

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

function json(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json" });
  response.end(JSON.stringify(data));
}

async function readJson(request) {
  let body = "";
  request.setEncoding("utf8");
  for await (const chunk of request) body += chunk;
  return JSON.parse(body);
}

async function handleRequest(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PUT, PATCH, DELETE, OPTIONS"
  );
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  const { method } = request;
  const { pathname, searchParams } = new URL(request.url, "http://localhost");
  const match = /^\/todos\/([0-9]+)$/.exec(pathname);

  if (method === "OPTIONS") {
    response.writeHead(204);
    return response.end();
  }

  if (method === "GET" && pathname === "/") {
    return json(response, 200, { message: "Try GET /todos" });
  }

  if (method === "GET" && pathname === "/countries") {
    const name = (searchParams.get("name") ?? "").trim().toLowerCase();
    const results = countries.filter((country) =>
      country.name.toLowerCase().includes(name)
    );
    return json(response, 200, results);
  }

  if (method === "GET" && pathname === "/students") {
    const name = (searchParams.get("name") ?? "").trim().toLowerCase();
    const results = students.filter((student) =>
      student.fullName.toLowerCase().includes(name)
    );
    return json(response, 200, results);
  }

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

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error(error);
    json(response, 500, { error: "Could not read or save todos" });
  });
});

const port = process.env.PORT || 4001;
server.listen(Number(port), "127.0.0.1", () => {
  console.log(`API ready at http://localhost:${server.address().port}/todos`);
});
