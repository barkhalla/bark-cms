I attended in November 2025 a cool meetup where Alex Claes talked about this nice feature called CSS Typed Arithmetic. His fascination about the feature got me curious, so I decided to dig deeper and write this blog post.

When we talk about CSS typed arithmetic, we refer to a powerful addition to CSS that allows developers to perform mathematical operations on typed values directly within CSS. This means you can now add, subtract, multiply, and divide values with specific units (like , , , etc.) while respecting their types. This opens up new possibilities for creating responsive designs, dynamic layouts, and complex calculations without relying on JavaScript or hacks.

Let’s checkout a summary table of how typed arithmetic works in CSS.

Alex’s presentation focused on how typed division, like in , is the game-changer here, since it finally lets CSS “cancel units out”, which opens the door for truly dynamic, math-driven design. We will be able to get the result of a calculation as a unitless number, which can then be used in other calculations or properties that expect a number. Let’s see how!

Practical Examples of CSS Typed Arithmetic

Let me show you some of the examples Alex brought up, plus a few more I found interesting. To test all of them properly, I recommend using a tablet or desktop browser and any Chromium-based browser. Safari and Firefox have not fully supported typed arithmetic yet.

Change Background Color Based on Element Size

We can use typed arithmetic to create a background color that changes based on the size of an element. By measuring a value, calculating a unitless factor, and then using that to compute an for hue, we can create a dynamic color effect.

Resize me to change the bg
–+
This feature is only supported in bigger resolutions and Chromium based browsers.

Change the rotation of an element based on its width

Similarly, we can change the rotation of an element based on its width using typed arithmetic. By measuring a , calculating a unitless , and then deriving an , we can rotate the element dynamically.

Resize me to change the rotation
–+
This feature is only supported in bigger resolutions and Chromium based browsers.

This could also apply easily to orto other transform properties like or . And we can combine multiple effects too! But what if we use this unitless number to change something related to time?

Change the animation duration of an element based on its width

To make this one work, make sure you do not have enabled in your OS settings, or any other way to disable animations.

Resize me to adjust the animation speed
–+
This feature is only supported in bigger resolutions and Chromium based browsers.

Resizing is cool, but we have some other examples that depend on other factors, like for example angle.

Changing the color based on the angle of rotation

We can also change the color of an element based on its angle of rotation. By measuring an , calculating a unitless , and then deriving a , we can create a dynamic color effect.

From blue to black based on angle
–+
This feature is only supported in bigger resolutions and Chromium based browsers.

Note: The above example uses the 
rule to define a custom property with an angle data
type. This allows us to animate the angle value smoothly. Do not forget to
add also the property. It will work with both true and
false, but we need to set it.

After the presentation, we discussed that these techniques will become even more powerful when , or make it to baseline CSS. However, I wondered if we could already use this to do something cool with typography.

Changing the font-weight and letter-spacing based on element width

These are particularly useful for responsive typography, where we want to adjust the font weight and letter spacing based on the size of the element.

The Last Of Us
–+
This feature is only supported in bigger resolutions and Chromium based browsers.

Conclusion

CSS typed arithmetic is a powerful feature that allows developers to perform mathematical operations on typed values directly within CSS. I think this opens up new possibilities, above all for creative people that go beyond traditional layouts and want to experiment with dynamic, math-driven designs. If I get time, I would love to explore more use cases and share them in future blog posts.

Here are other resources that might be interesting for you

Presentation by Alex Claes about CSS Typed Arithmetic

Article about CSS Typed Arithmetic by Amit Sheen on CSS-Tricks

FAQ about CSS Typed Arithmetic

What is CSS typed arithmetic?

CSS typed arithmetic is a modern feature that allows dividing values of the same CSS data type (like or ) to produce unitless numbers directly in CSS. This unlocks new responsive and dynamic styling techniques without media queries.

Why is dividing typed CSS values useful?

Because it lets developers convert between units, normalize values, and create mathematical relationships between properties. For example, you can map viewport width to angles, opacity, colors, or spacing.

Does CSS typed arithmetic work in all browsers?

No — support is still experimental. As of 2025, it's available in Safari 18.2, Chrome 140, and behind flags in some other browsers. Always check MDN and Can I Use before using it in production.

Can typed arithmetic replace media queries?

In many cases, yes. You can build responsive behavior by mapping viewport width or container size to other CSS properties using calc() and unit conversion.

Can typed arithmetic break layouts?

Yes, if you divide by unexpected values, rely on unsupported browsers, or forget to clamp results. Testing and fallbacks are recommended.
