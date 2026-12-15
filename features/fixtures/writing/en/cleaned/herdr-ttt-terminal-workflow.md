Right now most of my work happens in one terminal window. Coding agents run
in panes, and when one of them finishes, I open an editor right next to it to
check what it did. Two tools make that possible: herdr and ttt.

I wrote this post together with Giang Nguyen, and a big thanks goes to him: Giang is the one who showed me both tools.

The Problem Is Not Starting Agents

Starting a coding agent is easy. Running three of them in three projects is where it gets messy, and the hard part is not the agents themselves. It is knowing which one is waiting for you.

A normal terminal tab can’t tell you that an agent stopped ten minutes ago to ask a question. tmux keeps your sessions alive, but it treats every process the same: for tmux an agent is just text scrolling by. So you end up clicking through tabs to find the one that is stuck.

herdr: One Window for All Your Agents

herdr calls itself “the runtime your coding agents live on”. It is a terminal workspace manager, built by ogulcancelik, written in Rust and released under the Apache 2.0 license. It ships as one binary and runs inside the terminal you already use, so your fonts, theme and shell config stay the same.

The structure is simple:

Workspaces, usually one per repo or task.

Tabs inside each workspace, for example one for agents and one for a dev server.

Panes, which are real terminals you split right or down.

What makes it different from tmux is that herdr recognizes the agents running in those panes: Claude Code, Codex, Cursor, OpenCode and others. Every pane is marked as working, blocked or idle, and the sidebar rolls those states up per workspace. Blocked means the agent is waiting for your input, so you see at a glance where you are needed. herdr can also play a sound or send a system notification when an agent in a background pane changes state.

A few other things that make it pleasant:

Detach without stopping work. Closing the window or pressing detaches, and the panes keep running in a background server. reattaches.

Keyboard and mouse. You get tmux-style prefix keys ( by default, to split right, for a new tab), and you can also click to focus, drag borders and right-click for menus.

Agents can drive it too. Through its CLI and socket API, agents can open panes, prompt each other and wait until another agent is really blocked. herdr ships a skill file that teaches them how, and I show the install further down.

Plugins. This is where ttt comes in.

herdr is still before version 1.0 (version 0.9.5 when we wrote this). It
restores your saved layout after a restart and can resume sessions of
supported agents, but the original processes do not survive a reboot.

ttt: A VS Code-Like Editor That Lives in the Terminal

ttt, short for Terminal Text Tool, is an IDE that runs in your terminal. It is written in Go by Eugene Yakhnenko, released under the MIT license, and ships as a single binary with zero config.

The idea behind it is that you shouldn’t have to pick between a familiar editor and staying in the terminal. Vim and Neovim already live there, but as its author puts it, “modal editing is a wall”. ttt looks and behaves like VS Code instead:

Menus, dialogs, mouse support and right-click context menus.

A file explorer, tabs and for the command palette.

Normal shortcuts like , and , with no modes to learn.

LSP for more than 23 languages: completions, diagnostics, go to definition and rename.

Git built in: stage, commit, inline diffs, blame and GitHub PR review. You can open a pull request by its URL.

Search across files powered by ripgrep, an integrated terminal and Lua plugins.

The author built it with terminal agents in mind. The agent works in the terminal, so the editor you use to review its changes should live there too. His summary is the best one I have read: “Your agent works. You review. Same context, same window.”

Why the Combination Works

On their own, herdr organizes the agents and ttt is a good terminal editor. Together they close the loop.

ttt ships a herdr plugin that opens the editor as a pane inside your herdr workspace, already pointed at the active worktree or workspace folder. Right-clicks go to ttt, so its context menus work, while right-clicking the pane frame still opens herdr’s menu.

So the loop is: an agent finishes, the sidebar shows it, you press , and the project is open in ttt next to the agent. You read the diff, fix a line by hand if needed, and switch back to the agent tab. You never leave the window and never wait for a second app to start.

How to Set Up herdr and ttt on a Mac

These are the steps I needed on my Mac.

1. Install herdr. It is on Homebrew:

If you don’t use Homebrew, there is also an install script: .

2. Install ttt from its tap. On my Mac I also had to trust the tap before installing:

3. Install the herdr plugin for ttt:

The plugin installs the binary on its own if it can’t find it on your . Installing it with Homebrew first keeps updates in one place.

4. Add a keybinding. Open (create it if it doesn’t exist) and add:

5. Reload the config. Restart herdr, or apply the change to the running server:

Now press , let go, and press . ttt opens in a new tab of the current workspace. shows all active bindings if you forget one.

Optional: Teach Your Agent to Drive herdr

So far you are the one pressing the keys. But herdr also has a CLI, and an agent can use it just like you use the keyboard. To make that easy, herdr ships an agent skill: a Markdown file that explains to the agent how to control the session it is running in.

Install it once for all supported agents:

Leave out to install it only into the current project. If your agent has no skill system, prints the file for your installed version, and you can paste it into the agent’s instructions.

With the skill, an agent inside a herdr pane can:

Look around: list workspaces, tabs, panes and the other agents next to it.

Split a pane and run a command without stealing your focus, for example a dev server or a test run that you can watch.

Read the output of a pane, so it sees the build error itself and you don’t have to paste it.

Wait until a server is up, a test run is done or another agent has finished.

Start a helper agent in a sibling pane, give it a prompt and wait for the answer.

In practice you just ask for it:

Use herdr to start the dev server in a pane next to you and tell me when it is ready.

Use herdr to start a second agent on the right and let it review the current diff.

Two rules in the skill are worth knowing:

It only works inside herdr. herdr sets in every pane it manages. If the variable is missing, the skill tells the agent to stop, so an agent outside herdr can’t take over a session it doesn’t own.

You have to ask for it. The skill is meant for when you mention herdr by name. The agent should not start splitting panes just because a task could use a second terminal.

The skill file belongs to a herdr release, and the installed binary
has the last word on the command syntax. After a herdr update, run the
install command again so both match.

Review a GitHub Pull Request in ttt

One ttt feature deserves its own section, because it fits this workflow so well: ttt can open a GitHub pull request directly. You don’t clone anything and you don’t switch branches. That matters when an agent is in the middle of a task on your current branch and a colleague asks for a review.

ttt uses the GitHub CLI to load the pull request, so has to be installed and logged in:

Then there are two ways to open a PR.

From the command line. Pass the PR URL to ttt. With the dot in front, you also get your local repo in the file explorer:

In herdr, split a pane with and run it there.

From inside ttt. If the editor is already open ( in our setup), press , run Git: Open PR Diff and paste the URL. The same entry is in the File menu as “Open PR Diff”.

Either way, the changed files of the PR show up in the changes panel (). Select a file and you get its diff with syntax highlighting, in the same diff view ttt uses for your local changes. Because the local file tree is right there, you can jump from a changed line to the rest of the codebase to check how it is used. When you are done, Git: Close PR removes the PR from the panel again.

In ttt 1.9.0 this is a reading view. You see the files and the diffs, but
commenting and approving still happen on GitHub or with .

This also works well for the pull requests your own agents open: the agent pushes its branch and gives you the PR link, and you read the whole change in the pane next to it.

What Changed for Me

Before, my agents lived in separate terminal tabs and I reviewed their work in a separate editor window. Now each project is a herdr workspace, the sidebar tells me which agent needs me, and the code review happens one keystroke away from the agent that wrote it.

That sounds small, but it removes the step where I lose the most time: switching windows, finding the right project again and remembering what the agent was doing. Everything for one project stays in one place, and when I close the window, it is all still there the next time I run .

FAQ about herdr and ttt

What is herdr?

herdr is a terminal workspace manager for AI coding agents. Like tmux, it keeps your terminals running in a background server, but it also recognizes agents such as Claude Code or Codex in its panes and marks each one as working, blocked or idle. It is one Rust binary, open source under Apache 2.0.

What is ttt?

ttt (Terminal Text Tool) is an IDE-style text editor that runs in the terminal, written in Go by Eugene Yakhnenko and released under the MIT license. It has menus, mouse support, a file explorer, LSP, Git and ripgrep search, and uses VS Code-style keybindings instead of modes.

How do I open ttt inside herdr?

Install the plugin with: herdr plugin install eugenioenko/ttt/herdr-plugin. Then bind the command herdr plugin pane open --plugin ttt.editor --entrypoint editor to a key in ~/.config/herdr/config.toml. With the key prefix+e, pressing Ctrl+B and then E opens ttt in the current workspace.

How do I open a GitHub pull request in ttt?

Pass the PR URL on the command line: ttt . https://github.com/owner/repo/pull/123 opens the pull request with your local repo tree next to it. If ttt is already open, press Ctrl+P, run Git: Open PR Diff and paste the URL. ttt uses the GitHub CLI for this, so gh must be installed and logged in.

What is the herdr agent skill?

It is a Markdown instruction file that teaches a coding agent to control herdr through the herdr CLI: split panes, run commands without stealing focus, read pane output, wait for a server or another agent, and start helper agents in sibling panes. Install it with: npx skills add herdrdev/herdr --skill herdr -g. It only works when the agent runs inside a herdr pane, where HERDR_ENV=1 is set.

Is herdr a replacement for tmux?

For agent work, mostly yes: it has the same persistent sessions, prefix keys and splits, plus agent states, notifications and mouse support. herdr is still before version 1.0, so expect changes between releases.

References

herdr on GitHub and the herdr docs

herdr agent guide: concepts, default keys and config location

herdr agent skill: what the skill does and how to install it

ttt on GitHub and the ttt herdr plugin

ttt Git guide: staging, diffs and pull request review

Eugene Yakhnenko, I built a terminal IDE that feels like VS Code. Here’s why, DEV Community

Better Stack, Herdr: terminal multiplexer with built-in AI agent state awareness
