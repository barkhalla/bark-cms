This year I met Simon Holthausen, one of the core maintainers of Svelte working at Vercel. He came to the building of Der Spiegel and to Zeit Online to explain first hand to use the changes of Svelte 5 and more importantly reasons why they did it. So I could not waste my occasion to ask him some questions! In this article I wanted to share with you some of the new features of Svelte 5 and some of the questions I asked him.

Before we start with Svelte 5

I want to leave you here some links that can be very useful before, while and after reading this post:

Svelte Documentation

Svelte 5 Playground

The links might change, but I’ll try to keep them updated!

Svelte 5: What’s New?

Runes

With runes, they are going to introduce a new syntax to Svelte, the syntax. This new syntax will allow you to use the new features of Svelte 5. Let us start with the first rune, .

$state

Declare a variable as reactive, that is, it will change and its change need to be perceived in every place the variable is used.

If we keep it to this level, we will not see any difference in functionality actually. Already without the the variable was acting pretty reactive, since it would update in all the elements using the variable.

However, there were some undesired side effects that could happen when that variable was used for something else. Take a look at this example:

Even though we would expect the to give us an amazing in the moment of the initialization, it will not. It would give us . And also when we click the button, the and will not be in sync as you can see in the next image.

But we can definitely fix. Let us see how.

$derived

The rune is a way to create a derived value from a reactive variable. This way, we can avoid part of the side effects that we saw in the previous example. With just changing one more line of code, it will work as expected.

We were talking about undesired side effects, but there are also desired side effects. Let us see how we can use them with the next rune.

$effect

This new rune will work pretty much like the previous rune. It will run desired side effects when a variable inside changes. If you come from the ’s React world, this concept might not be very strange to you.

Here you can see how you can use it in Svelte 5 and how it compares to Svelte 4.

$props

Let us continue to what I think is a very interesting feature of Svelte 5. By using , we can access the props of a component in a simpler way than with the former syntax. Let us see how it works.

In Svelte 4:

And here is how it looks in Svelte 5.

Apart from a better support for TypeScript, we can see that the syntax is much more concise and that we can destructure the props in the same line. It also allows us now to pass “all the props that you do know yet you could need” to the child component, which is pretty useful when you are working with a design system and component libraries. Here you have an example of what I mean by that.

In this way, we have a very flexible button component that can be used in many different ways. We can pass any prop to it and it will work as expected. Have you seen the syntax? This is another new feature of Svelte 5 that I will explain in the next section.

snippets

Snippets are a new feature of Svelte 5 that will allow you to create reusable pieces of code that can be used in different parts of your application. This is a very powerful feature that will help you to keep your code DRY and to make your components more readable and maintainable.

Let me show you one cool example that I found in the Svelte 5 Documentation.

It is pretty straightforward, right? You can see that we are creating a snippet called that takes a as a parameter and renders a paragraph with a message. We are then rendering this snippet with different names. This is a very simple example, but you can imagine how powerful this feature can be when you are working with more complex components.

For example, we are using in production a component that accepts a and a prop. We are using snippets to create different types of popovers that can be used in different parts of our application.

Here we have another simple example where we can pass different snippets for a . We want to pass the , but also consider the case when the list is .

In this case, we will render the content of the snippet for each item in the list since the list is just a sad empty array. However, we can imagine that we are fetching somehow the data and that the list will be populated at some point. Let’s assume that instead of an empty array, we have an array with some items.

Then we will see the list with the items and not the snippet. This is a very powerful feature that will help you to create more flexible and reusable components.

Deprecated features

Some features of Svelte 4 are deprecated in Svelte 5. For example:

The directive is deprecated. But we can now do something like this to create a custom element.

The beforeUpdate and afterUpdate lifecycle hooks are deprecated.

The syntax is deprecated in favor of the new syntax.

The syntax is deprecated in favor of the new syntax.

The and are deprecated in favor of the new syntax.

The dispatch way of creating custom events with . It is recommended that you just pass the fallback through props and let the parent component handle the event.

We can breath in and out, since the Svelte team is not planing to deprecate and . They are still there and they are still working as expected.

Also there is a way of creating semi custom hooks (like you could do in React) with getters and setters. I would love to go deep in this topic, since this helped us a lot in our latest project, but I will leave it for another post. If you are interested in this topic, let us discuss it in the meantime in my LinkedIn.

Questions to the Svelte Core Maintainer

Having the opportunity to talk to Simon Holthausen, I could not resist to ask him some questions. Here are some of the questions I asked him:

Is it possible to add some logic in the iterated values of an each block?

You know that in other frameworks, like React, we can add some logic in the iterated values of a map function. Let us imagine that we have a component and we want to add a class to the active link. We could do something like this:

But also we could do the following:

You can also do this in Svelte 4, but you need to create a new variable for each link. There is already a way to do it by using in the block.

This would work for a very simple case, but let us imagine that I need to do a more complex logic, or even, just do a console.log in the middle of the each block for debugging reasons. This would not be possible with the syntax. Simon told me that this is already the point where you need to create a new component. This is a very interesting point, since it is a very different approach to the one we are used to in React.

Will stores be deprecated in the future?

Simon said that they are not planning to deprecate stores. They are still there and they are still working as expected, but that there will be other ways to workaround the use of stores, like this new way of creating semi custom hooks with getters and setters.

Migration guide from Svelte 4 to Svelte 5

As you can see, there were a lot of changes in Svelte 5, but the Svelte team has made it easier for us to migrate from Svelte 4 to Svelte 5. The team alrady encourage you to incrementally migrate your components as soon as you can, so you can take advantage of the new features and improvements. They are planning to add a CLI tool to help with the migration, but for now, you can take a look at how you can do it in the Svelte 5 Playground

About Svelte 5
This new version brought a lot of improvements. If you want to take a look at a project I have done with it, take a look at the article on the Incremental Game with Svelte 5 I have for you.

FAQ about Svelte 5

What is the purpose of the new $state rune in Svelte 5?

The $state rune in Svelte 5 allows variables to be declared as reactive. This ensures that their changes are perceived in every place they are used, improving the handling of reactive values.

How does $derived work in Svelte 5?

The $derived rune creates derived values from reactive variables, allowing you to avoid side effects that were common in Svelte 4 when using computed variables. It ensures the derived values remain in sync with the original reactive variables.

What has replaced the $: reactive statement in Svelte 5?

The $: reactive statement from Svelte 4 has been replaced with the $effect rune in Svelte 5. This rune allows you to run side effects when a reactive variable changes, similar to React's useEffect.

How has prop handling changed in Svelte 5?

In Svelte 5, the $props rune has replaced the export let syntax. It allows props to be accessed in a more concise and TypeScript-friendly way, offering the ability to destructure props in a single line.

What are snippets in Svelte 5?

Snippets in Svelte 5 allow you to create reusable blocks of code that can be rendered in multiple parts of your application. This feature helps keep code DRY and makes components more maintainable and flexible.

What deprecated features should I be aware of when migrating from Svelte 4 to Svelte 5?

Some deprecated features include: the svelte:component directive, beforeUpdate and afterUpdate lifecycle hooks, the export let syntax (replaced by $props), and the $: reactive syntax (replaced by $effect). Custom event handling through createEventDispatcher() is also being phased out.

Will Svelte 5 deprecate stores in the future?

According to the Svelte core maintainers, stores will not be deprecated in Svelte 5. They will continue to function as expected, but new approaches like semi-custom hooks using getters and setters will provide alternatives for managing state.

How does the Svelte team recommend migrating from Svelte 4 to Svelte 5?

The Svelte team encourages incremental migration, where you update components as needed to take advantage of Svelte 5's new features. A CLI tool is planned to assist with migration, but the Svelte 5 Playground also offers migration guidance to help transition from Svelte 4.

Can I still use the onMount lifecycle hook in Svelte 5?

Yes, the onMount hook is still available in Svelte 5 and functions the same as in Svelte 4. Despite many changes and deprecations, onMount and stores remain part of Svelte 5's functionality.
