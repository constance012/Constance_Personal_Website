---
name: gpu-card-text
description: Write or update the text of a graphics card on this website - its history, collector appeal and rarity rating. Use when the user asks for the text, story, description, history or rarity of one or more cards, says new cards were added to the collection, asks which cards still lack a text, or reports that a card's condition or box changed.
---

# Text for a graphics card

The hourly sync brings a card's details and photos from Google. The text is written here, one file per card in
`src/content/gpus/`. Until it exists, the card's page says its story is still being written.

## 1. Find the cards

- Use the cards the user names. If they name none, compare the Card IDs in the website spreadsheet with the files in
  `src/content/gpus/` and list the cards without a text.
- The website spreadsheet is called `Website GPUs (automatic, do not edit)`. Read it with the Google Sheets connector;
  find it by name with the Google Drive connector. It holds everything needed. Leave the main spreadsheet alone,
  because it also holds prices.
- A card that is not there yet has `Photo?` unticked, `LISTED?` ticked, or was ticked less than 15 minutes ago. Tell
  the user. The text can still be written if they give the details.
- If the connectors are missing, ask the user for the card's row and photos.

## 2. Collect the facts

1. **The row:** model, variant, overall condition, cooler condition, ports condition and box condition.
2. **The photos:** the folder named after the Card ID in `Website GPU photos`. Look at the cooler (number of fans,
   size, colours, artwork), the board size, and what came with the card. If a serial number is readable, follow the
   `photo-serial-blur` skill before anything else, because photos go public without a review.
3. **Research:** launch date, launch price, chip generation, what was new about it, and how this version and its cooler
   differ from the usual ones. Prefer the maker's press release and reviews from the time. Confirm that a source
   describes this exact version, not another one with a similar name.
4. **The user's own story**, if they gave one, such as where they found it. Never invent one.

Leave out what no source confirms. Sales numbers are rarely public, so never state one without a source.

## 3. Write the file

The file name is the Card ID in lowercase, with every run of other signs turned into one hyphen:
`MSI-750Ti-LowProfile-2` becomes `msi-750ti-lowprofile-2.md`. A wrong name gives no error; the text just never shows.

```markdown
---
name: Radeon HD 5670
releaseYear: 2010
summary: The first DirectX 11 card for less than $100.
---

## History

## For collectors

## Rarity

**Rare.** ...
```

- `name`: the full product name without the brand, such as `GeForce GTX 750 Ti`.
- `releaseYear`: the year this model came out.
- `summary`: one short sentence with the most interesting thing about the card. It is also shown on the collection page.
- `variant`: optional, only when the spreadsheet's wording does not suit the website.
- Any other field stops the build.

**History** (2 to 4 sentences): when it launched, at what price, and what it changed or was known for.

**For collectors** (2 or 3 sentences): why someone would want it, such as its looks, its place in a generation, or an
unusual idea behind it. Looks and history matter more here than speed.

**Rarity** (3 to 5 sentences): starts with the rating in bold, then the reasons.

Style: plain, short sentences for readers who may not know graphics cards. Explain a technical term or leave it out. No
marketing words. Read two existing files first and match them, without reusing their sentences.

## 4. Rate the rarity

| Rating | Meaning |
|--------|---------|
| Common | Sold in large numbers and easy to find in this version |
| Uncommon | The model is easy to find, but this version or its cooler less so |
| Rare in this form | A common model in a version that is hard to find |
| Rare | Few were sold, or few are left in this state |
| Very rare | A small group of buyers, and something hardly any other card has |

Weigh all of these:

- **Version and cooler.** This matters most. A GT 430 is common, but a low-profile one with two fans is hard to find.
- **Number sold:** price, time on sale, and who bought it.
- **Overall condition.** It can only raise the rarity. `Fully Functional` counts in the card's favour, because an old
  card that still works is harder to find, above all if the model ran hot. With any other value, leave the condition out
  of the paragraph and rate the card as if it were not known. A fault never lowers the rating.
- **Box.** `Complete in box` raises the rarity, most of all for cheap cards, whose boxes were usually thrown away. It
  can be part of the rating: `Uncommon, and rare as a complete set.` Always mention the box, also when it is missing.

Keep it true:

- "Fully working" only when the overall condition is `Fully Functional` and the cooler and ports have no fault. If it is
  `Fully Functional` with a dead port or a stopped fan, write "still runs".
- If the overall condition is anything else, never suggest that the card works.
- The page does not show the overall, cooler or port condition, so do not list faults in the text either. Tell the user
  about them in your reply.
- Never mention what the user paid, or what the card is worth.

The rating is a judgement, so compare it with the cards already rated and keep the scale even.

## 5. Check and deliver

1. Check each file name against its Card ID, then run `npm run build`. It stops on a missing or misspelled field.
   Without the Google key, a new card has no page on this computer, so say that its page was not seen.
2. Follow the user's git skills: a branch from `develop`, a commit such as
   `feat(gpus): add the text for the MSI GTX 970`, and a pull request. Never commit photos or the service account's
   email address, which may be filled in locally in `scripts/website-sheet.gs`.
3. Reply with the full text of each card, the reason for its rating, links to the sources, and anything uncertain. Ask
   before merging, because merging publishes it.

## When a card changes

The page's details update by themselves, but the text does not. If the condition or box changed, update the Rarity
paragraph and look at the rating again. If a card left the website, keep its file, so the text is there if it returns.
