Apart from being the nightmare of any Junior Frontend Developer, Redux is a
powerful state management tool. Yeah, okay, true, it has a reputation for
being complex. But that’s why Redux Toolkit (RTK) simplifies this by reducing
boilerplate and making state management more intuitive. In this article, we’ll
explore how configureStore works, how to manage multiple slices, how to fetch
data efficiently, and when Redux is the right choice. Let’s dive in!

This article is a good second step after you’ve read the How To Update Old
React’s Projects
Guide
article.

Did you know that you can use redux with Svelte too?

Let me bring you to this repo where you will see the final result of this post but with Svelte!Check out the Svelte version

At the end of this article, we will achieve the state of this repository, so feel free to check it out if you get lost! We will have components using the global state, two different ways to fetch data from an API, and tests for the components and the API. Also, I will show you how to use the Redux DevTools Extension to debug your application’s state changes. This is the final result:

These are the topics we will cover in this article:

Redux Terminology

When Do You Really Need Redux?

Let’s keep it simple: think of Redux as a Toy Box

Recommended File Structure

First steps: install the dependencies, create the store and add the provider

Adding a Counter Slice

Adding a User Slice

Adding a User Slice with createAPI

Testing: The Cherry on Top

Summary

Conclusion

Redux Terminology

These are some of the terms that are usually associated with Redux, just in
case you need a bit of help.Store

The container that holds all of your Redux application’s state. It’s created with
 and serves as the single source from which you read
or update global state.Reducer

A pure function that determines how to change state in response to an action.
It takes the previous state and the action, and returns the new state.Action

An object that describes “what happened” in the application. By convention, it
has a property (for instance, or
) that indicates the type of event.Dispatch

The way to send an action to the . When you dispatch an
action, Redux calls the appropriate to update the state
accordingly.Thunk

A function that’s dispatched just like any other action, but instead of
immediately updating the state, it can run asynchronous logic first and then
dispatch a real action to the .createAsyncThunk

A Redux Toolkit method to simplify async logic. It creates thunks that
automatically handle pending, fulfilled, and 
rejected states.Slice

A subsection of the that handles a set of related actions
and state. Created with , it contains 

and their associated actions.configureStore

A function from Redux Toolkit that creates the in a simpler
way. It automatically sets up middlewares like type checking, thunk support,
and Redux DevTools integration.Provider

A React component that wraps your entire application, giving all child
components access to the without prop drilling.useSelector

A React-Redux hook to read a specific piece of state from the 

within a React component.useDispatch

A React-Redux hook that returns the function, which is
used to dispatch actions or thunks from a React component.RTK Query

A feature of Redux Toolkit that simplifies API communication (HTTP requests, caching,
and invalidation). It automatically generates hooks for sending and receiving data.

When Do You Really Need Redux?

Many developers wonder if they actually need Redux. The answer depends on how global your state is. You might benefit from Redux if:

Multiple components need access to the same state.

Your app has complex logic, such as authentication or API calls.

You need debugging tools or undo/redo functionality.

You want a single source of truth for UI state, cache, or form data.

If your state is only used in one or two components, React’s built-in may be enough. If the complexity is a bit higher, something like Zustand or Jotai would suffice. But if you need a global state with some of the use cases mentioned aboved, Redux is a good choice.

Let’s keep it simple: think of Redux as a Toy Box

Redux allows to have a big box (store) where you can put all your toys.

The box is big, and that’s why you will have a part of the box for each toy (slice). For example, , , and so on.

Obviously you can do things with your toys inside the box, you can add new ones, remove them, or even change them. But for that, you need instructions (). Inside every , you will have a that will tell you how to play with the toys (for example: how to add them, remove them, change them…).

Hope this helped you get an idea, let’s move on and try to think of more day to day examples, like complex states and API calls. I prepared this repository so that you can follow along with the examples.

Recommended File Structure

To keep your Redux logic organized, it’s a good practice to separate slices, API calls, and the store setup. I will be adding the tests folders and files later, but for the sake of simplicity, let’s focus on the Redux store and components.

Why This Structure?

/slices/*/ stores state logic and actions.

/api/*/ keeps API-related logic separate for better maintainability.

store.ts imports everything and combines it in one place.

components/*/ keep the UI logic clean and separated from state management.

First steps: install the dependencies, create the store and add the provider

Let’s start by installing the necessary dependencies:

Next, create the store configuration in :

Now, add the to your , or file. Since is a pretty common name, I decided to rename it to .

Great! The whole app has access to our global state / store, but we cannot do much for now, since the store is empty. Let’s fix this by adding a to the store.

Adding a Counter Slice

Let’s create a in :

As we can see in the code above, we have a with an initial state of and two reducers: and . These reducers will increase or decrease the of the state by 1.

Now, let’s add the to the store configuration in :

Let me also export, for the sake of type safety, some types that we will use in the components:

This way we are adding the to the store configuration. Now, we can use the and actions in our components. Like we can do in the component:

Let’s add our component to the component. And not only that, let’s also show the value of the counter in the component, so that we can see if the state is being updated correctly in both components.

By using the hook, we can access the slice state in the component. We can also use the component to increment and decrement the counter value by dispatching the and actions.

This is the result of the code above. Find the styling in the repo. I did it inline to keep the focus on the Redux logic.

Okay, cool, we have our first slice working. Let’s keep this momentum and add a to manage user authentication.

See my last creations!

Subscribe to my newsletter and get access to exclusive content, early access to templates, and more!See more

Adding a User Slice

Let me do my magic at the beginning with the types, so that we can have a better understanding of the state and actions that we will have in the .

How about that? Now we have a with an initial state of and two reducers: and . The reducer will set to and to the payload value. The reducer will set to , to an empty string, and to .

Let’s add the to the store configuration in :

By the way, the is also the place where you can add the and . For example, if you want to add the Redux DevTools, you can do it like this:

Then, to get more info in the devTools, you need to install the Redux DevTools Extension. That helps you debug application’s state changes.

Here you have a video of how it works (Spoiler alert for the next section!):

But coming back to where we were… Our is cool, but let’s be fair, it is shouting for some API calls. Let’s add some API calls to the using and adding .

In the code above, we added an field to the . This field contains three cases: , , and . These cases handle the state changes when the async thunk is pending, fulfilled, or rejected.

Now we can dispatch (amazing Redux term) the async thunk in our components. Let’s add a to the folder (the CSS imported is BEM-styled, you can find it in the repo:

You can see here how we are using some of the actions and the state from the . We are also using the async thunk to fetch user data from the JSONPlaceholder API. The async thunk will update the state based on the API call status.

We can now add the to the component:

This is the result of the code above.

And while this approach works for some simple cases, it can get messy when you have multiple slices and async thunks. That’s where Redux Toolkit Query (RTK Query) comes in. RTK Query simplifies API calls and caching, making it easier to manage complex data fetching logic. Let’s see together how to create an API call with RTK Query. First, let’s create a file called in the folder.

This code above creates an API client with (for the moment) a single endpoint to fetch a user from the JSONPlaceholder API. The query will fetch a user with the ID of 1. Both the and the hooks are auto-generated hooks that you can use to fetch user data in your components. The hook is a lazy hook that you can use to fetch user data only when needed, this is a good practice to avoid unnecessary API calls, and it is exactly what we want.

Let’s create another slice for the users, this time using this API we just created. Create a file called in the folder.

In the code above, we created a slice that uses the to fetch user data. Similar with the previous case, the slice has an initial state with , , . This time I also added the field. The and reducers set the and fields based on the payload value. The field contains three cases: , , and . These cases handle the state changes when the query is pending, fulfilled, or rejected.

Now we need to reconfigure a bit the store to add this slice and the API configuration. Let’s update the file:

And finally we can use it in our new component, :

As we discussed earlier, we are using the hook to fetch user data only when needed (and not when mounting, for example). The function triggers the API call, and the variable indicates whether the API call is in progress. The component uses the slice to manage user data and the and actions to update the state. I added a bit of delay in the video to show the loading state.

And that’s basically it! Let me show you how I added a bit of delay to the API call and how I added other end points to see how easy it is to add more API calls with RTK Query.

Testing: The Cherry on Top

One forgotten aspect of Redux is testing. But with Redux Toolkit, testing is a breeze. You can test your slices, async thunks, and API calls with ease. And even though I think we should start by doing the tests to create our functions and not the other way around, I also consider that tests are excellent ways of documenting code and help others learn how things work!

Let’s start by installing everything we might need.

I will use and .

Let me show the kind of structure I will use for tests in this project! This might differ from the structure you are used to. We could also have a folder in the root and separate everything nicely! Up to you! I will test the API and the components.

Setup needed for testing

Let’s check all these files and see what they do!

With all these files, we can now test our components and API calls. Let’s start by testing the component. Create a file called in the folder:

I would add now a script in the to run the tests easily.

Try to run the tests with and see if everything is working as expected.

This is how you can test the component. You can test the initial rendering, incrementing, and decrementing of the counter value. The function initializes the store with the counter value at 0. You can also test the component. Create a file called in the folder:

Again everything should be greener than the grass on the other side! 🌱

Let’s switch from components to API tests.

And that’s it! You can test your API calls with RTK Query using the function. The object contains the , , , , and endpoints. You can test these endpoints by dispatching the function and checking the result data.

Summary

In this article, we learned how to use Redux Toolkit to manage state in React applications. We started by creating a simple counter slice with actions and reducers. We then added a user slice with async thunks to fetch user data from an API. Finally, we used RTK Query to simplify API calls and caching.

Conclusion

Redux Toolkit removes the complexity of Redux, making state management simple and scalable. Whether you need basic state management, async data fetching, or powerful API handling with RTK Query, Redux Toolkit is the perfect solution.

Now, go build something amazing with Redux Toolkit! 🚀

Do you want to prototype your ideas faster?

Check out my latest Nextjs 15 template! Done with motion, shadcn, support for several languages, newsletter, etc!See more

FAQ about Redux Toolkit

What is Redux Toolkit, and why should I use it?

Redux Toolkit (RTK) is the official, recommended way to use Redux for state management in modern applications. It simplifies the development process by reducing boilerplate, providing best practices by default, and offering built-in tools like createSlice, configureStore, and RTK Query for handling API requests. If you find classic Redux too complex or verbose, RTK makes state management much more intuitive and scalable.

How does Redux Toolkit compare to React Context for state management?

React Context is great for lightweight global state management, such as theming or authentication. However, it struggles with performance when handling complex state updates. Redux Toolkit offers better performance with features like memoization and optimized state updates, making it ideal for managing large-scale applications with shared, frequently updated state.

What are the main differences between Redux Toolkit and traditional Redux?

Traditional Redux requires manual configuration, including setting up reducers, actions, middleware, and dev tools. Redux Toolkit simplifies this by providing a structured approach with createSlice, configureStore, and createAsyncThunk. It also includes built-in middleware, such as Immer for immutable updates, making Redux development faster and less error-prone.

What is configureStore, and how does it simplify Redux setup?

configureStore is a function in Redux Toolkit that simplifies store creation. It automatically sets up Redux DevTools, enables Immer for immutability, and applies middleware like redux-thunk by default. This reduces boilerplate and provides a more streamlined configuration compared to the traditional Redux store setup.

What is createSlice, and how does it replace reducers and actions?

createSlice is a Redux Toolkit function that combines reducer logic, actions, and initial state into a single structure. Instead of writing separate action creators and reducers, you define them inside a slice, making the code more readable and maintainable. This eliminates the need for manually defining action types and switch statements.

How do I perform API calls using Redux Toolkit?

You can handle API calls in Redux Toolkit using createAsyncThunk or RTK Query.

createAsyncThunk is used for async logic inside slices, making it easy to handle loading, success, and error states.
RTK Query is a built-in API management tool that simplifies data fetching, caching, and re-fetching without requiring additional middleware.

What is RTK Query, and how does it simplify API calls?

RTK Query is an advanced data-fetching and caching tool built into Redux Toolkit. It automates API calls, caching, re-fetching, and optimistic updates, reducing the need for additional state management. Unlike createAsyncThunk, RTK Query provides auto-generated hooks (useFetchQuery, useLazyQuery) to make API interactions more efficient and declarative.

How can I optimize Redux Toolkit for large-scale applications?

To optimize Redux Toolkit in large applications:

Use feature-based slice separation: Keep related state and reducers in modular slices.
Leverage RTK Query: It handles caching and prevents redundant API requests.
Minimize unnecessary state updates: Use useSelector carefully to avoid unnecessary re-renders.
Use memoization: useMemo and useCallback can prevent re-renders when using derived state.
Split store configuration: Load only necessary reducers dynamically with store.injectReducer when needed.

How do I test Redux Toolkit slices and async actions?

You can test Redux Toolkit using Jest and React Testing Library:

Unit test slices: Import the slice and call the reducer function directly.
Test async thunks: Use jest.fn() to mock API calls and check dispatched actions.
Integration test components: Render the component using and simulate user interactions.
Mock API requests: Use msw (Mock Service Worker) to fake API responses for RTK Query.

Can Redux Toolkit be used without React?

Yes! Redux Toolkit is a standalone state management library that works with any JavaScript framework, including Angular, Vue, Svelte, and vanilla JavaScript. It provides the same features—reducers, slices, and async logic—without requiring React. You can integrate it with Node.js backend applications or other front-end frameworks that need global state management.

Biceps flex arm vector isolated on white background Vectors by Vecteezy
