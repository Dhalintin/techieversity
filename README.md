# Classroom API

Run `npm start`, then open <http://localhost:3000/todos>. You only need Node.js. The first request creates `todos.json` with two sample items. Changes survive server restarts.

| Method | URL | JSON body | Success |
| --- | --- | --- | --- |
| GET | `/todos` | | 200, list of todos |
| GET | `/todos/1` | | 200, one todo |
| POST | `/todos` | `{"title":"Practice fetch"}` | 201, new todo |
| PUT | `/todos/1` | `{"title":"Learn API calls","done":false}` | 200, replaced todo |
| PATCH | `/todos/1` | `{"done":true}` | 200, updated todo |
| DELETE | `/todos/1` | | 204, empty response |

## Try it in the browser

Paste this into the browser console on the API page or your local frontend. PUT sends both editable fields. PATCH sends only the fields you want to change.

```js
const url = 'http://localhost:3000/todos'
const headers = { 'Content-Type': 'application/json' }

const list = await fetch(url)
console.log(await list.json())

const created = await fetch(url, {
  method: 'POST',
  headers,
  body: JSON.stringify({ title: 'Practice fetch' }),
})
const todo = await created.json()
console.log(created.status, todo)

const itemUrl = url + '/' + todo.id

const replaced = await fetch(itemUrl, {
  method: 'PUT',
  headers,
  body: JSON.stringify({ title: 'Practice API calls', done: false }),
})
console.log(await replaced.json())

const updated = await fetch(itemUrl, {
  method: 'PATCH',
  headers,
  body: JSON.stringify({ done: true }),
})
console.log(await updated.json())

const removed = await fetch(itemUrl, { method: 'DELETE' })
console.log(removed.status) // 204
```

Try `GET /todos/999` for a 404 or send an empty title for a 400. Use `response.ok` to check for HTTP errors. A successful DELETE has an empty body, so skip `response.json()` for that response.
