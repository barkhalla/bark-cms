Welcome to the third part of the SOLID principles series! If you missed the
previous parts, you can check them out here:

The S in SOLID: Single Responsibility Principle

The O in SOLID: Open/Closed Principle

In this article, we will explore the Liskov Substitution Principle, the L in
SOLID. Let’s dive in!

Liskov Substitution Principle: The L in SOLID

The Liskov Substitution Principle (LSP) states that objects of a superclass should be replaceable with objects of its subclasses without breaking the application. In other words, if class is a subclass of class , then we should be able to substitute with without unexpected consequences or errors.

The principle is named after Barbara Liskov, who first introduced it in a conference paper on data abstraction. LSP is crucial for creating robust and maintainable software systems. It keeps your inheritance hierarchy logical, ensuring that derived classes extend functionality in consistent, compatible ways.

Key Ideas Behind LSP

Behavioral Compatibility: Subclasses must not violate the properties and behavior established by the superclass.

Preconditions and Postconditions: A subclass should not strengthen the superclass’s preconditions, nor weaken its postconditions.

No Unexpected Exceptions: A subclass should not throw unexpected exceptions that the superclass does not handle.

No Narrowing of Input Ranges: A subclass should not narrow down input parameters (e.g., via stricter validations) if the base class was more flexible.

By following LSP, you create a clear and consistent inheritance structure, making your codebase easier to understand, extend, and maintain.

Simple Bird Example

A classic, simpler example is the “bird” scenario, which highlights how LSP can be violated if we assume all birds behave identically (e.g., flying).

Violation: Forcing All Birds to Fly

Here, Penguin violates LSP because we are substituting a Bird with a subclass that can’t fulfill the fly() contract. The original Bird class expects all birds to fly, so this leads to broken expectations in testFlying().

Fixing the Violation

Option A: Separate Flyable vs. Non-Flyable

Now, we don’t assume all birds must implement . We’ve split “bird-ness” into more specific behaviors, so we don’t break LSP.

Option B: Use Composition

If you want to introduce different capabilities (flying, swimming, etc.), define them as separate small interfaces or classes and compose them where needed instead of forcing every bird to implement everything.

LSP Example in React

Even though React rarely involves class inheritance directly, you could still see LSP-like concerns in specialized components or shared hooks.

Button Variations

Imagine you have a base Button component and then create a LinkButton. If LinkButton extends the same props and behaves consistently, it’s good. If it changes how those props work (e.g., ignoring onClick or expecting brand-new required props), it could violate LSP.

Here, can be substituted anywhere a is expected (as long as the caller provides too, or you make it optional). We don’t break or usage. If started throwing errors unless a new prop was given—while ignoring the original —that would be a violation.

LSP Example in Svelte

Svelte relies on component composition rather than class-based inheritance, but the concept of substitutability can still apply to how you structure components.

Base Alert vs. Dismissible Alert

Let’s assume we have a and a extending it. I will old, boring Svelte 4 for this example.

You can substitute with for a certain portion of your code without breaking expectations: you still display a message and a type, plus you add the dismiss button. If, however, changed how worked or required an additional mandatory prop, it might not be a direct substitute anymore.

Other Real-World Cases

Tracking Components (Analytics/Ecommerce)

You might have an interface and a that logs page views and clicks. An extends it with purchase tracking but keeps the original methods intact.

As long as doesn’t break the original contract (e.g., doesn’t throw errors if the data is missing), any code that expects an can swap in an safely.

Base Modal vs. Specialized Modals

You might have a that respects an isOpen prop and a that extends it with a close button. If still responds to the same way, you preserve LSP. If it changed the meaning of or broke how it toggles visibility, you’d violate LSP.

Fetch/HTTP Clients

You may start with a that handles generic fetch logic. Then you create an adding auth headers. If the subclass keeps the same method signatures and return types, it’s LSP-compliant. If it changes the data shape or throws unexpected errors, that breaks existing expectations and violates LSP.

Conclusion

The Liskov Substitution Principle keeps inheritance or extended components logical and consistent. If a subclass or specialized component breaks the “contract” of its base (e.g., the expected methods and behavior), it causes unexpected results or errors.

By following LSP, your derived classes (or specialized components) will integrate seamlessly wherever the base classes (or base components) are expected. This ensures your code remains reliable, testable, and consistent—making refactoring and future enhancements much smoother.

Stay tuned for the next article in this SOLID series, where we’ll delve into the Interface Segregation Principle (the I in SOLID).

Here are other articles that might be interesting for you

The S in SOLID: Single Responsibility Principle

The O in SOLID: Open/Closed Principle

Do you want to prototype your ideas faster?

Check out this simple and clean retro landing page template built with Astro. It includes several pages, dark/light mode, SEO support, newsletter form, and more!See more

FAQ about Liskov Substitution Principle

What is the Liskov Substitution Principle in simple terms?

LSP states that subclasses should be replaceable for their base classes without causing unexpected behavior. Essentially, derived types must fully adhere to the contract of their parent types.

What happens if I violate LSP?

You may run into unexpected runtime errors, or your code may behave in ways that are inconsistent with the base class. This makes debugging harder and can introduce subtle bugs.

How does LSP apply to React components?

In React, LSP-like issues can arise when you create specialized versions of base components. If your specialized component breaks the expected prop or lifecycle contract, you violate LSP and risk breaking existing code.

Do I always have to avoid inheritance to adhere to LSP?

No, inheritance can be fine if the subclasses truly respect the same contract. However, if you find yourself frequently overriding core behavior, composition is often a better strategy than forced inheritance.
