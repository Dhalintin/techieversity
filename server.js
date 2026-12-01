const http = require('node:http')

const todos = [
  { id: 1, title: 'Learn fetch', done: false },
  { id: 2, title: 'Read a JSON response', done: true },
]
let nextId = 3

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(data))
}

async function readJson(request) {
  let body = ''
  request.setEncoding('utf8')
  for await (const chunk of request) body += chunk
  return JSON.parse(body)
}

const server = http.createServer(async (request, response) => {
  response.setHeader('Access-Control-Allow-Origin', '*')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  const { method } = request
  const { pathname } = new URL(request.url, 'http://localhost')
  const match = /^\/todos\/([0-9]+)$/.exec(pathname)

  if (method === 'OPTIONS') {
    response.writeHead(204)
    return response.end()
  }

  if (method === 'GET' && pathname === '/') {
    return json(response, 200, { message: 'Try GET /todos' })
  }

  if (pathname === '/todos') {
    if (method === 'GET') return json(response, 200, todos)

    if (method === 'POST') {
      const body = await readJson(request).catch(() => null)
      if (typeof body?.title !== 'string' || !body.title.trim()) {
        return json(response, 400, { error: 'Send JSON with a non-empty title' })
      }

      const todo = { id: nextId++, title: body.title.trim(), done: false }
      todos.push(todo)
      return json(response, 201, todo)
    }
  }

  if (match) {
    const id = Number(match[1])
    const todo = todos.find(item => item.id === id)
    if (!todo) return json(response, 404, { error: 'Todo not found' })

    if (method === 'GET') return json(response, 200, todo)

    if (method === 'PATCH') {
      const body = await readJson(request).catch(() => null)
      if (typeof body?.done !== 'boolean') {
        return json(response, 400, { error: 'Send JSON with done set to true or false' })
      }

      if (!todos.includes(todo)) return json(response, 404, { error: 'Todo not found' })
      todo.done = body.done
      return json(response, 200, todo)
    }

    if (method === 'DELETE') {
      todos.splice(todos.indexOf(todo), 1)
      response.writeHead(204)
      return response.end()
    }
  }

  return json(response, 404, { error: 'Route not found' })
})

const port = process.env.PORT || 3000
server.listen(Number(port), '127.0.0.1', () => {
  console.log(`API ready at http://localhost:${server.address().port}/todos`)
})
