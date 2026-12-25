---
title: Laboratory Of Doom
summary: A dark top-down action game set in an abandoned laboratory.
year: 2023
engine: Unity 2022.3
role: "Solo developer: code, art, audio and design"
teamSize: 1
platforms: Web, Windows, macOS, Linux
madeFor: Ludum Dare 54
section: Personal
cover: ../../assets/games/laboratory-of-doom/cover.png
screenshots:
  - image: ../../assets/games/laboratory-of-doom/screenshot-1.png
    alt: The open inventory, showing the details of the flashlight
  - image: ../../assets/games/laboratory-of-doom/screenshot-2.png
    alt: A locked door lit by the flashlight, with monsters nearby
  - image: ../../assets/games/laboratory-of-doom/screenshot-3.png
    alt: The flashlight beam catching monsters in a dark corridor
  - image: ../../assets/games/laboratory-of-doom/screenshot-4.png
    alt: The flashlight pointed at monsters in the next room
  - image: ../../assets/games/laboratory-of-doom/screenshot-5.png
    alt: The full inventory, with a keycard dropped on the floor to make room
  - image: ../../assets/games/laboratory-of-doom/screenshot-6.png
    alt: The open inventory, showing the details of the pistol
playUrl: https://constance012.itch.io/laboratory-of-doom
jamUrl: https://ldjam.com/events/ludum-dare/54/laboratory-of-doom
codeUrl: https://github.com/constance012/LD54_Laboratory_Of_Doom
featured: 5
---

You are a private detective searching an abandoned laboratory for the truth about its experiments on humans. You have a pistol, a flashlight, a knife and very few pockets. This was my first game jam, and the first time I made something playable from scratch in 72 hours.

## The problem

The inventory was the toughest part, because I was still new to Unity. Items had to be dragged, dropped and rearranged, and there was very little time.

## How I solved it

I built it with Unity's pointer events, which handle picking up, dragging and dropping items. It was a little buggy in the jam version, so I polished it in the post-jam version.

## Light and darkness

The darkness uses 2D lights in Unity's Universal Render Pipeline. The flashlight is a spot light the player switches on and off, with a battery that drains while it is on.

After the jam, I also added the A* pathfinding I had learned while making [Necrogirl](/games/necrogirl/).
