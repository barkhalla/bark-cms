# Lessons From Building a Precision Platformer in Godot

I spent most of this year building a small precision platformer in Godot 4. The kind of game where you die a lot, restart instantly, and the whole thing lives or dies on how the jump feels. I thought the hard part would be level design. It wasn't. The hard part was the hundred small decisions that make a character feel fair.

Here's what I learned, in roughly the order I learned it.

## 1. The player blames the controls, not themselves

In a precision platformer, every death has to feel like the player's fault. The moment someone thinks "I pressed jump and it didn't jump," they stop trusting the game. And once trust is gone, difficulty feels cruel instead of challenging.

That means the controls have to forgive things the player didn't notice they did wrong. Two tricks do most of the work.

**Coyote time.** Let the player jump for a few frames after they've walked off a ledge. I use about 0.1 seconds. Players never notice it's there, but without it, they swear the game ate their input.

**Jump buffering.** If the player presses jump slightly before landing, remember it and jump as soon as they touch the ground. Again, around 0.1 seconds. This makes chained jumps feel smooth instead of sticky.

In Godot I keep both as simple timers on the `CharacterBody2D`:

```gdscript
var coyote_timer := 0.0
var buffer_timer := 0.0

func _physics_process(delta: float) -> void:
    coyote_timer = COYOTE_TIME if is_on_floor() else coyote_timer - delta
    buffer_timer = JUMP_BUFFER if Input.is_action_just_pressed("jump") else buffer_timer - delta

    if buffer_timer > 0.0 and coyote_timer > 0.0:
        velocity.y = JUMP_VELOCITY
        buffer_timer = 0.0
        coyote_timer = 0.0
```

Neither of these is new. Celeste made them famous. But I underestimated how much difference they make until I turned them off for a playtest and watched people get angry.

## 2. Variable jump height is not optional

Players need to control how high they jump. A tap should be a hop, a hold should be a full jump. The easiest version: when the player releases jump while still rising, cut the upward velocity, for example by multiplying it by 0.5.

I also use a higher gravity when falling than when rising. It makes the jump arc feel snappy and less floaty. Real physics is a bad reference for platformers. You want a jump that feels good, not one that's accurate.

## 3. Put every tuning value in one place

Early on, my jump values were constants scattered across scripts. Every tweak meant hunting for the right number. I moved them all into a single resource (a `.tres` file with exported properties) that the player reads at startup. Now I can open it in the inspector, change the fall gravity, and hit play.

Even better, I added a tiny debug overlay that lets me change values while the game runs. Tuning a jump is about feel, and feel is about fast iteration. If each change takes thirty seconds to test, you'll make ten changes. If it takes two seconds, you'll make a hundred, and the hundredth will be right.

## 4. Death must be instant, restart must be instant

In a game where you die every twenty seconds, a two-second death animation adds up to minutes of waiting per session. I cut my death sequence down to a short flash, a few particles, and a respawn in under half a second. No fade to black, no loading.

To make that possible, I don't reload the scene on death. I reset the player's position and any moving hazards in the current room. Reloading the full scene was simpler to write, but it caused small hitches and reset things that shouldn't reset.

## 5. Hitboxes should be smaller than the sprite

The player's collision shape is a bit smaller than their sprite, and hazards' hitboxes are smaller than their art. If a spike's pixel touches the character's pixel but the player survives, they feel lucky. If they die without visibly touching it, they feel cheated. Always lean toward the first.

## 6. Feedback sells the movement

A jump with no dust, no sound, and no squash feels dead even if the numbers are perfect. I added a small squash on landing, a stretch on takeoff, a puff of particles, and a short sound. None of it changes the gameplay. All of it changes how the game feels. The trick is to keep it short so it never delays control.

## 7. Watch people play, and don't help them

My best data came from watching friends play without saying anything. Where they paused, where they died repeatedly, where they laughed. Where they said "that's not fair," I almost always found a hitbox or timing issue, not a skill issue.

## What I'd tell myself at the start

Build the character controller first and spend more time on it than feels reasonable. Put a single test room in your project with every kind of jump your game needs, and keep coming back to it. Levels are easy to change later. A character that doesn't feel good makes every level worse.

Godot made this pleasant. Fast iteration, a simple scene system, and GDScript that stays out of the way. The engine wasn't the hard part. Making a jump feel fair was, and it always will be.
