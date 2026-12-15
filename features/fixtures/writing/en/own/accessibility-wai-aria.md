This is a summary of what you will find in

the First Public Working Draft regarding WAI-ARIA 1.3

At the moment of this writing, the document is still a draft and subject to
change. The final version will be published in a couple of weeks.

Web accessibility standards keep evolving to better serve diverse user needs.
The release of WAI-ARIA(Web Accessibility Initiative - Accessible Rich
Internet Applications) 1.3 introduces essential improvements to help
developers create more inclusive websites. Let’s explore these updates in a
simple yet informative way.

Key Improvements in WAI-ARIA 1.3

New Roles and Properties

WAI-ARIA 1.3 introduces several important new roles and properties:

 and :
Provides improved support for braille users by allowing separate
braille-specific labels and descriptions.

Skip Code Block

: Allows adding a detailed description separate
from the accessible name, helping provide richer context.

Skip Code Block

Roles, , and :
These new semantic roles enrich content annotation and suggestions: Allows
adding a detailed description separate from the accessible name, helping
provide richer context.

See how nicely we can use them in nested comments:

Skip Code Block

Role : Mirrors the code element semantically—ideal for
custom components that render code snippets without using native tags.

Skip Code Block

Role : Represents a specific time or range of time,
enhancing the semantics of time-related content.

Skip Code Block

: Declares keyboard shortcuts so screen
readers can inform users (e.g., “Ctrl+S to save”).

Skip Code Block

: Provides placeholder text for non-native or
contenteditable fields, keeping the UI clean yet accessible.

Skip Code Block

Enhancements to Existing Attributes

Among the notable enhancements in WAI-ARIA 1.3, the following ones are particularly interesting: and .

The attribute serves a similar purpose to the never supported , as stated in the MDN specification. You could connect an element to a more detailed description of its content, which is especially useful for complex data or lengthy explanations.

Skip Code Block

When it comes to , we are now able to associate
multiple error messages with a single input field. This is particularly useful
for complex validation scenarios where multiple issues may need to be
communicated to the user.

Skip Code Block

Clarifications and Refinements

Better distinction between generic elements and explicit ARIA roles.

Improved definitions for roles such as figure, note, search, and complementary.

Clarified handling of attributes like aria-haspopup and aria-atomic.

Accessibility Tree and User-Agent Support

Enhanced definitions of the accessibility tree, including guidance on which elements should or shouldn’t appear in assistive technologies.

Clarified how user agents should handle changes within live regions.

FAQ about WAI-ARIA 1.3

What is the main purpose of WAI-ARIA?

WAI-ARIA helps developers create accessible interactive content, enabling assistive technologies to interpret and interact with web elements effectively.

Can I use new WAI-ARIA features immediately?

Yes, but always ensure assistive technologies and browsers you target support the latest WAI-ARIA features.

Is WAI-ARIA a replacement for semantic HTML?

No, WAI-ARIA complements semantic HTML. Always use native semantic HTML when available, enhancing it with ARIA as needed.
