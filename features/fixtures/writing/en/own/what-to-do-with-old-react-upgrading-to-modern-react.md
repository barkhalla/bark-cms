Picture this: you just opened an ancient React project that’s pinned to (or using things from) a version prior to React 16.8 (we’ll call it Old React, with class components all over). All around you: creaky Redux code reliant on , legacy tests in , and a general sense of “we-should-really-update-this” floating in the air.

But how do you make that jump to a more modern version of React (like React 18 or React 19), Hooks, and the latest Redux libraries without rewriting everything from scratch? Let’s dive in, step-by-step, to see how you can modernize your React + Redux codebase—without losing your sanity with a very simple project.

See my last creations!

Subscribe to my newsletter and get access to exclusive content, early access to templates, and more!See more

These are the topics we will cover in this article:

Project File Overview

Should You Jump to Another Framework?

Refactoring Class Components to Hooks

Modernizing Redux—And Why Smaller Libraries Might Be Enough for You

Upgrading Tests with @testing-library/react

Conclusion

Project File Overview

Here’s a small glimpse into the file structure so you won’t get lost:

For clarity, I won’t be using TypeScript examples. However, if you spot in the legacy code you are working with, feel free to explore alternatives like TypeScript, since prop-types is no longer actively recommended and is somewhat deprecated in the React main package. While PropTypes was once a good way to type-check components, it hasn’t evolved as strongly as TypeScript.

We will be covering three topics:

Modernizing React Components: From class components to functional components that use Hooks like , and more.

Upgrading Redux: Switching from and to and .

Upgrading Tests: Transitioning from to .

But before we do all that, what if we change the library/framework?

Should You Jump to Another Framework?

While alternatives like Vue, Svelte, or Angular can be tempting, React has a large community, plenty of ongoing support, and an ever-growing ecosystem. If your current project is deeply tied to React, upgrading within the ecosystem is often the path of least resistance (and less code rewrite).

Let’s say you’re sticking with React. What’s next?

Refactoring Class Components to Hooks

Old Class-Based Component

Modern Hooks-Based Component

As you can see, the modern version of the component is much cleaner and easier to read. We’ve replaced the class component with a functional component that uses and hooks to manage state and side effects.

Modernizing Redux—And Why Smaller Libraries Might Be Enough for You

One of the most common upgrades you’ll face is modernizing your Redux store. Up to this point, we can even wonder: “Do we still need Redux?”. The answer is: it depends.

If You Have a Complex Application: Large enterprise-level apps can benefit from Redux’s established ecosystem, robust dev tools, and consistent patterns. @reduxjs/toolkit drastically reduces boilerplate, offers built-in best practices, and integrates well with TypeScript.

If You Want a Lightweight Solution: Libraries like Jotai and Zustand avoid some of Redux’s overhead, focusing on fewer abstractions and less config. They’re ideal for apps that only need to manage a small amount of state or don’t require advanced middleware features.

Ultimately, there’s no one-size-fits-all answer. If your existing code heavily relies on Redux patterns (or your team is already trained in Redux), staying with Redux—especially with Redux Toolkit—makes sense. Let’s assume you’re sticking with Redux for now.

We will know see what is the difference between redux and redux toolkit.

What Is Redux?

At its core, Redux is a predictable state container for JavaScript applications. It centralizes your app’s state in a single store so that data flow is more transparent and easier to debug. Key features include:

Single Source of Truth: The entire application state is stored in one place.

Predictable State Updates: Actions and reducers update the state in a straightforward, testable way.

Easy Debugging: Time-travel debugging and DevTools support make it simpler to track changes.

Why Use Redux Toolkit?

Less Boilerplate: Redux Toolkit (@reduxjs/toolkit) dramatically simplifies the store configuration compared to the old createStore approach.

Built-In Best Practices: It includes Redux DevTools and popular middleware patterns by default, so you don’t need to configure them separately.

Immer Integration: Built-in support for immutable updates makes reducer logic more concise and less error-prone.

Let’s see how you can migrate your old Redux store to Redux Toolkit.

Old Redux Store Configuration

While this approach still works, @reduxjs/toolkit (RTK) drastically simplifies store setup and reduces boilerplate. Here’s how you can migrate.

Modern Redux Store Configuration

Key Improvements

Less Boilerplate: No need to write out action types and separate action creators manually. createSlice does it all in one shot.

Immutable Updates: Redux Toolkit uses Immer under the hood, making immutable state updates much simpler.

Easier Store Configuration: configureStore automatically sets up Redux DevTools and other recommended defaults.

Okay, we have some new cool functional components and a modern Redux store. But our tests are failing? Let’s fix that next.

Upgrading Tests with @testing-library/react

If your tests use React Test Renderer or Enzyme, consider switching to React Testing Library, which aligns more closely with modern React patterns (including Hooks).

Old Test with React Test Renderer

Modern Test with @testing-library/react

Conclusion

Upgrading a large, older codebase can feel daunting—but it’s absolutely doable with an incremental approach. Move one component at a time from class-based to Hooks. Tweak your Redux store to @reduxjs/toolkit. And modernize your tests to React Testing Library.

Before you know it, you’ll have replaced the squeaky, dusty sections of your inherited codebase with fresh, maintainable modern React—and hopefully had a bit of fun in the process.

Do you want to prototype your ideas faster?

Check out my latest Nextjs 15 template! Done with motion, shadcn, support for several languages, newsletter, etc!See more

FAQ about Upgrading Old React Projects

Can I upgrade my React app incrementally without breaking everything?

Absolutely. The best approach is to migrate piece by piece—refactor a class component or two into Hooks, tackle a slice of Redux at a time, and update your tests. This lets you keep shipping features and maintain a functioning app while modernizing your codebase.

Should I rewrite my entire codebase in TypeScript when removing prop-types?

You don't have to do it all at once. If you want stricter typing and the benefits of TypeScript, consider gradually introducing TypeScript files alongside your existing JavaScript files. This avoids a massive rewrite and helps you learn TypeScript at a manageable pace.

What if I'm still using react-test-renderer or Enzyme?

Consider switching to React Testing Library, which focuses on testing components from the user's perspective. This modern approach aligns well with Hooks and typically requires less boilerplate, making your tests more intuitive and robust.

Do I need to migrate away from class components if they still work?

Technically, class components work fine in the latest React versions. However, React Hooks often lead to simpler, more modular code. Over time, embracing Hooks will likely enhance both your development experience and the code's long-term maintainability.

Isn't it easier to just switch to another framework like Vue or Svelte?

Switching frameworks might be tempting, but it's usually more resource-intensive than upgrading within React's ecosystem. If your team is already comfortable with React, sticking with it tends to minimize risk, leverage existing solutions, and reduce the learning curve.

Biceps flex arm vector isolated on white background Vectors by Vecteezy
