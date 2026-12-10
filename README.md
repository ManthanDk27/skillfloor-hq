<div align="center">

<img src="./brand/logo-full.png" alt="SkillFloor HQ logo: a pixel office desk above the name" width="360">

### Watch your AI team work, in a tiny pixel office.

<a href="https://github.com/ManthanDk27/skillfloor-hq/releases/latest"><img src="https://img.shields.io/badge/Download-Windows-5E8C6A?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows"></a>
<a href="https://github.com/ManthanDk27/skillfloor-hq/releases/latest"><img src="https://img.shields.io/badge/Download-Mac%20(beta)-8A8A8A?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Mac, beta"></a>

<img src="https://img.shields.io/badge/version-0.1.0-F1B53D?style=flat-square" alt="Version 0.1.0">
<img src="https://img.shields.io/badge/platform-Windows-5E8C6A?style=flat-square" alt="Platform: Windows">
<img src="https://img.shields.io/badge/license-MIT-1E2B24?style=flat-square" alt="License: MIT">

</div>

<img src="./docs/screenshots/office.png" alt="The SkillFloor HQ office: the Boss in his office, the Reviewer at her desk, Penny by the break room, and rows of desks for workers" width="100%">

## What it is

SkillFloor HQ is a desktop app that turns Claude Code into an office you can watch. You tell the
**Boss** what you want built. He hires a worker for each part of the job, named by its skill
(HTML, Python, React…). They sit at their desks and do the work, hand it to the **Reviewer** to
check, then head home.

- **Uses your own Claude plan.** Every worker is the real Claude Code, connected to your account.
  Nothing is resold.
- **Stays on your computer.** Workers, tasks and memory are plain files in a folder on your PC.
- **No data collected.** The app sends no usage data or analytics anywhere.

## Meet the staff

| Who | What they do |
|---|---|
| **Boss** | Takes your request, splits it into jobs and hires the workers. Asks you only when it matters. |
| **Reviewer** | Checks every finished job before it counts as done. |
| **Penny** | Watches your tokens and helps you spend fewer of them. |
| **Workers** | Hired for one job each and named by skill. When the job is done, they go home. |

## How to use it

1. **Install.** Download the setup file from [Releases](https://github.com/ManthanDk27/skillfloor-hq/releases/latest)
   and run it. Windows may show "Windows protected your PC": click **More info**, then **Run anyway**.
   The installer is not signed yet.

   **Mac (beta, not fully tested):** download the `.dmg` for your Mac (`arm64` for Apple Silicon,
   `x64` for Intel), open it and drag SkillFloor HQ to Applications. The first time, right-click
   the app and choose **Open**, then **Open** again, because it is not signed by Apple yet.
   If something breaks on a Mac, please open an issue.
2. **Connect to Claude.** The Boss asks you to connect once. Click **Connect to Claude** and finish
   in your browser.
3. **Give the Boss a job.** Type it in the **Queue** box, for example *"make a page that says hello"*,
   and press **send**. Then watch the floor.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) and a Claude plan. The app
helps you install Claude Code if it is missing.

## Build from source

You need Windows 10 or 11, **Node 22** and the C++ Build Tools (for `node-pty`).

```bash
git clone https://github.com/ManthanDk27/skillfloor-hq.git
cd skillfloor-hq
npm install
npm run dev        # run the app
npm run dist:win   # make the Windows installer in dist/
```

## Contributing

Ideas and bug reports are welcome in [Issues](https://github.com/ManthanDk27/skillfloor-hq/issues).
For code, start with [`CONTRIBUTING.md`](./CONTRIBUTING.md) and keep `npm run typecheck` passing.

## Credits

SkillFloor HQ is made by **Manthan Dakkhankar**. All of its pixel art (the office, the
characters, the logo and the icons), its design and its SkillFloor features are original to
this project. See [`LICENSE-ASSETS`](./LICENSE-ASSETS).

The source code is [MIT](./LICENSE).

SkillFloor HQ started from *Munder Difflin* by Chaitanya Giri (MIT). Parts of its engine for
running agents are still inside, and its copyright notice is kept in the licence. Thank you,
Chaitanya.

Built with [Electron](https://www.electronjs.org/), [Pixi.js](https://pixijs.com/),
[xterm.js](https://xtermjs.org/) and [node-pty](https://github.com/microsoft/node-pty).
