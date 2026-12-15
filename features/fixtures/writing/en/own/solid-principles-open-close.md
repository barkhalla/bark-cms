Welcome to the second part of the SOLID principles series! If you missed the
first part, you can check it out here: 

The S in SOLID: Single Responsibility Principle

In this article, we will explore the Open/Closed Principle, the O in SOLID.
Let’s dive in!

Open/Close Principle: The O in SOLID

The Open/Closed Principle (OCP) states that software entities (classes, modules, functions, etc.) should be open for extension but closed for modification. This means that the behavior of a module can be extended without modifying its source code. It helps make systems more flexible and easier to maintain over time by reducing the impact of changes.

As I did in the previous part, I will provide you with some cool, easy examples to understand the Open/Closed Principle in action. We will start with a simple example in Vanilla JavaScript or TypeScript and then move on to a more complex example in React.

Example: Open/Close Principle in Vanilla JavaScript or TypeScript

Imagine that you have a class, and you need to calculate the area of different shapes (circle, square, etc.). Instead of modifying the class each time a new shape is added, we can extend the class to handle new shapes.

So we can just now do the following:

They all implement the interface, and we can easily add new shapes without modifying the existing classes. And make it really easy to add new shapes without modifying the existing code.

Another example, maybe more practical for a web application could be a tax calculator. We can have a base tax calculator and then extend it for different countries.

Then we can use it like this:

If later we can to reach also Canada, we can just add a new function and use it in the function.

Let us see now how we can apply the Open/Close Principle in a React application.

Example: Open/Close Principle in React: Extending Components Using Composition

Imagine that you have a component that you want to extend to create a and a . Instead of modifying the component, you can extend it using composition.

Here, and can be created without modifying the original Button component, adhering to OCP.

Another example could be to extend functionality using higher-order components (HOCs). Imagine that you have a HOC that logs the props of a component. You can extend the functionality of a component without modifying it by wrapping it with the HOC.

In this example, instead of modifying the component to add logging, we create an to add the functionality. This follows the Open/Closed Principle because the original component is not modified.

Conclusion

The Open/Closed Principle is a fundamental principle in software development that helps make systems more flexible and easier to maintain over time. By adhering to this principle, you can enhance code flexibility, maintainability, and scalability. I hope this article has helped you understand the Open/Closed Principle better and how to apply it in your projects. It might be hard to distinguish between OCP and Liskov Substitution Principle, so we will cover that in the next article of the series. Stay tuned!

Here are other articles that might be interesting for you

The S in SOLID: Single Responsibility Principle

The L in SOLID: Liskov Substitution Principle

FAQ about Open/Close Principle

What is the Open/Closed Principle (OCP)?

The Open/Closed Principle is one of the five SOLID principles that states software entities should be open for extension but closed for modification. This means that existing code should not be altered when new functionality is added.

How does the Open/Closed Principle benefit TypeScript developers?

OCP helps TypeScript developers by making the code more modular, flexible, and easier to maintain. New features can be added without modifying existing code, reducing the chances of introducing bugs.

What are some real-world examples of the Open/Closed Principle in React?

In React, you can follow the Open/Closed Principle by extending base components to create new variants (e.g., creating a PrimaryButton and SecondaryButton from a base Button component) without modifying the base component.

How can I implement the Open/Closed Principle in other frameworks like Svelte?

In Svelte, you can implement the Open/Closed Principle by creating base components (like Modal.svelte) and extending them to create specific components (e.g., AlertModal.svelte, ErrorModal.svelte) without modifying the base component.

Why is the Open/Closed Principle important in frontend development?

The Open/Closed Principle is important in frontend development because it promotes reusable, extendable code. It allows for the easy addition of new features without breaking or modifying existing components, reducing the risk of bugs and simplifying maintenance.

How do you ensure that code is open for extension but closed for modification in TypeScript?

In TypeScript, you can ensure OCP compliance by using interfaces and classes. By defining clear abstractions, you can extend functionality through inheritance or composition without altering existing code.

Can you give an example of the Open/Closed Principle in a TypeScript service layer?

One example is an error handling service where you can add new error types (e.g., NetworkErrorHandler, FetchErrorHandler) by extending the base error handler, without changing the original service logic.

How does following OCP make your code more testable?

Following OCP makes your code more testable by separating concerns. Since you can extend functionality without modifying existing components or logic, you can easily test new features in isolation.
