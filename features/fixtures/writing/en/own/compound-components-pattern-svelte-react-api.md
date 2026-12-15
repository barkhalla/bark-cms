When designing UI libraries or design systems, developers often face the
problem of prop soup, that is components with endless props. They become hard
to read, rigid, and bloated.

A cleaner approach is the Compound Components Pattern, as we will see through
this article.

Why Compound Components?

First, I want to show you what we’re trying to avoid. Imagine we need to create a Card component. Even though it might look simple at first, it can quickly become bloated with props. Let’s say we’re working in the React ecosystem, though the same idea also applies to Svelte.

Hell is also paved with good intentions.

At this point, you might be thinking: “Come on, Manuel, I’ve seen worse!” True, no doubt about that. But we can still find ways to avoid it.

Otherwise, adding just a couple of new features to the Card component, such as an image or a badge, would mean introducing even more props, making it more complex and harder to read.

Another approach could be to create multiple components, such as , , and so on. But this quickly leads to a combinatorial explosion of components, which makes things harder to maintain and use. (Still better than prop soup, though.)

The Compound Components Pattern

The Compound Components Pattern (also known as Components as API, or Slot-Based API in Svelte 4) is a design approach that makes components more flexible and reusable by breaking them down into smaller, more manageable pieces.

If you want to see exactly how to implement this pattern in Svelte 4, Svelte
5 and React, check out the following GitHub repository:

Repository with examples in Svelte 4, Svelte 5 and React

All the work we saw with props can be split into smaller components that we compose together. This way, we can build a Card component that’s easier to read, more flexible, and highly reusable. Here’s an example of how it might look using Svelte 4 syntax:

I really like this example because it clearly shows how the card can be divided into three main parts: header, body, and footer. In this approach, I wanted to combine elements that receive props with plain text (see the component), along with elements that act more like free-form wrappers (see the and components).

With this structure:

 handles box shadows, elevation, and size.

 manages the title, subtitle, and whether a bottom border should be rendered ( boolean). Padding is predefined.

 is the most flexible, with just padding applied.

 is also flexible, supporting alignment properties and a separation option for a top border.

You could also expand this with variants, letting Card.Root toggle the whole component by switching a couple of CSS variables. Or, you can pass classes directly to the specific part you want (looking at you, Tailwind friends 👋). If you’re not using Tailwind, you can still pass custom classes and apply them globally, but I try to avoid that when possible.

Overall, this approach strikes a nice balance between flexibility and ease of use. In my opinion, once you go beyond four props in a single component, you’re heading straight into prop soup territory.

And by the way, the reason this setup works so smoothly is that everything is exported through a barrel file like this:

The issue with this approach is that 
slots are deprecated in Svelte 5, so we need to look for an
alternative. And no—much as I enjoy using snippets in Svelte 5—they’re not the
right solution here.

A solid alternative is the one used by 
shadcn-svelte,
where every component is exported separately. The main component acts as a
simple wrapper, and each subcomponent is also a wrapper that renders its
children inside.

In the repo I created, I started with that approach and extended it a bit to
support more variants.

See an example of how any of this wrapper components looks like:

I got also these methods from shadcn that I find very useful for this pattern:

You might be wondering why we need the prop in all the
components. The reason is that it gives us control over the component’s DOM
element and provides flexibility for advanced use cases, such as animations or
integrations with third-party libraries. It’s optional, but highly
recommended.

Compound Components Pattern in React?

If we wanted to do this in React, we could start simple with something like
this:

One advantage of React over Svelte is that we can keep everything in the same
file and export it as a single component, instead of splitting it across
multiple files. But the core idea remains the same.

Later on, we could add context to share state between the components, for example, to auto-wire , roles, or IDs. And to have references to the DOM elements, we could use (until React 18). Later on, with React 19, we will have to pass refs as props to make it work. See all that in the repo.

Conclusion

Compound components make your UI code more declarative, accessible, and developer-friendly.

Whether you’re working in React 18, React 19 or Svelte 4 or Svelte 5, the idea is the same: break down complex components into composable building blocks that can be assembled naturally.

We will:

Write less code (no endless prop drilling).

Deliver more flexibility to teams consuming your components.

Ensure accessibility is built-in, not bolted on.

Keep your markup semantic and expressive.

Your future self (and your team) will thank you.

Repository with examples in Svelte 4, Svelte 5, React 18 and React 19

FAQ about Compound Components Pattern

What are compound components?

Compound components are a design pattern that allows you to create flexible and reusable components by breaking them down into smaller, more manageable pieces.

When should I avoid 'prop soup'?

If a component grows beyond 3–4 props for layout/content, it’s a good signal to refactor into compound components. But this is just my opinion, so take it with a grain of salt.

Is this pattern only for cards?

Not at all. It’s perfect for any component with distinct sections: modals (header/body/footer), menus (trigger/item/group), tabs, forms, etc.

Does this impact performance?

No. It’s just regular components — the overhead is negligible in React or Svelte.

Can I mix props and compound children?

Yes. Commonly, you’ll have high-level props for variants (variant="elevated") while using children for structural parts.

What about accessibility?

Subcomponents can use context to auto-wire aria-labelledby, roles, or IDs. This reduces mistakes and ensures accessibility is baked in. This is how we did it in the Svelte example with the aria-labelledby in the root of the card.
