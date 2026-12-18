const examples = {
  "javascript-closure-interview-questions": {
    task: "Run this in a JavaScript console.",
    code: `function makeCounter() {
  let count = 0;
  return () => ++count;
}
const next = makeCounter();
console.log(next());
console.log(next());`,
    output:
      "The console prints 1 and then 2. Both calls update the same count.",
    mistake:
      "Calling makeCounter()() twice creates two separate counters. Each starts at zero and returns 1.",
    reference:
      "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures",
    label: "MDN guide to closures",
  },
  "react-usestate-interview-questions": {
    task: "Use this as App.jsx in a React project and click the button once.",
    code: `import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  function addTwo() {
    setCount(n => n + 1);
    setCount(n => n + 1);
  }
  return <button onClick={addTwo}>{count}</button>;
}`,
    output:
      "The button changes from 0 to 2. Each updater receives the result of the previous updater.",
    mistake:
      "Calling setCount(count + 1) twice uses the same snapshot both times. The button would show 1.",
    reference: "https://react.dev/reference/react/useState",
    label: "React useState reference",
  },
};

export function TopicExample({ slug }: { slug: string }) {
  if (!Object.hasOwn(examples, slug)) return null;
  const example = examples[slug as keyof typeof examples];
  return (
    <section id="example">
      <h3 className="doc-h3">Try it</h3>
      <p>{example.task}</p>
      <pre style={{ overflowX: "auto" }}>
        <code>{example.code}</code>
      </pre>
      <p id="expected-output">
        <strong>Expected output</strong> {example.output}
      </p>
      <p id="common-mistake">
        <strong>Common mistake</strong> {example.mistake}
      </p>
      <a href={example.reference}>{example.label}</a>
    </section>
  );
}
