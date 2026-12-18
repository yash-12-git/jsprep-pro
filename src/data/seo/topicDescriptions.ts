// Short search summaries keyed by public topic slug. The page keeps its full introduction.
export const topicDescriptions: Record<string, string> = {
  "javascript-memoization-interview-questions":
    "Explore JavaScript memoization with examples of cache keys, WeakMap, LRU eviction and recursive functions.",
  "react-fiber-interview-questions":
    "See how React Fiber splits rendering into units of work and uses double buffering and scheduling to keep the UI responsive.",
  "react-concurrent-rendering-react-18-interview-questions":
    "Learn how React 18 schedules updates with startTransition, useDeferredValue and automatic batching, and when to use flushSync.",
  "javascript-design-pattern-interview-questions":
    "Practice explaining JavaScript design patterns in interviews, including the problem each solves and the trade-offs it introduces.",
  "react-usememo-interview-questions":
    "See how React useMemo caches a calculation, when it saves work and how it differs from useCallback.",
  "javascript-deep-vs-shallow-clone-interview-questions":
    "Compare shallow and deep copies in JavaScript. See how spread, Object.assign, JSON serialization and structuredClone handle nested data.",
  "javascript-event-propagation-interview-questions":
    "Trace a DOM event through capture and bubbling, then use event delegation to handle clicks on child elements.",
  "javascript-optional-chaining-interview-questions":
    "Learn how JavaScript optional chaining handles missing values and method calls, and compare nullish coalescing with logical OR.",
  "typescript-types-vs-interfaces-interview-questions":
    "Compare TypeScript type aliases and interfaces with examples of declaration merging, extension and composition.",
  "react-component-lifecycle-interview-questions":
    "Follow a React component through mounting, updates and unmounting. Compare class lifecycle methods with hooks and effect cleanup.",
  "system-design-rendering-strategies-interview-questions":
    "Compare CSR, SSR, SSG, ISR and streaming SSR to choose a rendering strategy for page speed, search visibility and content freshness.",
  "system-design-microfrontends-interview-questions":
    "Decide when to split a frontend into microfrontends and compare how Webpack Module Federation and single-spa integrate separate apps.",
  "typescript-generics-interview-questions":
    "Use TypeScript generics to write reusable functions, interfaces and classes with type parameters, constraints and defaults.",
  "react-virtual-dom-interview-questions":
    "Follow how React compares virtual DOM trees and uses keys to identify list items when their order changes.",
  "react-controlled-uncontrolled-components-interview-questions":
    "Compare controlled and uncontrolled React form inputs. Learn when to keep values in state and when to read them from the DOM.",
  "typescript-utility-types-interview-questions":
    "Practice transforming TypeScript types with Partial, Required, Pick, Omit, Record, Exclude, Extract and ReturnType.",
  "system-design-monorepo-interview-questions":
    "Compare monorepos and separate repositories for frontend teams. Learn how workspaces, Turborepo and Nx manage dependencies and builds.",
  "system-design-bundle-optimization-interview-questions":
    "Analyze JavaScript bundle size and reduce initial downloads with tree shaking, code splitting, dynamic imports and chunk planning.",
  "react-error-boundaries-interview-questions":
    "Learn which render errors React error boundaries catch and how getDerivedStateFromError and componentDidCatch handle recovery and reporting.",
  "typescript-type-guards-narrowing-interview-questions":
    "Narrow TypeScript values with typeof, instanceof, the in operator, type predicates and discriminated unions. Use never to check every case.",
  "typescript-union-intersection-types-interview-questions":
    "Compare TypeScript unions and intersections. Use discriminated unions to branch safely and intersections to combine object types.",
  "system-design-caching-strategies-interview-questions":
    "Choose where to cache web content with HTTP headers, CDNs, service workers and browser storage. Learn when to use stale-while-revalidate.",
  "react-context-api-interview-questions":
    "Use React Context to share data across components, trace which consumers render when a value changes and reduce unnecessary updates.",
  "system-design-authentication-interview-questions":
    "Explore frontend authentication with sessions, JWTs, HttpOnly cookies, refresh token rotation, OAuth 2.0 and single sign-on.",
  "react-higher-order-components-interview-questions":
    "Build React higher-order components that wrap other components and pass props through. Learn when a hook can simplify the same task.",
  "typescript-classes-access-modifiers-interview-questions":
    "Compare TypeScript access modifiers, readonly properties and private fields. Learn how abstract classes and constructor parameters work.",
  "react-portals-interview-questions":
    "Use createPortal to render a modal outside its parent DOM element while preserving React context and event propagation.",
  "typescript-enums-interview-questions":
    "Compare numeric, string and const enums in TypeScript. See what JavaScript each produces and when to use a union of literals.",
  "react-code-splitting-interview-questions":
    "Split React code by route with React.lazy and Suspense, show loading fallbacks and handle failed imports.",
  "typescript-mapped-types-interview-questions":
    "Transform TypeScript object types with mapped types. Iterate over keys, add or remove modifiers and remap keys with the as clause.",
  "system-design-state-management-interview-questions":
    "Distinguish server data from client state and decide when to use React Query, SWR, Redux, Zustand or local component state.",
  "system-design-network-optimization-interview-questions":
    "Improve frontend network performance with preload, prefetch, preconnect, HTTP/2 multiplexing, responsive images and lazy loading.",
  "react-server-components-interview-questions":
    "Compare React Server Components with server-side rendering. Learn how the “use client” directive affects component boundaries and data flow.",
  "typescript-conditional-types-interview-questions":
    "Write TypeScript conditional types with extends, see how they distribute over unions and use infer to extract types.",
  "system-design-core-web-vitals-interview-questions":
    "Learn what LCP, INP and CLS measure, how to diagnose poor Core Web Vitals and how server response time affects page loading.",
  "react-props-interview-questions":
    "Explore React props, one-way data flow, children and lifting state. Learn how to type component props with TypeScript.",
  "typescript-decorators-interview-questions":
    "Study TypeScript decorators for classes, methods and properties, including how decorator factories work and the order in which decorators run.",
  "react-state-management-interview-questions":
    "Choose where to keep React state. Compare local state, lifting state to a parent, Context and external stores such as Zustand and Redux.",
};
