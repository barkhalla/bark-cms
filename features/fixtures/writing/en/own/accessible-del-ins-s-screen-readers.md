Thanks to Nico Bruenjes and this amazing article from Fokus.dev, I learn about this technique to make , , and accessible to screen readers. It’s a great way to ensure that all users can understand the meaning behind these elements.

Let’s take a deep look at the issue.

The Problem: Silent Semantics

HTML gives us a few handy elements to show changes in content:

: Indicates deleted text.

: Indicates inserted text.

: Indicates text that is no longer accurate or relevant.

They’re visually styled (usually strikethrough or underline), but most screen readers don’t announce them at all.

🧪 In testing:

NVDA (2024.4.2) says “deletion” for 

VoiceOver (macOS/iOS) and Narrator do not announce 
,, or 
 meaningfully

 is never announced as “struck through” by any
major screen reader

A possible fix: Use Pseudo-Elements and Visually Hidden Text

Here’s a technique to make these elements accessible without changing their appearance.

What we’re doing:

Add screen-reader-only content using and 

Keep it visually hidden with CSS clipping

Translate if needed with for localization

CSS Snippet

Skip Code Block

Localization Tip

Don’t forget to provide translations for different languages:

Skip Code Block

We can try this out with any screen reader now to see how it works:

Skip Code Block

This feature was not included added later in the
release.

The old name FooApp is now called BarSuite.

With the CSS above, users will now hear:

“deletion start not included deletion end”

“insertion start added later insertion end”

“stricken text start FooApp stricken text end”

WCAG Criteria This Helps With

This technique supports multiple WCAG 2.2 Success Criteria:

1.1.1 Non-text Content: Ensures that all content is accessible, including text that is visually styled but not announced.

1.3.1 Info and Relationships: Ensures that the meaning of the text is conveyed to assistive technologies.

3.1.2 Language of Parts: Ensures pseudo-element content can be understood when localized.

4.1.2 Name, Role, Value: Custom semantics are conveyed properly for interactive/semantic elements

Conclusion

Semantic HTML is great, but only when it’s recognized by assistive technologies. For elements like , , and , you need a little extra love to make them truly accessible.

Using visually hidden pseudo-elements ensures that all users—not just sighted ones—understand when something has been added, removed, or deprecated.

Keep it inclusive. Keep it semantic. Keep it accessible.

Questions about Semantic Text

Why not just use ARIA?

ARIA doesn't have a role for 'stricken', 'inserted', or 'deleted' text. It also doesn't override the lack of screen reader support for these tags. Using ARIA alone won't solve the problem.

Do I need this on all <s> or <del> tags?

Only if conveying that semantic is important to the meaning. If it's decorative or obvious from context, you may not need it.

Does this work on all screen readers?

Yes, the pseudo-element + visually hidden text method works reliably across NVDA, VoiceOver, Narrator, and others.

Isn't this a hack?

It's a pragmatic enhancement. Accessibility often means bridging the gap between ideal semantics and real-world support.
