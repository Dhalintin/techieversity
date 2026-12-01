# Classroom API

Run `npm start` in this folder, then open <http://localhost:3000/todos>. You only need Node.js. Todo data resets when you restart the server.

| Method | URL | JSON body | Success |
| --- | --- | --- | --- |
| GET | `/todos` | | 200, list of todos |
| GET | `/todos/1` | | 200, one todo |
| POST | `/todos` | `{"title":"Practice fetch"}` | 201, new todo |
| PATCH | `/todos/1` | `{"done":true}` | 200, updated todo |
| DELETE | `/todos/1` | | 204, empty response |

In the browser console on the API page or in your frontend code, try reading the list.

```js
const response = await fetch('http://localhost:3000/todos')
console.log(await response.json())
```

Then add an item and fetch the list again.

```js
const created = await fetch('http://localhost:3000/todos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'Practice fetch' }),
})
console.log(created.status, await created.json())
```

Try `GET /todos/999` to see a 404, or send an empty title to see a 400. Use `response.ok` to check for HTTP errors. A successful DELETE has an empty body, so skip `response.json()` for that response.
