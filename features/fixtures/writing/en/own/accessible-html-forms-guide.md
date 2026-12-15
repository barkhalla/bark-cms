Web forms are everywhere — signups, logins, feedback, contact, checkout. But too often, they are designed only for visual users. For users relying on screen readers, keyboard navigation, or other assistive technologies, poorly built forms can be a major barrier.

In this step-by-step tutorial, we’ll build a fully accessible HTML form using custom JavaScript validation and WCAG-aligned techniques.

This video demonstrates how the accessible form behaves in the browser:
showing validation only after the first submit attempt, highlighting invalid
fields, displaying inline and summary errors, and revealing a confirmation
screen after successful validation.

We’ll explain every decision along the way and offer clean, reusable code examples for your own projects. But first, why should we do custom validation?

By the end of this article, we should be able to build a form like the one
you find in this codepen.

Why custom validation instead of the browser’s native one?

HTML5 gives us native validation with required, type=“email”, and similar attributes. While useful, this approach has important accessibility and UX limitations:

Benefits of custom form validation:

Custom, translatable messages: Native error messages are browser-controlled and not always localizable.

Full screen reader support: With ARIA attributes, you can link inputs to their error messages semantically.

Cross-browser consistency: Native validation styles and behaviors differ across browsers.

Control over timing: You decide when and how validation occurs — on blur, after submit, etc.

Advanced flows: You can show confirmation screens, store form data temporarily, or do conditional validation.

Validation approaches

There are several approaches to client-side form validation: validating on every keystroke (), on value change (), on focus loss (), or only on form submission. In this tutorial, we’ve chosen a “submit-then-blur” strategy — also known as deferred or progressive validation. This means the form waits to show errors until the first submit attempt, and only then starts validating individual fields as the user revisits them. This approach strikes a balance between usability and accessibility: it avoids overwhelming users with premature feedback, while still offering guidance as they correct mistakes — making it a solid, user-friendly pattern for accessible forms.

Steps for building this accessible form

Step 1: Basic form structure

We start with a simple contact form with the following fields:

First name (required)

Last name (required)

Optional message

Checkbox to accept data treatment (required)

Here’s the HTML:

Let’s break down the key parts:

: This attribute disables the browser’s native validation, allowing us to handle it ourselves.

: Indicates whether a field is required. This is important for screen readers.

: Indicates whether the field has an error. This is updated dynamically based on validation.

: Links the input to its error message, allowing screen readers to announce it when the input is focused.

: This role is used for error messages to ensure they are announced immediately by screen readers.

: This attribute is used for the error summary to ensure that screen readers announce it when it changes.

Error messages: Each input has an associated error message that is hidden by default. We will show it when validation fails.

Error summary: This is a container for the error messages. It will be updated dynamically based on the validation results.

autocomplete: This attribute is used to help users fill in their information faster. It provides hints to the browser about what type of data is expected in the field.

I assume that you are familiar with the basics of HTML and CSS, so I won’t go into detail about styling. However, you can always take a look at how I did it in the codepen.

Another thing that we can do here is to add the markup for the confirmation screen, which will be shown after the form is successfully submitted. We will hide it by default and show it when needed.

Let’s move on to the validation logic using JavaScript.

Step 2: JavaScript validation logic

The process when validating the fields will be the following:

We set the attribute to if the field is invalid, and if it is valid.

We set the attribute to the ID of the error message if the field is invalid, and remove it if it is valid.

We update a summary list below the form so users can see all errors together.

We use to ensure that the error message is announced by screen readers.

We’ll start by setting up the form references and the list of fields to validate:

Now let’s create the function that checks if a single field is valid:

Then we define a helper to collect and show all current errors in a summary:

Now we can build the main function to validate the form:

This function iterates through all fields, validates them, and updates the summary. If any field is invalid, it focuses on the first one.

We’ll now continue to the in the next step.

Step 3: Validate only after first submit attempt

Instead of overwhelming users with errors immediately, we wait until the first form submission. After that, each field is validated on . This improves usability and reduces frustration for everyone.

On blur, we revalidate and update the summary accordingly:

Step 4: Focus the first invalid field after submit

Good UX: when the user submits and there are errors, move focus to the first invalid field. This helps both sighted keyboard users and screen reader users find the problem instantly.

This addresses WCAG 2.4.3 - Focus Order and 3.3.2 - Labels or Instructions.

Step 5: Don’t rely on color alone

To meet WCAG 1.4.1 - Use of Color, errors are:

Marked with visible text

Accompanied by a red border and warning icon (not just color alone)

Read aloud by screen readers via role=“alert”

This ensures users with low vision or color blindness are still aware of problems.

Step 6: Add session storage for data persistence

After all fields are valid, we show a confirmation screen where users can double-check their input or edit it.

To avoid losing data if the page is accidentally refreshed, we temporarily store form input in and clean it up after final submission. In order to do that, we could have some helpers:

Step 7: Final submission with confirmation

After users review their data on the confirmation screen, they can either edit it or confirm submission. On final submission, we clear the session storage and reset the form.

This code does three things:

On submit, if all fields are valid, hide the form and show the confirmation.

If the user clicks Edit, hide confirmation and show the form again (with their data intact).

If they click Confirm, clear session data, reset the form, and return to the initial state.

WCAG Guidelines Covered

This tutorial tries to cover many WCAG 2.2 guidelines, including:

1.3.1 - Info and Relationships (A): All inputs use semantically correct HTML with associated label elements. This ensures screen readers understand the relationship between fields and labels.

1.4.1 - Use of Color (A): Error states are conveyed with both icons and visible text, not relying on color alone, making the form usable for colorblind users.

1.4.3 - Contrast Minimum (AA): Text, including error messages and button labels, has sufficient contrast with the background to ensure readability.

1.4.11 - Non-Text Contrast (AA): Visual indicators such as input borders and error icons have strong contrast with adjacent elements, aiding users with visual impairments.

2.1.1 - Keyboard Accessibility (A): All elements (inputs, buttons, navigation) are operable via keyboard without needing a mouse or touch input.

2.4.3 - Focus Order (A): The form maintains a logical focus order. When validation fails, focus is moved to the first invalid field, guiding users directly to the problem.

3.3.1 - Error Identification (A): Invalid fields are identified using , and associated messages are clearly rendered and announced via .

3.3.2 - Labels or Instructions (A): Each field has a descriptive label, and required fields are indicated clearly with additional instructions.

3.3.3 - Error Suggestion (AA): Error messages provide helpful suggestions in plain language so users know what to do to fix the problem.

3.3.4 - Error Prevention: Legal, Financial, Data (AA): Before final submission, a confirmation screen allows users to review and edit their data, reducing the chance of mistakes.

Conclusion

Accessible forms are not just a checkbox for compliance — they’re about real people having a fair, smooth, and inclusive experience on the web.

This tutorial gave you a complete, WCAG-aligned approach to accessible forms using just HTML, CSS, and JavaScript. You now have a pattern you can reuse in production applications, and improve upon with your own design system or framework.

Accessibility is not a feature — it’s a responsibility.

Questions about Accessible Forms

Why use aria-required instead of required?

Because we use novalidate, native HTML validation is bypassed. aria-required informs assistive tech that a field is still mandatory.

Isn't aria-describedby enough for error messages?

It's helpful, but aria-errormessage has a clearer semantic meaning when used with aria-invalid. It tells screen readers: this is an error.

Should I use ARIA roles everywhere?

Only where necessary. For example, use role="alert" for error messages, but don't override native roles like or .

Why validate on blur and not change?

On change validation can be disruptive. blur ensures validation only happens after users finish interacting with the field, creating a smoother experience.
