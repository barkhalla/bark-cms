TypeScript is a powerful language, and one of its most versatile features is generics. Whether you’re creating reusable utility functions, managing API responses, or designing robust systems for games or UI components—generics help you write flexible, type-safe code that scales beautifully.

But let’s be honest: at first glance, generics can feel abstract or overly academic. That’s why in this guide, we’ll demystify them through hands-on examples that build up from foundational concepts to real-world web and game development use cases.

These are the topics we will cover in this article:

Basics of Generics

Reusable Functions

Generic Interfaces

Generic Constraints

Generic Classes

Generic Type Aliases

Generic Utility Types

Web and Game Development Use Cases

API Responses

Dynamic Component Props in UI Libraries

Generic Entity Manager for Game Objects (Game Development)

Event Bus Pattern

Inventory System

Conclusion

Basics of Generics

Reusable Functions

Let’s keep it brief: Generics allow us to create functions that work with different types while maintaining type safety.
This means you can write a function that can accept a number, string, or any other type without losing the benefits of TypeScript’s type checking.

We use the notation to represent a generic type. This is a placeholder that will be replaced with the actual type when the function is called.
Next you will find the first challenge, which is a simple one. The goal is to create a function that takes a value of any type and returns an array containing that value.
Challenge: Write a function called that takes a value of any type and returns an array containing that value.

Generic Interfaces

Generics are not just for functions; they can also be used in interfaces. This is particularly useful when you want to define a structure that can work with various types.

In this example, we define a interface that can hold a value of any type. When we create instances of , we specify the type we want to use.
This is a great way to create reusable data structures that can adapt to different types.
Challenge: Create a generic interface called that holds two values of the same type.

Generic Constraints

Sometimes, you want to restrict the types that can be used with generics. This is where constraints come in handy. You can specify that a type must extend a certain interface or class.

In this example, the function can only accept types that have a property. This is useful when you want to ensure that the generic type has certain characteristics.
Challenge: Create a function that merges two objects but ensures that both arguments are objects.

Generic Classes

Generics can also be applied to classes, allowing you to create data structures that can hold different types.

In this example, we create a class that can hold items of any type. The method allows us to add items, and the method retrieves all items in the store.
This is useful for creating collections or repositories that can work with different types of data.
Challenge: Create a class that stores key-value pairs, where both key and value are of generic types.

As you can see, we create a class that uses two generic types: for the key and for the value. The method allows us to add key-value pairs, and the method retrieves the value associated with a given key.

Generic Type Aliases

You can also create type aliases using generics. When we talk about type aliases, we mean creating a new name for an existing type. This is useful for creating more readable and reusable types.

In this example, we create a type alias that can hold any type of data. We then create a type that uses the type with a specific type.
This is useful for creating reusable types that can adapt to different data structures.
Challenge: Create a type alias called that represents an API response with a generic data type and a status code.

Generic Utility Types

TypeScript provides several built-in utility types that leverage generics to make your life easier. Some of the most commonly used ones include:

: Makes all properties of optional.

: Makes all properties of required.

: Makes all properties of read-only.

: Creates an object type with keys of type and values of type .

In this example, we use to create a type where all properties of are optional. We also use to create a type where all properties of are read-only. Finally, we use to create an object type with numeric keys and values.
Challenge: Define a generic type Nullable that makes all properties of a given type nullable.

Web and Game Development Use Cases

Generics are not just theoretical concepts; they have practical applications in web and game development. Here are some real-world scenarios where generics shine:

API Responses

When working with APIs, you often deal with various data structures. Generics allow you to create reusable types for API responses.

In this example, we create a generic interface that can hold any type of data. The function uses this interface to return a type-safe API response.
This is particularly useful when working with APIs that return different data structures based on the endpoint.
Challenge: Modify so that it accepts a transform function to process the response before returning it.

Another use case can be to create a function to abstract the try/catch logic when making API calls. This is very much based in Theo’s approach.

In this example, we create a function that takes a promise and returns a result object containing either the data or an error. This is useful for handling API calls in a more elegant way.
This approach can be extended to handle different types of errors, such as network errors or validation errors, by using a generic type for the error parameter.
This allows you to create a more flexible and reusable error handling mechanism.

Dynamic Component Props in UI Libraries

Let’s imagine Shadcn does not exist, and we want to create a component library with React that allows us to create dynamic components with different props. Generics can help us achieve this. Let’s start with a button component.

Challenge: Modify the Button component so that it inherits all valid props from the specified as component.

Thanks to this approach, we do not need to pass the to the component, as they are automatically inferred from the prop. This is a powerful way to create reusable components that can adapt to different use cases.

Generic Entity Manager for Game Objects (Game Development)

In this example, we create a generic class that can hold any type of data. The method allows us to update the entity’s data while maintaining type safety. This is useful for creating game objects that can have different properties and behaviors.
Challenge: Modify to include an id property and add a reset method that restores the original state.

Event Bus Pattern

In game development, you often need to communicate between different parts of your application. The Event Bus pattern is a great way to achieve this, and generics can help you create a type-safe event system.

Challenge: Modify the so that each event can have multiple listeners, and implement a removeListener method

Inventory System

In game development, you often need to manage inventories. Generics can help you create a flexible inventory system that can hold different types of items.

Challenge: Modify the class to support stacking identical items with a quantity property.

In this example, we create an class that can hold items of any type. The method allows us to add items, and the method removes items by their ID. The method retrieves all items in the inventory.

Conclusion

Generics are a powerful feature of TypeScript that can help you write flexible, reusable, and type-safe code. By understanding the basics of generics and how to apply them in real-world scenarios, you can take your TypeScript skills to the next level.
Whether you’re working on web applications, game development, or any other type of software, generics can help you create more robust and maintainable code.
If you have any questions or want to share your own experiences with generics, feel free to leave a comment below. Happy coding!

Questions about Generics in TypeScript

What are generics in TypeScript?

Generics in TypeScript are a powerful way to create components, functions, and classes that work with multiple types while maintaining strict type safety. They enable developers to write reusable and adaptable code without sacrificing the advantages of static typing.

Why should I use generics in my TypeScript project?

Generics allow you to write more reusable, scalable, and maintainable code. They improve type inference, prevent unnecessary type casting, and help enforce consistency across your codebase, especially when working with collections, APIs, or UI components.

Can I constrain the types that a generic accepts?

Yes. TypeScript allows you to constrain generics using the extends keyword. This is useful when you want to ensure that the generic type has specific properties, such as a length or id.

Are generics only useful in functions?

Not at all. Generics can be used in functions, interfaces, classes, type aliases, and even utility types. They are especially helpful in creating flexible data structures and reusable components in both frontend and backend development.

How do generics improve API handling in TypeScript?

Generics help define precise and reusable response types when working with APIs. For example, a generic ApiResponse type ensures that your API functions return strongly-typed data, reducing runtime errors and making your code easier to understand and maintain.

Can I use multiple generic parameters in one function or class?

Yes, you can define multiple generic parameters by separating them with commas.

How are generics used in game development?

In game development, generics are often used in inventory systems, event buses, entity managers, and component systems. They help enforce structure while keeping components reusable and adaptable for different gameplay elements.

What's the difference between generics and union types?

Generics define a placeholder type that gets resolved at the time of usage, while union types define a fixed set of possible types. Generics promote reuse and flexibility, whereas unions are more about constraining inputs to specific known types.

Are there built-in generic utility types in TypeScript?

Yes. TypeScript offers several utility types such as Partial, Readonly, Record, and Required. These make use of generics to transform and manipulate existing types in powerful and concise ways.
