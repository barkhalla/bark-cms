Before meeting Liney, I was not using my Steam Deck for testing Godot games. I did not know how simple it was to set up a workflow for local testing. I thought I had to rely on remote builds and cloud storage.

Testing your Godot game on a Steam Deck is surprisingly simple… However, the manual workflow can be a bit clunky, so we can improve it!

At first, copying files manually feels fine. But once you iterate multiple times per day, friction appears:

Copying files becomes slow

You lose focus switching devices

Small mistakes (renaming, paths) break your setup

This guide walks you through a progressive workflow that goes from manual testing to a fast SSH + rsync setup, with automation tips to make your life easier.

Let’s start with the basics and then upgrade to a more efficient workflow!

🎮 I made my first professional game with Godot: Dimenshaper, a precision platformer where switching dimensions reshapes every room. Try the free demo on Steam

Export Your Game From Godot

From Godot Engine:

Go to Project → Export

Choose Linux/X11

Export

You’ll get:

game.x86_64

game.pck

I am using the name , but you can use any name you like for your exported files. It is the name you will see later when running the game on your Steam Deck. I would also recommend to keep the export inside a dedicated folder for your game, let’s call it .

Workflow 1 — Manual (The Starting Point)

Transfer files

You have a few options:

USB stick

SD card

Cloud storage

Place them on your Steam Deck

Make executable

Run

If this works, we can proceed to add it to Steam for easier launching!

Add to Steam

Desktop Mode → Steam → Add Non-Steam Game → select executable.

It might be the case that the file type is not recognized by Steam. In that case, select All Files in the Filter options.

This is good, but it’s still a bit too much manual work. Let’s upgrade to a faster workflow.

Workflow 2 — SSH + rsync (The Real Setup)

Enable SSH on your Steam Deck

Get your IP

It might be the case here that you will have multiple network interfaces. Look for the one that is connected to your local network (Wi-Fi or Ethernet) and find the IP address associated with it.

For example: You could have the IP address on the interface, which means that your Steam Deck is reachable at .

Connect from your computer

Send your build

If your export is in :

This copies only what changed → super fast.

Why this is a game changer

Your workflow becomes:

Export

Run one command

Test immediately

No cables, no friction, no wasted time.

Important Concept — Path Stability

Steam identifies your game by its full file path. For example:

If you change the filename or the folder, Steam thinks it’s a new game — artwork and settings are lost.

Conclusion

Testing your Godot game on Steam Deck can be a smooth experience once you set up an efficient workflow. Start with manual testing to understand the process, then upgrade to SSH + rsync for a much faster iteration loop. Remember to keep your file paths stable to avoid losing your Steam configuration!

FAQ about Steam Deck + Godot workflow

Do I need SSH to test Godot games on Steam Deck?

No. You can transfer files manually. SSH just makes the workflow much faster.

What files do I actually need?

Only the game binary and the PCK file. For example: game.x86_64 and game.pck.

Should I send the whole folder or just files?

Both work. Sending the folder (like dist/ or export-linux/) is simpler if it only contains your build.

Why use rsync instead of scp?

rsync only transfers changes → faster for repeated builds.

Does SSH config affect my build?

No. It only simplifies connection to your Steam Deck.
