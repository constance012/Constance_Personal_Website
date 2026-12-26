---
title: Motion Paradox
summary: A steampunk top-down shooter where time only flows while you stand still.
year: 2024
engine: Unity 2022.3
role: "Solo developer: code, art, audio and design"
teamSize: 1
platforms: Web, Windows, macOS, Linux
madeFor: LOWREZJAM 2024
section: Personal
cover: ../../assets/games/motion-paradox/cover.png
screenshots:
  - image: ../../assets/games/motion-paradox/screenshot-1.png
    alt: Dr. Emit wondering where he is, in a dialogue box
  - image: ../../assets/games/motion-paradox/screenshot-2.png
    alt: Flying gears surrounding the player while a timer counts down
  - image: ../../assets/games/motion-paradox/screenshot-3.png
    alt: Burning gears racing toward the player
  - image: ../../assets/games/motion-paradox/screenshot-4.png
    alt: The player firing a spread of bullets at flying gears
  - image: ../../assets/games/motion-paradox/screenshot-5.png
    alt: Dr. Emit choosing which type of portal to construct
  - image: ../../assets/games/motion-paradox/screenshot-6.png
    alt: Burning gears closing in on the player from several sides
playUrl: https://constance012.itch.io/motion-paradox
jamUrl: https://itch.io/jam/lowrezjam-2024/rate/2898745
codeUrl: https://github.com/constance012/LOWREZJAM_2024_Motion_Paradox
featured: 4
---

Dr. Emit, an ambitious time traveler, falls into an unstable dimension where time only flows while he stands still. Fight off the flying gears and survive until the portal home opens. I made it in the last 72 hours of the jam.

## The problem

Everything except the player had to follow the paradox: bullets and enemies stop when you move, and move when you stop. A hard on-and-off switch would ignore how the player speeds up and slows down.

## How I solved it

I gave the world its own local time scale, which follows the player's speed, including acceleration and deceleration. Every bullet and enemy reads that value in its movement code, so they all slow down and speed up together.

## What I learned

I also built a segmented health bar, guns that reload, and different AI behavior for each enemy type.

The web version has distorted sound, a known issue with Unity's web builds. The downloadable version sounds right.
