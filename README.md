# Classroom API

Run `npm start`, then open <http://localhost:4001/todos>. You only need Node.js. Todos are stored in `features/todos/todos.json`. Changes survive server restarts.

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
const url = 'http://localhost:4001/todos'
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

## Countries

The sample data in `features/countries/country.json` provides three fields per country: name, capital, and continent.

- `GET /countries` lists all sample countries.
- `GET /countries?name=nig` finds Nigeria. Search matches part of the name and ignores case.
- A search with no matches returns an empty array.

```js
const name = 'nigeria'
const response = await fetch('http://localhost:4001/countries?name=' + encodeURIComponent(name))
console.log(await response.json())
```

## Students

- `GET /students` lists students.
- `GET /students?name=ada` searches for part of a student's full name, ignoring case.

## Project files

- `server.js` starts the server and directs requests to each feature.
- `http.js` contains shared JSON request and response helpers.
- `features/countries/`, `features/students/`, and `features/todos/` each contain their own route code and JSON data.
