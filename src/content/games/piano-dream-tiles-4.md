---
title: Piano Dream Tiles 4
summary: A mobile rhythm game where you tap, hold and slide tiles in time with the music.
year: 2025
engine: Unity
role: "Unity developer: new features, remote asset management, performance and app size"
teamSize: About 15
platforms: iOS, Android
madeFor: Uplive
section: Uplive
cover: ../../assets/games/piano-dream-tiles-4/cover.jpg
screenshots:
  - image: ../../assets/games/piano-dream-tiles-4/screenshot-1.jpg
    alt: Two hands holding a wide tile over a blue-haired character, with a perfect-hit counter above
  - image: ../../assets/games/piano-dream-tiles-4/screenshot-2.jpg
    alt: Curved pink slide tiles running down the screen over a yellow character
  - image: ../../assets/games/piano-dream-tiles-4/screenshot-3.jpg
    alt: The chapter menu with songs grouped into chapters
  - image: ../../assets/games/piano-dream-tiles-4/screenshot-4.jpg
    alt: Two hands opening a pack of collectible stickers
  - image: ../../assets/games/piano-dream-tiles-4/screenshot-5.jpg
    alt: Cover art of several songs, shown as records
trailer: https://apps.apple.com/us/app/piano-dream-tiles-4-magic-beat/id1508864310
playUrl:
  - https://apps.apple.com/us/app/piano-dream-tiles-4-magic-beat/id1508864310
  - https://play.google.com/store/apps/details?id=music.brainrot.relax.magic.beat.piano
featured: 1
---

Made at [Uplive](https://uplive.zone/company), published as Beatlive Limited. The game came out in 2020, and I have worked on it since 2025.

## The problem

A rhythm game has to stay smooth on every phone, and a small download matters to players. Large textures, complex shaders and the way assets are loaded all add to an app's size and memory use, which low-end phones feel first.

## How I solved it

- **A smaller app:** I compressed textures, reduced the size of the fonts, and moved assets to remote Addressables, so they no longer ship inside the app.
- **Better performance on low-end phones:** I cut down shader variants, reduced memory overhead, and restructured gameplay logic with dependency injection.
