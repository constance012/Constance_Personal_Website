# How the GPU collection stays up to date

1. In the main spreadsheet, a card with `Photo?` ticked and `LISTED?` not ticked belongs on the website.
2. Every 15 minutes, a script in that spreadsheet copies the public columns of those cards to a second spreadsheet, and keeps a photo folder for each card. Prices are never copied.
3. Every hour, GitHub reads the second spreadsheet and the photo folders. If something changed, it publishes the site again. If anything cannot be read, the live site stays as it is.

## Everyday use

The photo folders are in Google Drive, under **My Drive > Personal > Website Syncs**.

- **Add a card:** tick `Photo?`. Within 15 minutes a folder named after its Card ID appears in **Live GPU Photos**. Put the photos in it. The card appears once it has at least one photo.
- **Choose the cover:** name that photo `cover`, such as `cover.jpg`. Without one, the first photo by name is used. It appears at the top of the card's page and is not repeated below.
- **Photo shape:** square photos fit best. The photos after the cover sit in one row that scrolls sideways.
- **Hide a serial number:** ask Claude Code to check the photos. It follows the `photo-serial-blur` skill and adds a copy such as `photo-2-blurred.jpeg` next to `photo-2.jpeg`. The website then uses only the copy.
- **Remove a card:** tick `LISTED?`. Within 15 minutes its photo folder moves into **Removed Cards**. Nothing is deleted. If the card returns, so does its folder. Any other folder made in **Live GPU Photos** is moved there too.
- **Move or rename the photo folders:** change `HOME_PATH`, `FOLDER_NAME` or `REMOVED_NAME` at the top of the script in Apps Script. The next run moves **Live GPU Photos**, and puts it back if it was moved by hand. Move **Removed Cards** yourself.
- **Photo formats:** JPG, PNG or WebP. Other formats, such as an iPhone's HEIC, are skipped.
- **Update at once:** run `updateWebsiteSheet` in Apps Script, then on GitHub open **Actions > Build and publish > Run workflow**.
- **Do not change a Card ID** that is on the website. It names the photo folder, the text file and the page address.
- **Card texts** are in `src/content/gpus/`. A card without one shows its details only. To add one, ask Claude Code to write the text for that card. It follows the `gpu-card-text` skill in this project.

## Setup, once

### 1. Make a reader account for the website

1. Open [Google Cloud Console](https://console.cloud.google.com/) and create a project, for example `personal-website`.
2. Under **APIs & Services > Library**, enable **Google Sheets API** and **Google Drive API**.
3. Under **IAM & Admin > Service Accounts**, create a service account, for example `website-reader`. It needs no roles.
4. Copy its email address, which ends in `.iam.gserviceaccount.com`.
5. Open the account, then **Keys > Add key > Create new key > JSON**. A file downloads. Treat it like a password: never put it in the project or send it to anyone.

### 2. Add the script to the main spreadsheet

1. Open the main spreadsheet, then **Extensions > Apps Script**.
2. Add a new script file and paste in all of [`scripts/website-sheet.gs`](../scripts/website-sheet.gs).
3. Paste the email address between the quotes of `WEBSITE_ACCOUNT`, and save.
4. Choose `setUpWebsite` in the toolbar and press **Run**. Google asks for your permission the first time.
5. The log shows two IDs. Keep it open for the next step.

### 3. Give GitHub the key

In the repository, open **Settings > Secrets and variables > Actions** and add three repository secrets:

| Name | Value |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_KEY` | Everything inside the downloaded JSON file |
| `GPU_SHEET_ID` | The ID from the log |
| `GPU_PHOTOS_FOLDER_ID` | The ID from the log |

Then delete the downloaded file. A new key can always be made.

### 4. Add photos and publish

Put the photos in the folders, then run the workflow as described under **Update at once**.

## If updates stop

- GitHub turns off hourly runs after 60 days without activity in the repository. Turn them on again under **Actions > Build and publish**.
- If a column was renamed, the script in the spreadsheet stops with a message that names it. Change the name back.
