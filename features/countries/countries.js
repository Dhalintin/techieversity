const data = require("./country.json");
const { json } = require("../../http");

module.exports = function list(request, response, searchParams) {
  const name = (searchParams.get("name") ?? "").trim().toLowerCase();
  const results = data.filter((item) => item.name.toLowerCase().includes(name));
  return json(response, 200, results);
};
