Why does one game feel amazing in your hands, while another one with exactly
the same mechanics feels flat? Most of the time, the answer is game feel:
all the small details that nobody notices until they’re missing.

I make precision platformers, so for me this isn’t theory. A jump pressed two frames too late, a hit without any weight or a camera that hides the next spike can ruin a level that looks perfect on paper.

I don’t remember one exact moment when game feel “clicked” for me. It’s more something we’ve been seeing again and again over the years, and every time we get the chance, we add it. In our last game jam entry, Litterbug, you fly a rocket that has to dodge the trash it drops itself (a bit like Snake). Score popups, combos, particles, shake, flashes: a good part of this article is in there somewhere.

Recently I came across a great 12 Principles of Game Feel infographic by Ali Farha and thought: this deserves animations. So I took his 12, added 8 more that I’d personally miss in any platformer, and made a small WITHOUT vs. WITH loop for each one. You’ll also find some Godot 4 snippets along the way, because I can’t help it.

How to read the animations: the left side is always
WITHOUT the principle, the right side is WITH it. They’re short, muted
loops that pause when they’re off-screen. Every clip has a pause button,
and if your system is set to reduce motion, they won’t play until you
press it (yes, I’m the accessibility guy, I had to).

What Is Game Feel?

Steve Swink, who literally wrote the book on it (Game Feel, 2008), describes it as:

Real-time control of virtual objects in a simulated space, with interactions emphasized by polish.

In practice, game feel lives in the tiny gap between your input and the game’s answer. None of the principles below change what your game does. They change how it feels while it does it. That’s also why they’re so easy to forget: a game without them still works.

I grouped the 20 principles into four families, because I think it’s easier to remember them that way:

Control: does the game do what the player meant?

Impact: do actions feel like they have force?

Motion: do things move like they have weight and life?

Feedback and fairness: does the game answer back, clearly and fairly?

1. Control: How the Game Feels in Your Hands

This is the family players notice the least and blame the most. Nobody writes a Steam review saying “the input buffer is too short”. They write “the controls are broken”.

Input Responsiveness

The time between pressing a button and seeing something happen. If there’s a couple hundred milliseconds of lag (a slow animation, too much smoothing, a long wind-up), the character feels heavy and disconnected, even if everything else is perfect.

In Godot, read the input in and apply the velocity right away. If your design needs a wind-up animation, start moving during the animation, not after it.

Coyote Time and Input Buffering

I’m putting these two together because they solve the same problem from both sides: the player was almost on time.

Coyote time is a small grace period after you run off a ledge (usually around 0.1 seconds) where jumping still works. The name comes from Wile E. Coyote, who famously only falls once he looks down.

Input buffering is the opposite: you press jump a bit before landing, and instead of throwing that press away, the game remembers it for a few frames and jumps the moment you touch the ground.

Both are just two timers, so here they are in one snippet:

Dimenshaper uses both. Before the demo was out on Steam (and on the Steam Deck), I tested them with a lot of people, and I stopped tweaking the values when most of them told me it felt good. In the end, that’s what matters: not whether it’s 0.1 or 0.12 seconds, but whether it feels good to the people playing.

If you want to go deeper, Maddy Thorson wrote a short article about these “forgiveness” tricks in Celeste: Celeste & Forgiveness. Worth the five minutes.

Variable Jump Height

Tap for a small hop, hold for a full jump. Sounds like a detail, but now the player isn’t just triggering a jump, they’re shaping the arc. In tight levels that’s the difference between precise control and hitting your head on every ceiling.

The classic way to do it is a jump cut: when the player releases the button while still going up, you cut the upward velocity.

Acceleration and Easing

How fast your character reaches top speed, and how fast it stops. Slow ramps feel like running on ice. Snappy ones feel tight. Same top speed, completely different game.

 is your best friend here:

Once you have separate values for accelerating, braking, turning around and moving in the air, you can tune the feel of a character for hours (ask me how I know: Dimenshaper has its own acceleration curves too).

🎮 I made my first professional game with Godot: Dimenshaper, a precision platformer where switching dimensions reshapes every room. Try the free demo on Steam

2. Impact: Making Hits Land

This family is about force. When something hits, falls or explodes, you should feel it in your hands, even if your controller doesn’t vibrate.

Hit Stop

A tiny freeze at the moment of impact, usually between 3 and 6 frames. Attacker and target stop, the target flashes, and then the knockback kicks in. You’ll never consciously see it, but it’s a big part of why hits in good action games feel heavy.

Freezing the whole game is the lazy version, and for a small project it’s totally fine. In bigger games you usually pause only the two characters involved, so the UI and the music keep going.

Camera Shake

A short shake when something heavy lands. The important part is that it fades out quickly. A shake that’s too long or too strong stops being feedback and becomes noise (and motion sickness, more on that later).

If you want to see how far a bit of shake can take a game, watch Jan Willem Nijman’s classic talk The Art of Screenshake. It’s from 2013 and still holds up.

For the implementation, I like the trauma model from Squirrel Eiserloh’s GDC talk on camera math: events add “trauma”, trauma decays over time, and the shake grows with trauma squared. Small hits stay subtle, big ones feel big.

We used a lot of camera shake in Beyond the Spin, our entry for a jam with the theme “Spin to Win”. It’s a collection of minigames, and several of them shake the camera, like the very first one, where you play Michael Jackson and have to make him spin.

Knockback and Recoil

Every shot pushes the shooter back a bit, and every hit pushes the target away. Without this, bullets just disappear into enemies and you have to trust the damage numbers. With it, you can actually see the force.

Screen Flash

A quick white flash when you take damage. Combine it with a health bar that drops and then drains slowly (the gray part in the clip), and the player knows immediately what happened and how bad it was.

In Godot: a white in a , with its alpha tweened from 0.8 to 0 in about 0.12 seconds. Be careful with this one though. I’ll explain why in the accessibility section.

Slow Motion

Drop time to a fraction for half a second on a big moment, like the final hit on a boss. It’s basically a long, cinematic hit stop. The trick is to use it rarely, otherwise it stops being special very fast.

3. Motion: Weight and Life

Most of this family comes from animation. Disney’s animators figured it out almost a hundred years ago, and it works just as well for a square made of eight pixels.

Squash and Stretch

Stretch the ball while it falls, squash it when it hits the ground. That’s it. You don’t touch the physics at all, and suddenly the ball has weight and energy instead of looking like a sticker sliding around.

Call it when landing (squash) and when jumping (stretch, something like ). Small tip: put the sprite’s origin at its feet, so it squashes into the floor instead of floating.

Weight and Physics

A heavy stone block shouldn’t fall and bounce like a rubber ball. When objects behave the way they look, players can read the world and predict what’s going to happen.

In Godot, give heavier objects stronger gravity and less bounce. With that’s , and a with low . With , just expose gravity and bounciness per object type.

Anticipation

The wind-up before the action. An enemy that pulls back before charging is telling you what it’s about to do. Without it, you just get hit and it feels cheap. With it, you get a fair chance to react, and funnily enough, the attack even feels stronger because you saw it coming.

In Godot, I’d add a state to the enemy’s state machine, with a clear pose, a sound and 0.3 to 0.6 seconds of duration. If you want harder enemies, make the wind-up shorter, not the attack faster.

Trails and Motion Blur

Fast objects can look like they’re teleporting between frames. A trail behind them shows speed and direction at a glance.

A that remembers the last positions is enough:

Add a from 0 to 1 and a transparent-to-white gradient, and you get a nice tapering trail.

Appeal and Character

Give a plain square two eyes, let it blink, breathe and look around, and people start caring about it. I find this one fascinating, because it costs almost nothing.

The protagonist of Hexactly, our cozy hex puzzle game, is a small hexagon that blinks and that you can dress up with different skins. Even that little bit gives it some personality, but to be honest there’s still a lot of potential here: it could react when you merge tiles, look at the tile you’re about to touch, or get a bit nervous when the board is almost full.

In Godot: a breathing idle (a tiny looping scale tween), a random blink timer and eyes that use or a clamped offset towards whatever they should look at.

4. Feedback and Fairness: The Game Answers Back

The last family is about communication. Every action should get a clear answer, and when the game punishes you, it should feel fair.

Juice

Juice means getting as much output as possible out of every input. Picking up a coin could just make it disappear. Or the coin can pop, burst into sparks, make your character hop and bump the score counter.

For me, juice isn’t one technique but more of a habit: for every event in your game, ask yourself “how could this answer the player a bit more?”. If you haven’t seen it yet, Juice It or Lose It by Martin Jonasson and Petri Purho is still the best demo of this idea.

Particle Effects

A few sparks, a puff of dust, some debris. Particles confirm that something happened and make the world react to you. Small, fast and short-lived usually works best.

Audio Feedback

Try muting a game you love and play for five minutes. It instantly feels weaker. Sound carries a huge part of the impact. Layer a low thump, a crunchy mid and a short tail, and vary the pitch a little so it doesn’t get repetitive.

Godot can also do this for you with an , which randomizes pitch, volume and even which sample plays.

Camera Lookahead

A good camera doesn’t just follow the player, it looks ahead. If you’re running right, show more of what’s on the right. Add some smoothing so it doesn’t feel stiff, and players react to the level instead of to surprises.

If you’re also using the shake from before, add both offsets together instead of overwriting one with the other. And if you need cameras for cutscenes too, I wrote about a Godot 4 Camera Switcher a while ago.

Invincibility Frames

After you get hit, you blink for a moment and nothing can hurt you. Without i-frames, three projectiles in a row can kill you before you even understand what happened. With them, every hit is readable, and dying feels like your fault (which is exactly what you want).

Game Feel and Accessibility: Juice With an Off Switch

I work a lot with web accessibility, so I couldn’t write about screen shake and flashes without this part. The same effects that make a game feel great can make it unplayable for some people.

Screen shake can cause motion sickness. Add a setting to reduce or turn it off. A multiplier on is literally one line.

Flashes can be dangerous for photosensitive players. Avoid more than three flashes per second, keep full-screen flashes short and not too intense, and let players disable them. The web has the same rule in WCAG (2.3.1 Three Flashes or Below Threshold), by the way.

Slow motion and hit stop are usually fine, but they change timing, so keep them consistent for players who play by rhythm.

Don’t rely on only one channel. Pair important sounds with something visual for players who are deaf or play muted, and the other way around.

In my own games I try to make all of these effects completely optional, without losing the rest of the experience: screen shake, chromatic aberration and flashes should all be possible to turn off. In Litterbug, for example, you can reduce the shake, the flashes and the flickering lines in the options.

Good game feel isn’t about maximum intensity. It’s about the right amount for each player.

Stack Them: A Quick Checklist

None of these is magic on its own. It gets interesting when you stack them: a jump with coyote time, buffering, variable height, squash and stretch, a dust puff and a soft landing sound feels like a different game than a plain jump, even though the mechanic is exactly the same.

If you only have one afternoon, start with the Control family. It’s cheap, nobody sees it and everybody feels it.

Conclusion

Game feel isn’t something you add the week before release. It’s a lot of small decisions about timing, motion, camera and sound, and most of them are a few lines of code plus an evening of tweaking values.

My favorite principle, even though it’s probably the most basic one, is juice. I want everything in my games to feel a bit wobbly and alive.

My suggestion: pick one principle, add it to whatever you’re working on right now, and compare with and without, just like in the clips. And if you want to think about how all these details connect into the bigger picture, my article on systems thinking in game design is a good next read.

FAQ about Game Feel

What is game feel?

Game feel is how it feels to control a game, moment to moment: how responsive, heavy and fair every action is. It comes from small details like input timing, animation, camera, particles and sound, not from the core mechanics themselves.

What is the difference between game feel and juice?

Game feel is the whole experience of control. Juice is one part of it: the extra feedback (particles, shake, sound, squash and stretch) that makes an action produce a big response. A game can be very juicy and still feel bad if the controls aren’t responsive.

How long should coyote time and input buffering be?

Most platformers use something between 0.08 and 0.15 seconds for both. Around 0.1 seconds is a good starting point, and then you tune it by playtesting.

How do you implement hit stop in Godot?

The quick way is to set Engine.time_scale to 0 for a few frames and restore it with a timer that ignores the time scale: get_tree().create_timer(duration, true, false, true). In bigger games you usually pause only the attacker and the target instead of the whole game.

Can too much juice make a game worse?

Yes. Too much shake, flashing or slow motion becomes noise, can cause motion sickness and can be dangerous for photosensitive players. Scale effects to how important the event is, and let players reduce or turn off screen shake and flashes.

Where do the 12 original principles come from?

The first 12 follow a game feel infographic shared on LinkedIn by Ali Farha. They build on older ideas like Disney’s 12 principles of animation, Steve Swink’s book Game Feel and talks like Juice It or Lose It and The Art of Screenshake. The other 8 focus on controls and fairness.

References

Steve Swink, Game Feel: A Game Designer’s Guide to Virtual Sensation (2008).

Martin Jonasson and Petri Purho, Juice It or Lose It (GDC talk, 2012).

Jan Willem Nijman (Vlambeer), The Art of Screenshake (talk, 2013).

Squirrel Eiserloh, Juicing Your Cameras With Math (GDC 2016).

Maddy Thorson, Celeste & Forgiveness.

Frank Thomas and Ollie Johnston, The Illusion of Life: Disney Animation (1981), where squash and stretch, anticipation and appeal come from.

Ali Farha, “12 Principles of Game Feel” infographic on LinkedIn, the base for the first 12 principles.

All animations were made for this article by Barkhalla Studios.
