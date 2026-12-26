---
title: Piano Magic Notes 7
summary: A colorful mobile rhythm game with trending songs and themes to collect.
year: 2026
engine: Unity
role: "Unity developer: new features, remote asset management, performance and app size"
teamSize: About 15
platforms: iOS, Android
madeFor: Uplive
section: Uplive
cover: ../../assets/games/piano-magic-notes-7/cover.jpg
screenshots:
  - image: ../../assets/games/piano-magic-notes-7/screenshot-1.jpg
    alt: Album covers of several songs, each with a play button
  - image: ../../assets/games/piano-magic-notes-7/screenshot-2.jpg
    alt: Black tiles falling over a red theme, with a perfect-hit counter above
  - image: ../../assets/games/piano-magic-notes-7/screenshot-3.jpg
    alt: Several visual themes and characters shown side by side
  - image: ../../assets/games/piano-magic-notes-7/screenshot-4.jpg
    alt: Two phones playing different songs, each with a perfect-hit counter
playUrl:
  - https://apps.apple.com/us/app/piano-magic-notes-7-music-game/id6761090714
  - https://play.google.com/store/apps/details?id=block.cat.surf.tiles.song
featured: 2
---

Made at [Uplive](https://uplive.zone/company), published as Easelive Limited.

## The problem

New songs and assets have to reach live players safely. The trickiest parts are memory and loading time: large assets directly affect a new player's first minutes, how well the game runs, and how often it stops responding.

## How I solved it

- **Safe delivery:** songs and assets reach players through remote Addressables instead of being built into the app. A versioning system protects every delivery and reduces human mistakes.
- **Less memory, smoother loading:** large assets and services are loaded only when needed and unloaded after use. For example, the gameplay manager and the cosmetic theme are fully disposed of and unloaded before the game moves to the next scene. This keeps memory use low and the transitions between scenes smooth.
