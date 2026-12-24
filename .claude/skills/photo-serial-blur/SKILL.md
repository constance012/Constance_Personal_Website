---
name: photo-serial-blur
description: Check graphics card photos for serial numbers and barcodes, make blurred copies, and add them to the card's Google Drive folder. Use when the user uploads new card photos, asks to check photos for serial numbers, or asks to blur something in a card photo.
---

# Hide serial numbers in card photos

The hourly sync publishes every photo in a card's folder without a review. A serial number can be misused, for example
for a false warranty claim, so it must be blurred. When a folder has both `photo-2.jpeg` and `photo-2-blurred.jpeg`,
the website uses only the blurred copy.

## 1. Get the photos

- **From Google Drive:** find the folder named after the Card ID in `Website GPU photos` with the Google Drive
  connector, list its images, and download each one. Skip an original that already has a `-blurred` copy, but check
  the copy.
- **From this computer:** this is the safest way, because nothing can be published before the check. Offer it if the
  user has not uploaded the photos yet.

If the card is already on the website and a photo shows a serial number, tell the user at once. They can untick
`Photo?` until the copy is in place.

## 2. Look for numbers

Look at every photo, not only the back. Enlarge each sticker:

    node .claude/skills/photo-serial-blur/blur.mjs look <photo> <x> <y> <width> <height> <result.jpg>

All positions are pixels of the full-size, upright photo. A viewer may show the photo smaller, so scale what you read.

| Blur | Leave |
|------|-------|
| Serial numbers, also the maker's internal ones | Model name and part number |
| Every barcode and square code, because they often hold the serial number | Version numbers of the board or its software |
| Stickers with an owner's name, a shop's order number, or an address | Safety marks and logos |
| Names, faces, or documents in the background | Anything the user said to leave |

If a number could be a serial number, blur it. Ask only when hiding it would spoil the photo.

## 3. Make the copies

Write a `jobs.json` in the scratch folder:

```json
[
  {
    "input": "C:/path/photo-2.jpeg",
    "output": "drafts/blurred-photos/photo-2-blurred.jpeg",
    "strength": 40,
    "areas": [[[720, 1536], [778, 1530], [830, 1872], [768, 1888]]]
  }
]
```

- `output`: the original's name with `-blurred` before the extension, always as `.jpeg`. `cover.jpeg` becomes
  `cover-blurred.jpeg` and stays the cover. `drafts/` is ignored by git.
- `areas`: the corners of each area, in order around it. Follow the sticker's angle. Put a barcode and the number under
  it in one area, so no sliver stays readable between two.
- `strength`: 40 suits most stickers in a photo about 3000 pixels wide. Use more for large letters.

    node .claude/skills/photo-serial-blur/blur.mjs blur <jobs.json> <check.jpg>

Open the check image, which shows each area before and after. Look for leftover edges of letters and bars. Repeat until
nothing is readable. The script leaves the rest of the photo alone and drops hidden data such as the location.

## 4. Put the copies in Google Drive

1. Upload each copy into the card's folder with the connector's file upload, as `image/jpeg`, with conversion to a
   Google format turned off. Pass the file as a reference (its SHA-256 and path), so its content is not typed out.
2. List the folder again and compare names and sizes.
3. Keep the originals. The connector cannot delete files the user uploaded, and the website skips them.

If the upload is refused, link the copies and ask the user to upload them. The names must stay the same.

## 5. Report

- Say which photos were blurred and what was hidden, with links to the copies. Never repeat a serial number, not in the
  reply, a file name, or a commit.
- Say what was left readable and why, such as a part number.
- Never commit photos.
- To see the copies on the live site at once, run the update described in `docs/gpu-sync.md`.
