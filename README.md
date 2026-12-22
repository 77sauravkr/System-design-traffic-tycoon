<div align="center">

# 🚦 Traffic Tycoon

**Learn system design (HLD + LLD) by playing, not by memorising.**

[**▶ Play it live**](https://traffic-tycoon-omega.vercel.app)

![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Tests](https://img.shields.io/badge/tests-169%20passing-2cbb5d)
![PWA](https://img.shields.io/badge/PWA-works%20offline-ffa116)

<img src="docs/home.png" alt="Home screen with progress cards" width="820">

</div>

## ✨ Features

| | |
|---|---|
| 🗓️ **My plan** | Your own study plan by days or interview date: days off, sections, your own tasks, catch-up for missed days |
| 🔀 **Sequence** | Put the steps of 8 flows in order (seat booking, safe payment retry, saga…) |
| 💥 **Failure** | Something breaks: pick what would have saved the system |
| 🎮 **HLD game** | 16 levels: connect servers, caches and queues, run traffic, fix what breaks |
| 🧩 **LLD game** | "Change Request", 12 levels: wire classes, ship, then see if new requirements break your design |
| 📚 **Notes** | 198 topics with interview questions, including 26 HLD case studies ([syllabus](SYLLABUS.md)) |
| 🧪 **Code Lab** | 75 LLD problems in JavaScript with tests and solutions, run in a sandboxed worker |
| 🗺️ **Topic Quest** | Every note is a question: read the clue, name the concept, three lives per world |
| 🕵️ **Code Smells** | Read a snippet, name the broken principle, pattern or bug |
| 🧮 **Estimator** | Fresh back-of-the-envelope numbers every round |
| 🏗️ **LLD Studio** | Design any of the 45 interview problems yourself, get a review and a code skeleton |
| 📅 **Today's 10** | Daily set that brings back what you got wrong, with a streak |
| 📈 **Report & backup** | Weak topics to revise, and export/import of your progress |
| ❓ **Quizzes** | 40 multiple-choice questions across 8 topics, with explanations |
| ✏️ **Design board** | Draw your own architecture and see which parts you missed |
| ⏱ **Mock interview** | Random HLD (45 min) or LLD (90 min) round with a saved timer and, for HLD, a follow-up question round |
| 📱 **Installable** | Works on phone and desktop, offline after the first visit |

## 📸 Screenshots

| Game | Code Lab |
|---|---|
| ![Game level](docs/game.png) | ![Code Lab problem](docs/codelab.png) |

**LLD game: Change Request**

![LLD game](docs/lld-game.png)

**Design board**

![Design board](docs/board.png)

<p>
  <img src="docs/phone-home.png" alt="Home on a phone" width="240">
  <img src="docs/phone-board.png" alt="Design board on a phone" width="240">
  <img src="docs/phone-quiz.png" alt="Quiz on a phone" width="240">
</p>

## Android app

The same web app wrapped with [Capacitor](https://capacitorjs.com). Needs JDK 21 and the Android SDK (`ANDROID_HOME`).

```bash
npm run apk
```

The APK is `android/app/build/outputs/apk/debug/app-debug.apk`. It is a debug build for your own phone, not for the Play Store.

## Run it

```bash
npm ci
npm run dev
```

Tests: `npm test` · Build: `npm run build`

## Levels

| Level | Concept | Level | Concept |
|---|---|---|---|
| 1 | client–server, database | 9 | message queue |
| 2 | vertical scaling | 10 | rate limiting |
| 3 | load balancer, redundancy | 11 | circuit breaker |
| 4 | caching | 12 | load balancing algorithms |
| 5 | CDN, object storage | 13 | API gateway, microservices |
| 6 | read replicas | 14 | single point of failure |
| 7 | failover | 15 | auto scaling |
| 8 | sharding | 16 | boss: everything at once |

## Study order

1. Play a level, starting with a wrong design on purpose.
2. Read the notes through the 📖 button on the level.
3. For LLD, read the "LLD" sections in Notes, then use 🧪 Practice.
4. Take the quizzes, draw the case studies on the design board, then do mock interviews.

To choose "My code" in level 12, first pass the load balancer challenge in Code Lab.

## Where the code is

- `src/engine/` simulation (pure TypeScript) · `src/levels/` levels
- `src/lab/` challenges and sandbox · `src/practice/` quiz and design board data
- `content/` notes (plain Markdown, one `##` per topic)
- [PLAN.md](PLAN.md): the v1 design. The engine has moved past it: request kinds, topological order and a `route()` per part.

## Phone

The same app runs on phones: bottom tabs, a top-to-bottom game canvas, tap-to-wire,
and a symbol bar in Code Lab. It is also an installable web app (PWA) that works offline.

- Try it on the same Wi-Fi: `npm run build && npx vite preview --host`, then open the
  printed Network address on the phone.
- Install and offline use need HTTPS, so host the `dist/` folder first (Vercel, Netlify,
  GitHub Pages). Then: Android Chrome → menu → Install app; iPhone Safari → Share →
  Add to Home Screen.
- Progress is stored on each device and does not sync.

Icons come from `node scripts/make-icons.mjs`.
