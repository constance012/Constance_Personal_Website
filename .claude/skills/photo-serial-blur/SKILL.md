---
name: photo-serial-blur
description: Check new graphics card photos for serial numbers and barcodes, make blurred copies, and release the photos to the website. Use when the user uploaded or added card photos, asks to check or publish them, or asks to blur something in a card photo.
---

# Check card photos before they go live

New photos wait in `Photos to Check` in Google Drive, in one folder per Card ID. Nothing there is public. They go live
only when a file called `ready.txt` in that folder lists them. A script then moves them to `Live GPU Photos`, where
everything is public, and starts publishing. A serial number can be misused, for example for a false warranty claim, so
it must be blurred first.

## 1. Get the photos

- **From Google Drive:** find the folder named after the Card ID in `Photos to Check` with the Google Drive connector.
  List everything in it, with IDs, and download each image. If the user names no card, check every folder there.
- **From this computer:** also fine. Make the copies in step 3, then upload all photos to that folder, not only the
  blurred ones.
- **A photo that is already live** and shows a serial number: tell the user at once. Then make a folder with the Card ID
  in `Photos to Check` if there is none, and put the blurred copy there. It replaces the live one.

Other formats than JPG, PNG or WebP are skipped by the website. Tell the user, and convert them only if asked.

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

## 4. Release the photos

1. Upload each blurred copy into the card's folder in `Photos to Check` with the connector's file upload, as
   `image/jpeg`, with conversion to a Google format turned off. Pass the file as a reference (its SHA-256 and path), so
   its content is not typed out.
2. List the folder again. Compare the sizes of the copies. If a photo appeared or changed since the check, check it too.
3. Only if every photo was checked and nothing readable is left, upload `ready.txt` as `text/plain`, also without
   conversion. It has one line per file, with the IDs from the list:

       publish <ID of a photo that is fine, or of a blurred copy>
       delete <ID of the original of a blurred copy>

   Every photo needs a line. One without a line stays in the folder. The original of a blurred photo must never be
   listed as `publish`. Upload `ready.txt` last: photos that changed after it are held back.
4. Tell the user which live photos would be replaced. A photo replaces the live one with the same name, whatever its
   format, and with or without `-blurred`. If they did not ask for that, ask before uploading `ready.txt`.

The script runs every 15 minutes. It moves the photos, puts the deleted and replaced ones in the trash of Google Drive for
30 days, and removes the empty folder. The user can run `updateWebsiteSheet` in Apps Script to skip the wait. Publishing
takes about 3 minutes more. If the photos have not moved after 20 minutes, ask the user what **Executions** in Apps Script
says.

## 5. Report

- Say which photos were blurred and what was hidden, with links to the copies. Never repeat a serial number, not in the
  reply, a file name, or a commit.
- Say what was left readable and why, such as a part number.
- Say when the photos will be live. Check the card's page afterwards if the user is still there.
- If the card has no text yet, offer to write it with the `gpu-card-text` skill.
- Never commit photos.
