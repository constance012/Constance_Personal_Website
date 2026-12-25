# How the GPU collection stays up to date

1. In the main spreadsheet, a card with `Photo?` ticked and `LISTED?` not ticked belongs on the website.
2. Every 15 minutes, a script in that spreadsheet copies the public columns of those cards to a second spreadsheet. Prices are never copied.
3. The same script moves checked photos from **Photos to Check** to **Live GPU Photos**.
4. If a card or photo on the website changed, the script tells GitHub, which reads the second spreadsheet and the live photos and publishes the site. This takes about 3 minutes.
5. GitHub also looks for changes by itself, as a backup. This is set to every hour, but GitHub often starts late or skips a turn.

If anything cannot be read, the live site stays as it is.

## The photo folders

They are in Google Drive, under **My Drive > Personal > Website Syncs**.

| Folder | Holds |
|---|---|
| **Photos to Check** | New photos, one folder per Card ID. The website never reads it, and its reader account cannot open it. |
| **Live GPU Photos** | The checked photos on the website. Everything here is public. |
| **Removed Cards** | The photos of cards that left the website. |

## Everyday use

- **Add a card:**
  1. Tick `Photo?`. Within 15 minutes a folder named after its Card ID appears in **Photos to Check**.
  2. Put the photos in it, and ask Claude Code to check them. It follows the `photo-serial-blur` skill: it blurs serial numbers and marks the photos as ready.
  3. Within 15 minutes the script moves them to **Live GPU Photos** and starts publishing. The original of a blurred photo goes to the trash of Google Drive, where it stays for 30 days.
- **Change the photos of a card:** make a folder with its Card ID in **Photos to Check**, and continue as above. A photo with the same name as a live one replaces it. To take a photo off the website, delete it from **Live GPU Photos**.
- **Skip the check:** if a photo has nothing to hide, move it to the card's folder in **Live GPU Photos** yourself. For a new card, move its whole folder.
- **Change the details of a card:** edit the main spreadsheet.
- **Remove a card:** tick `LISTED?`. Within 15 minutes its photo folder moves into **Removed Cards**. If the card returns, so does its folder. Any other folder made in **Live GPU Photos** is moved there too.
- **Choose the cover:** name that photo `cover`, such as `cover.jpg`. Without one, the first photo by name is used. It appears at the top of the card's page and is not repeated below.
- **Photo shape:** square photos fit best. The photos after the cover sit in one row that scrolls sideways.
- **Photo formats:** JPG, PNG or WebP. Other formats, such as an iPhone's HEIC, are skipped.
- **Do not wait 15 minutes:** run `updateWebsiteSheet` in Apps Script.
- **Publish by hand:** on GitHub, open **Actions > Build and publish > Run workflow**.
- **Do not change a Card ID** that is on the website. It names the photo folder, the text file and the page address.
- **Card texts** are in `src/content/gpus/`, not in Google. A card without one shows its details only. To add or change one, ask Claude Code. It follows the `gpu-card-text` skill in this project.
- **Move or rename the photo folders:** change the names at the top of the script in Apps Script. The next run moves **Live GPU Photos**, and puts it back if it was moved by hand. Move the other two yourself.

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

### 4. Let the script start publishing

1. On GitHub, open your own **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Give it a name, such as `Website GPU updates`, and choose when it expires.
3. Under **Repository access**, choose **Only select repositories** and pick only the website's repository.
4. Under **Permissions**, add the repository permission **Actions** with **Read and write**. Add nothing else.
5. Generate the token and copy it. GitHub shows it only once. Treat it like a password: never put it in the script, the project or a message.
6. In Apps Script, open **Project Settings > Script Properties** and add a property named `WEBSITE_GITHUB_TOKEN` with the token as its value.
7. Run `updateWebsiteSheet` once. Google asks for permission to connect to an external service. The log then says that GitHub is publishing.

Without a token everything still works, but changes wait for the hourly check.

## If updates stop

- Google sends an email when the script fails. If GitHub answered 401 or 403, the token has expired or lacks the permission: make a new one and replace the value of `WEBSITE_GITHUB_TOKEN`.
- If photos stay in **Photos to Check**, open **Executions** in Apps Script. A photo that changed after the check is not published until it is checked again.
- GitHub turns off hourly runs after 60 days without activity in the repository. Turn them on again under **Actions > Build and publish**.
- If a column was renamed, the script in the spreadsheet stops with a message that names it. Change the name back.
