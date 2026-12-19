// Next consumes prefetch before rendering its anchor. Keep the test DOM equivalent.
const { createElement } = require("react");
module.exports = function TestLink({ prefetch, ...props }) {
  return createElement("a", props);
};
