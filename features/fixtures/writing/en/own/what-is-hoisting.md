I am writing this article because I have seen recently a couple of posts on
LinkedIn about how junior developers are asked about hoisting in interviews
and they don’t know what it is. Even though they might have come across with
hoisting, maybe they just do not know the term. So I decided to write this
article to explain what hoisting is and how it works. Since I am mainly a
frontend dev, I will focus on hoisting in JavaScript.

What is Hoisting in JavaScript and how does it work?

The first thing we have to understand is that we have two phases when we run our JavaScript code: the and the . In the creation phase, JavaScript will hoist (elevate, bring to the top) all the variable and function declarations to the top of the scope. This means that JavaScript will read all the variable and function declarations and store them in memory before executing the code.

The term is specially important when comparing behaviours
between , and , and also
between and .
After reading this article, everything will be hopefully crystal clear!

In code, it would look like this:

In the example above, JavaScript will hoist the variable declaration to the top of the scope, so it will look like this:

So in the first phase, the creation phase, JavaScript will hoist the variable declaration to the top of the scope, but it will not hoist the value assignment. That is why the first will return and the second will return .

However, this does not work like that for and variables:

As you can see, here we get an error that will break the code!

But how does this work with functions?

Functions actually work in a similar way with the difference that JavaScript will hoist the entire function declaration to the top of the scope, including the value assignment:

In the example above, JavaScript will hoist the function declaration to the top of the scope, so it will look like this:

However, this is not true for arrow functions:

In the example above, JavaScript will hoist the variable declaration to the top of the scope, but it will not hoist the value assignment. That is why the first will return . This is called (TDZ) and it is a characteristic of and variables.

Why is Hoisting important?

Hoisting is important because it affects the way you write your code. If you are not aware of how hoisting works, you might run into bugs that are hard to debug. For example, if you are using variables and you are not aware of hoisting, you might run into bugs like this:

To avoid such issues, it’s recommended to use let or const for variable declarations, which have and do not exhibit hoisting in the same way.

In this case, we really want to throw an error if we try to access a variable before it is declared, so we can fix the bug before it happens!

FAQ about Hoisting

What is hoisting in JavaScript?

Hoisting is a JavaScript mechanism where variables and function declarations are moved to the top of their scope before code execution.

Are both var, let, and const hoisted in JavaScript?

Yes, all variable declarations (var, let, const) are hoisted. However, only var is initialized with undefined during the hoisting process. Variables declared with let and const are hoisted but remain uninitialized until their actual declaration, leading to a "Temporal Dead Zone" if accessed before declaration.

Does hoisting apply to functions in JavaScript?

Yes, function declarations are fully hoisted, meaning the entire function body is available throughout the scope. However, function expressions (whether defined with var, let, or const) are only hoisted as variables and cannot be invoked before their actual assignment.

What is the temporal dead zone?

The temporal dead zone is the time between the variable hoisting and its actual initialization, where accessing the variable will result in a ReferenceError.
