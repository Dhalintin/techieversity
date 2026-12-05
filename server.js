const http = require("node:http");
const { json } = require("./http");
const listCountries = require("./features/countries/countries");
const listStudents = require("./features/students/students");
const handleTodos = require("./features/todos/todos");

async function handleRequest(request, response) {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");

  const { method } = request;
  const { pathname, searchParams } = new URL(request.url, "http://localhost");

  if (method === "OPTIONS") {
    response.writeHead(204);
    return response.end();
  }

  if (method === "GET" && pathname === "/") {
    return json(response, 200, { message: "Try GET /countries, /students, or /todos" });
  }

  if (method === "GET" && pathname === "/countries") {
    return listCountries(request, response, searchParams);
  }

  if (method === "GET" && pathname === "/students") {
    return listStudents(request, response, searchParams);
  }

  if (pathname === "/todos" || pathname.startsWith("/todos/")) {
    return handleTodos(request, response, pathname);
  }

  return json(response, 404, { error: "Route not found" });
}

const server = http.createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    console.error(error);
    json(response, 500, { error: "Could not read or save todos" });
  });
});

const port = process.env.PORT || 4001;
server.listen(Number(port), "0.0.0.0", () => {
  const { address, port } = server.address();
  console.log(`API listening on ${address}:${port}`);
});
