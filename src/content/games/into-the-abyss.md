---
title: Into The Abyss
summary: A vertical platformer about digging, exploring, and repeating.
year: 2025
engine: Unity 6
role: "Main developer: core loop, gameplay and UI"
teamSize: 3
platforms: Web, Windows, macOS, Linux
madeFor: Ludum Dare 57
section: Personal
cover: ../../assets/games/into-the-abyss/cover.png
screenshots:
  - image: ../../assets/games/into-the-abyss/screenshot-1.png
    alt: The archaeologist at the edge of the hole, with a hint that explains how to dig
  - image: ../../assets/games/into-the-abyss/screenshot-2.png
    alt: Winding tunnels with plants and spikes, deep underground
  - image: ../../assets/games/into-the-abyss/screenshot-3.png
    alt: The archaeologist crossing a cave lined with spikes
  - image: ../../assets/games/into-the-abyss/screenshot-4.png
    alt: The archaeologist mid-jump above a cave floor with a treasure chest
  - image: ../../assets/games/into-the-abyss/screenshot-5.png
    alt: The archaeologist in a dug-out cave, 1427 feet down
  - image: ../../assets/games/into-the-abyss/screenshot-6.png
    alt: The archaeologist beside a treasure chest, above a wide cave with spikes
playUrl: https://constance012.itch.io/into-the-abyss
jamUrl: https://ldjam.com/events/ludum-dare/57/into-the-abyss-2
codeUrl: https://github.com/constance012/LD57_Into_The_Abyss
featured: 3
---

You are an archaeologist, alone at the edge of a giant hole in the middle of nowhere. Dig your own way down, find treasure, avoid the traps, and reach the bottom as fast as you can. We made it in 72 hours.

## How the digging works

The world is a tilemap. When the player digs, the game looks up the tile at that position. If it can be dug, the cell is cleared, along with any decoration that sits on top of it.

## The problem

The player felt too rigid. Movement relied on the physics engine's gravity, which did not give the control a platformer needs.

## How I solved it

I handled gravity directly in code instead. Then I added coyote time (a short moment where you can still jump after leaving a ledge), buffered jumps and frame velocity tracking, which made the controls responsive and fluid.
