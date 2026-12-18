// Run TypeScript and TSX fixtures with the project's compiler and Node test
// runner. Dependencies can be substituted per test without touching Firebase.
const ts = require("typescript");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "../src");

module.exports = function load(file, mocks = {}) {
  const local = (name) => {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (!name.startsWith("@/") && !name.startsWith(".")) return require(name);
    const base = name.startsWith("@/")
      ? path.join(root, name.slice(2))
      : path.resolve(path.dirname(filename), name);
    return load(base + (fs.existsSync(base + ".ts") ? ".ts" : ".tsx"), mocks);
  };
  const filename = path.resolve(root, file);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    fileName: filename,
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  const exports = {};
  new Function("require", "exports", outputText)(local, exports);
  return exports;
};
