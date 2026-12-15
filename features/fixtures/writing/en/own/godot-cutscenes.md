Cutscenes are a powerful tool for storytelling in games, but managing them efficiently can be challenging. Even though it is probably possible to exclusively rely on timelines to script their cutscenes, other approaches are possible. Thanks to Nicolas Petton, the creator of Dreamed Away, I discovered a more flexible, script-based approach using a custom CutsceneDirector class. This method leverages signals, asynchronous function calls, and modular cutscene actions, enabling greater control and ease of maintenance compared to traditional timeline approaches.

In this article, I’ll walk you through this pattern, its benefits, and how you can implement it in your Godot 4 projects.

🎮 I made my first professional game with Godot: Dimenshaper, a precision platformer where switching dimensions reshapes every room. Try the free demo on Steam

When Timelines Fall Short

While Godot’s timeline system (AnimationPlayer or Tween) is excellent for animations, it can become hard to use for cutscenes requiring multiple interactions like character movement, dialogue, or camera transitions. It is in these cases that timelines can become cumbersome and difficult to manage. However, timelines are still useful for cutscenes where you just need to animate a lot of objects or properties at the same time. The cool thing is that we can also use the timeline system in conjunction with the CutsceneDirector pattern.

So, all in all, either for simple or more complicated cases, the CutsceneDirector approach simplifies the process by creating reusable scripts for cutscene actions and keeping everything in code, making it easier to manage changes, debug issues, and scale.

The CutsceneDirector file

The main file to consider here is the CutsceneDirector script, which extends Node2D and defines reusable cutscene actions like moving characters, fading the screen, fading in and out objects, and loading dialogues. Here’s the script in action with some example actions:

As you can see, this main script includes core features like:

Signals: ensures actions are processed sequentially.

Asynchronous Functions: Using makes scripting actions intuitive.

Modular Actions: Functions like , , , or are reusable across different cutscenes.

Building a Custom Cutscene

To use the CutsceneDirector, create a script extending it for each cutscene. This allows you to define scene-specific logic while reusing common actions.

We can see here that we can easily define the cutscene actions in a sequential manner, making the script more readable and intuitive. We will also be able to reuse the actions across different cutscenes.

Advantages of the CutsceneDirector Approach

Reusability: By encapsulating actions like move_camera_to_position or load_dialogue, you can reuse them across multiple cutscenes, saving time and effort.

Debugging Made Easy: Debugging timeline-based cutscenes can be tedious. With the CutsceneDirector, errors can be pinpointed directly in the script.

Scalability: Adding new cutscene actions (e.g., rotating the camera, spawning effects) is as simple as creating a new function in the CutsceneDirector.

Code Readability: The use of await makes cutscene scripting look sequential and intuitive, reducing complexity.

FAQ about Cutscenes in Godot 4

What makes this approach better than timelines in Godot?

This method provides more control, modularity, and easier debugging. It avoids the rigidity of timelines, making it easier to adjust and reuse cutscene elements.

Can I still use animations?

Absolutely! You can integrate animations via AnimationPlayer or Tween while keeping other aspects (dialogue, camera movement) in code.

How does this approach handle performance?

Since this pattern uses Godot's lightweight signal system and asynchronous functions, it has minimal overhead.

Can I add more complex logic to cutscenes?

Yes! You can extend the cutscene system to include branching paths, dynamic camera behavior, and more by adding custom methods and signals.
