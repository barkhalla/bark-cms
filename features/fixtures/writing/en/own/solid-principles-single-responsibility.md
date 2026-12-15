Probably you have heard about the SOLID principles, but do you know what they
are? In this series of articles, we will explore each of the SOLID principles,
starting with the Single Responsibility Principle. We will be using different
examples with different frontend technologies to illustrate each principle, so
you can understand them better. Let’s get started!

Single Responsibility Principle: The S in SOLID

The Single Responsibility Principle (SRP) is the first principle of the SOLID principles. It states that a class should have only one reason to change. This means that a class should have only one responsibility. If a class has more than one responsibility, it should be refactored into multiple classes, each with a single responsibility.

When we say , we mean any unit of code that has a single
responsibility. This could be a class, a function, a module, or any other
unit of code. The key is that the unit of code should have only one
responsibility.

The Single Responsibility Principle is important because it helps to keep code clean, maintainable, and easy to understand. When a class has only one responsibility, it is easier to understand what the class does and how it does it. This makes it easier to maintain and extend the code in the future.

Example: Single Responsibility Principle in Vanilla JavaScript or TypeScript

Let’s look at an example of the Single Responsibility Principle in action. Suppose we have a class that is responsible for formatting and logging messages.

In this case, even though the class is small, it has two responsibilities: formatting the message and logging the message. To follow the Single Responsibility Principle, we should refactor this class into two separate classes: one for formatting messages and another for logging messages.

This is useful for several reasons: we could reuse the class in other parts of our codebase, we could easily test the class in isolation, and we could change the logging mechanism without affecting the formatting of the message.

Example: Single Responsibility Principle in React

If we want to use SRP in React, we will almost unavoidably need to use custom hooks. Hooks are a great way to separate concerns in React components and follow the Single Responsibility Principle. Let us suppose we have a component that fetches my user data from the GitHub API and displays it.

Since we are violating the Single Responsibility Principle, we should refactor this component into two separate components: one for fetching the user data and another for displaying the user data.

And then we can use the hook and the component together.

I like to think of the Single Responsibility Principle as the “one thing, one place” principle. Each piece of code should have one responsibility, and that responsibility should be in one place. This makes the code easier to understand, maintain, and extend. Of course, sometimes it can be challenging to follow the Single Responsibility Principle, and even impossible, but in most of the cases it is worth the effort.

Let us take a look at another example that we could easily have when we are dealing with forms. We could have a form that is responsible for both handling the form state and submitting the form. This is a common pattern in React, but it violates the Single Responsibility Principle. We could and maybe should separate the form state logic (input events like onChange, onInput, onBlur, validation, etc) from the form submission logic.

We could refactor this a bit. You can decide the limits of the Single Responsibility Principle, but in this case at least, we could separate the input state logic from the submit logic using a custom hook.

You can then pretty easily combine what we did today and create a small app that will get the username from a form and pass this string as a query to fetch the information about this user from the GitHub API and display it in a form. We just need to add a few more things to the code we have already written.

Here is a video with the final result:

Conclusion

The Single Responsibility Principle is an important principle of software design that helps to keep code clean, maintainable, and easy to understand. By following the Single Responsibility Principle, you can create code that is easier to maintain, extend, and test. In this article, we explored the Single Responsibility Principle with examples in Vanilla JavaScript/TypeScript, and React. We saw how to refactor code that violates the Single Responsibility Principle into code that follows the principle. I hope this article has helped you understand the Single Responsibility Principle better and how to apply it in your own code. Stay tuned for the next article in this series, where we will explore the Open/Closed Principle.

I want to extend a bit also this article to check how we could apply the Single Responsibility Principle in other frontend technologies like Svelte5, so I might update this article soon! Stay tuned! Here are other articles that might be interesting for you

The O in SOLID: Open/Closed Principle

The L in SOLID: Liskov Substitution Principle

Do you want to prototype your ideas faster?

Check out my latest Nextjs 15 template! Done with motion, shadcn, support for several languages, newsletter, etc!See more

FAQ about Single Responsibility Principle

What is the Single Responsibility Principle (SRP)?

The Single Responsibility Principle is one of the five SOLID principles of object-oriented design. It states that a class, module, or function should have one and only one reason to change, meaning it should only have one job or responsibility.

Why is the Single Responsibility Principle important?

SRP promotes cleaner, more maintainable code by ensuring that each class or function has a focused responsibility. This makes the system easier to understand, modify, and test. It also reduces the risk of unintended side effects when changes are made.

How do I apply SRP in practice?

To apply SRP, break down large classes or functions that are doing multiple tasks into smaller, specialized components. Each class or function should perform a single, clearly defined action. For instance, in a to-do app, a class managing task creation should not also handle user authentication.

Can a function or class have more than one responsibility?

Ideally, no. Each function or class should handle one specific responsibility. However, in real-world applications, responsibilities can sometimes overlap. The key is to minimize responsibilities to the most essential task to maintain separation of concerns.

How does SRP relate to other SOLID principles?

SRP complements other SOLID principles like the Open/Closed Principle and Interface Segregation Principle by encouraging modularity and focusing on creating small, independent units of code. By adhering to SRP, your code becomes easier to extend and adapt without breaking existing functionality.
