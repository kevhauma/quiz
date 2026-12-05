# Product

## Platform

web

## Stack

Node 26 (runs TypeScript directly) + Express 5 + `ws` + better-sqlite3, React 19 + Vite + Tailwind. One process serves the API, the WebSocket and the built frontend. Same house stack as `collections`.

## Users

- **Quizmasters**: anyone on the internet who logs in with Discord. They build multiple-choice quizzes and host live games.
- **Players**: up to 16 people per game, on their phones. They join with a room code, a nickname and an avatar. No account.
- Typical setting: a group in one room, with a TV or PC screen showing the game and everyone answering on their phone. Also works when players only look at their phones.

## Product Purpose

A configurable live quiz. The quizmaster writes questions with 2–16 answer options and gives each option its own points (partial credit and penalties are allowed). They run the quiz in a room, revealing answers and an animated scoreboard after every question.

## Operating Context

- Self-hosted: a single instance, started with `npm start` on the owner's machine and reachable publicly through an HTTPS tunnel. An optional systemd unit is provided.
- Anyone can sign up on an instance, so the trust boundaries (auth, room codes, display link, input validation) are real.
- A server restart ends running games. Saved quizzes survive.

## Capabilities and Constraints

- See PLAN.md for flow, data model, screens and scope.
- Every question is multiple choice. Players pick exactly one option and can change their pick until the question closes.
- A question can have one picture (uploaded, or an http(s) link). Options are text only. The other images are the player avatars, which the owner draws.
- Interface in English.
- No analytics, no tracking. Only the session cookie, which is strictly necessary.

## Look and Feel

Broadway: a Saturday-night variety show on a velvet stage, with gold, chasing bulbs, and every answer its own lit sign. See DESIGN.md. Fixed: options are numbered 1–16 with 8 colours cycling (the number identifies the option), and the TV view must be readable from about 3m away.
