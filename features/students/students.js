const data = require("./students.json");
const { json } = require("../../http");

module.exports = function list(request, response, searchParams) {
  const name = (searchParams.get("name") ?? "").trim().toLowerCase();
  const results = data.filter((item) => item.fullName.toLowerCase().includes(name));
  return json(response, 200, results);
};
