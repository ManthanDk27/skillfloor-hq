<div align="center">

<img src="./brand/logo-full.png" alt="SkillFloor HQ logo: a pixel office desk above the name" width="360">

## Your AI team, working in a tiny pixel office.

**Tell the Boss what to build. Watch the whole team get it done.**

<a href="https://github.com/ManthanDk27/skillfloor-hq/releases/latest"><img src="https://img.shields.io/badge/Download-Windows-5E8C6A?style=for-the-badge&logo=windows&logoColor=white" alt="Download for Windows"></a>
<a href="https://github.com/ManthanDk27/skillfloor-hq/releases/latest"><img src="https://img.shields.io/badge/Download-Mac%20(beta)-8A8A8A?style=for-the-badge&logo=apple&logoColor=white" alt="Download for Mac, beta"></a>
<a href="https://github.com/ManthanDk27/skillfloor-hq/releases/download/v0.2.0/SkillFloorHQ-launch.mp4"><img src="https://img.shields.io/badge/%E2%96%B6%20Watch-the%20launch%20video-7A5AF5?style=for-the-badge" alt="Watch the launch video"></a>

<img src="https://img.shields.io/badge/version-0.2.0-F1B53D?style=flat-square" alt="Version 0.2.0">
<img src="https://img.shields.io/badge/platform-Windows-5E8C6A?style=flat-square" alt="Platform: Windows">
<img src="https://img.shields.io/badge/runs%20on-Claude%20Code-D97757?style=flat-square" alt="Runs on Claude Code">
<img src="https://img.shields.io/badge/data%20collected-none-4F7DFF?style=flat-square" alt="No data collected">
<img src="https://img.shields.io/badge/license-MIT-1E2B24?style=flat-square" alt="License: MIT">

</div>

<img src="./docs/screenshots/office-dark.png" alt="The SkillFloor HQ office at night: the Boss in his office, the Manager at her desk, Penny counting tokens, and rows of desks waiting for workers" width="100%">

## Why you'll love it

- 🏢 **A real office, not a chat window.** The Boss plans, workers sit at their desks and type,
  the Reviewer checks the work, Penny counts every token. You *see* your project being built.
- 🤖 **Real Claude Code underneath.** Every worker is the real Claude Code on **your own Claude
  plan**. Nothing is resold, nothing is faked.
- 🎙️ **Talk instead of typing.** Press the mic key and speak. Speech to text runs **on your own
  computer**, so your voice never leaves it.
- 🧩 **Skills you control.** Turn each skill **ON** or **OFF** per project, add your own from a
  folder or a link, and see your plugin skills too. Fewer skills on means fewer tokens spent.
- 🪙 **Penny watches your limits.** Your 5-hour and weekly Claude limits are always on screen,
  and the office goes **red** if something needs you.
- 🧠 **A memory that stays.** The office remembers your project between sessions.
- 🌙 **Day and night.** A bright day office and a deep **Space station** night theme.
- 🔒 **Yours, on your PC.** Workers, tasks and memory are plain files in a folder.
  **No analytics, no tracking, no account with us.**

## Take a look

<table>
  <tr>
    <td width="50%"><img src="./docs/screenshots/office-light.png" alt="The office in the light theme"></td>
    <td width="50%"><img src="./docs/screenshots/skills.png" alt="The Skills tab: each skill has an ON or OFF key"></td>
  </tr>
  <tr>
    <td align="center"><b>The day office</b></td>
    <td align="center"><b>Skills: ON or OFF, per project</b></td>
  </tr>
  <tr>
    <td width="50%"><img src="./docs/screenshots/extras.png" alt="Extras: other AI engines and memory tools, each with a Run key"></td>
    <td width="50%"><img src="./docs/screenshots/office-dark.png" alt="The office in the Space station night theme"></td>
  </tr>
  <tr>
    <td align="center"><b>Extras: add more engines with one Run</b></td>
    <td align="center"><b>The Space station night</b></td>
  </tr>
</table>

## Meet the staff

| Who | What they do |
|---|---|
| 👔 **Boss** | Takes your request, splits it into jobs and hires the workers. Asks you only when it matters. |
| 🔍 **Reviewer** | Checks every finished job before it counts as done. |
| 🪙 **Penny** | Watches your tokens and your limits, and helps you spend fewer. |
| 💻 **Workers** | Hired for one job each and named by skill (HTML, Python, React…). Done? They go home. |

## Start in 3 steps

1. **Install.** Download the setup file from [Releases](https://github.com/ManthanDk27/skillfloor-hq/releases/latest)
   and run it. Windows may show "Windows protected your PC": click **More info**, then **Run anyway**.
   The installer is not signed yet.

   **Mac (beta, not fully tested):** download the `.dmg` for your Mac (`arm64` for Apple Silicon,
   `x64` for Intel), open it and drag SkillFloor HQ to Applications. The first time, right-click
   the app and choose **Open**, then **Open** again, because it is not signed by Apple yet.
   If something breaks on a Mac, please open an issue.
2. **Connect to Claude.** The Boss asks you to connect once. Click **Connect to Claude** and finish
   in your browser.
3. **Give the Boss a job.** Type it (or say it) in the **Queue** box, for example
   *"make a page that says hello"*, press **send**, and **watch the floor come alive**.

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) and a Claude plan. The app
helps you install Claude Code if it is missing.

> **Good to know:** each worker is a real Claude session, so it uses your Claude plan's limits
> while it works. The characters and the office cost nothing.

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

The source code is [MIT](./LICENSE). The mic key uses Transformers.js, ONNX Runtime and
OpenAI's Whisper model; their licences are in [`THIRD-PARTY-NOTICES.txt`](./THIRD-PARTY-NOTICES.txt).

SkillFloor HQ started from *Munder Difflin* by Chaitanya Giri (MIT). Parts of its engine for
running agents are still inside, and its copyright notice is kept in the licence. Thank you,
Chaitanya.

Built with [Electron](https://www.electronjs.org/), [Pixi.js](https://pixijs.com/),
[xterm.js](https://xtermjs.org/) and [node-pty](https://github.com/microsoft/node-pty).
