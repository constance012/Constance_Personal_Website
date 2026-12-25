/**
 * Lives in the main GPU spreadsheet (Extensions > Apps Script), not on the website.
 * Every 15 minutes it copies the public columns of the cards to show into a second
 * spreadsheet, moves checked photos into the live folder, and tells GitHub to publish
 * the website if something changed. Prices are never copied.
 * Setup steps: docs/gpu-sync.md
 */

// Paste the service account's email address here, then run setUpWebsite() once.
const WEBSITE_ACCOUNT = '';

const SHEET_NAME = 'Website GPUs (automatic, do not edit)';
// All photo folders are kept here, inside My Drive. To move or rename them, change these lines.
const HOME_PATH = ['Personal', 'Website Syncs'];
const INCOMING_NAME = 'Photos to Check';
const FOLDER_NAME = 'Live GPU Photos';
const REMOVED_NAME = 'Removed Cards';
// This file in a card's folder in "Photos to Check" lists the photos to publish or delete.
const READY_NAME = 'ready.txt';
// Long names, so they never clash with the settings of another script in the same project.
const SHEET_SETTING = 'WEBSITE_GPU_SHEET_ID';
const FOLDER_SETTING = 'WEBSITE_GPU_PHOTOS_FOLDER_ID';
const PUBLISHED_SETTING = 'WEBSITE_GPU_LAST_PUBLISHED';
// The token itself is only ever kept in Project Settings > Script Properties, never in this file.
const TOKEN_SETTING = 'WEBSITE_GITHUB_TOKEN';
const PUBLISH_URL =
  'https://api.github.com/repos/constance012/constance012.github.io/actions/workflows/deploy.yml/dispatches';

const SOURCE_TAB = 'MAIN LIST';
const HEADER_ROW = 2;
const PUBLIC_COLUMNS = [
  'Card ID', 'Manufacturer', 'Model', 'Variant', 'Overall Condition', 'VRAM Size (Gb)', 'VRAM Type',
  'Memory Bus', 'Brand', 'Cooler Condition', 'Box Condition', 'IO Port Types', 'IO Ports Condition',
];

/** Run once: makes the website spreadsheet and photo folder, shares them, and starts the timer. */
function setUpWebsite() {
  if (!WEBSITE_ACCOUNT) throw new Error('Fill in WEBSITE_ACCOUNT at the top first.');
  const properties = PropertiesService.getScriptProperties();
  // The existing ones are used first, so running this again never makes a second copy.
  const sheet = findItem(DriveApp.getFilesByName(SHEET_NAME));
  const sheetId = sheet ? sheet.getId() : SpreadsheetApp.create(SHEET_NAME).getId();
  const savedId = properties.getProperty(FOLDER_SETTING);
  const saved = savedId && DriveApp.getFolderById(savedId);
  const folderId = (saved && !saved.isTrashed() ? saved : openFolder(openHome(), FOLDER_NAME)).getId();
  DriveApp.getFileById(sheetId).addViewer(WEBSITE_ACCOUNT);
  DriveApp.getFolderById(folderId).addViewer(WEBSITE_ACCOUNT);
  properties.setProperties({
    [SHEET_SETTING]: sheetId,
    [FOLDER_SETTING]: folderId,
  });

  ScriptApp.getProjectTriggers()
    .filter((trigger) => trigger.getHandlerFunction() === 'updateWebsiteSheet')
    .forEach((trigger) => ScriptApp.deleteTrigger(trigger));
  ScriptApp.newTrigger('updateWebsiteSheet').timeBased().everyMinutes(15).create();

  updateWebsiteSheet();
  console.log('GPU_SHEET_ID: ' + sheetId);
  console.log('GPU_PHOTOS_FOLDER_ID: ' + folderId);
}

/** The first item that is not in the trash, if any. */
function findItem(items) {
  while (items.hasNext()) {
    const item = items.next();
    if (!item.isTrashed()) return item;
  }
  return null;
}

/** The folder with this name inside another one. It is made if it does not exist. */
function openFolder(parent, name) {
  return findItem(parent.getFoldersByName(name)) || parent.createFolder(name);
}

/** The folder that holds all photo folders. */
function openHome() {
  return HOME_PATH.reduce(openFolder, DriveApp.getRootFolder());
}

/** Runs on the timer. Run it by hand to update the website straight away. */
function updateWebsiteSheet() {
  // One run at a time, so two runs never move the same photos.
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return;
  try {
    const properties = PropertiesService.getScriptProperties();
    const cards = readCards();
    writeCards(SpreadsheetApp.openById(properties.getProperty(SHEET_SETTING)).getSheets()[0], cards);
    // An empty list is more likely a mistake in the spreadsheet than an empty collection.
    if (cards.length === 0) return;

    const home = openHome();
    // Known by its ID, so the website still finds it after a move or a new name.
    const live = DriveApp.getFolderById(properties.getProperty(FOLDER_SETTING));
    putFolder(live, home, FOLDER_NAME);
    const incoming = openFolder(home, INCOMING_NAME);
    arrangePhotoFolders(live, incoming, openFolder(home, REMOVED_NAME), cards);
    publishCheckedPhotos(live, incoming, cards);
    tellGitHub(properties, live, cards);
  } finally {
    lock.releaseLock();
  }
}

/** The cards with "Photo?" ticked and "LISTED?" not ticked, public columns only. */
function readCards() {
  const range = SpreadsheetApp.getActive().getSheetByName(SOURCE_TAB).getDataRange();
  const values = range.getValues();
  const texts = range.getDisplayValues();
  const headers = texts[HEADER_ROW - 1].map((header) => header.trim());
  const column = (name) => {
    const index = headers.indexOf(name);
    if (index < 0) throw new Error('Column "' + name + '" is missing. Was it renamed?');
    return index;
  };
  const photo = column('Photo?');
  const listed = column('LISTED?');
  const columns = PUBLIC_COLUMNS.map(column);
  return texts
    .filter((_, row) => row >= HEADER_ROW && values[row][photo] === true && values[row][listed] !== true)
    .map((row) => columns.map((index) => row[index].trim()))
    .filter((card) => card[0]);
}

/** Writes everything in one step, so the website never reads a half-written sheet. */
function writeCards(sheet, cards) {
  const width = PUBLIC_COLUMNS.length;
  const rows = [PUBLIC_COLUMNS].concat(cards);
  while (rows.length < sheet.getLastRow()) rows.push(new Array(width).fill(''));
  sheet.getRange(1, 1, rows.length, width).setNumberFormat('@').setValues(rows);
}

/** Moves and renames a folder, unless it already is where it belongs. */
function putFolder(folder, parent, name) {
  const parents = folder.getParents();
  if (!parents.hasNext() || parents.next().getId() !== parent.getId()) folder.moveTo(parent);
  if (folder.getName() !== name) folder.setName(name);
}

/**
 * Moves the folders of cards that left the website into "Removed Cards", and back if they return.
 * A new card gets a folder in "Photos to Check". Its live folder follows with its first checked photo.
 */
function arrangePhotoFolders(live, incoming, removed, cards) {
  const wanted = new Set(cards.map((card) => card[0].toLowerCase()));
  const current = listItems(live.getFolders());
  const existing = new Set(current.map(nameOf));

  listItems(removed.getFolders())
    .filter((folder) => wanted.has(nameOf(folder)) && !existing.has(nameOf(folder)))
    .forEach((folder) => {
      folder.moveTo(live);
      existing.add(nameOf(folder));
    });
  current.filter((folder) => !wanted.has(nameOf(folder))).forEach((folder) => folder.moveTo(removed));

  listItems(incoming.getFolders()).forEach((folder) => existing.add(nameOf(folder)));
  cards.forEach(([id]) => {
    if (existing.has(id.toLowerCase())) return;
    incoming.createFolder(id);
    existing.add(id.toLowerCase());
  });
}

/**
 * Publishes the photos that were checked, and clears them from "Photos to Check". Each line of
 * ready.txt is "publish <file ID>" or "delete <file ID>". A published photo replaces a live one with
 * the same name. Replaced and deleted photos stay in the trash of Google Drive for 30 days.
 */
function publishCheckedPhotos(live, incoming, cards) {
  listItems(incoming.getFolders()).forEach((folder) => {
    const card = cards.find((other) => other[0].toLowerCase() === nameOf(folder));
    const ready = findItem(folder.getFilesByName(READY_NAME));
    if (!card || !ready) return;

    const files = listItems(folder.getFiles());
    const lines = ready.getBlob().getDataAsString().split('\n').map((line) => line.trim().split(/\s+/));
    const marked = (action) =>
      files.filter((file) => lines.some(([first, id]) => first === action && id === file.getId()));
    const publish = marked('publish');
    const remove = marked('delete');
    const changed = publish.concat(remove).filter((file) => file.getLastUpdated() > ready.getDateCreated());
    if (changed.length > 0) {
      const names = changed.map((file) => file.getName()).join(', ');
      console.warn(card[0] + ': not published, because these photos changed after the check: ' + names);
      return;
    }

    if (publish.length > 0) {
      const target =
        listItems(live.getFolders()).find((other) => nameOf(other) === nameOf(folder)) || live.createFolder(card[0]);
      const names = new Set(publish.map(photoName));
      listItems(target.getFiles())
        .filter((file) => names.has(photoName(file)))
        .forEach((file) => file.setTrashed(true));
      publish.forEach((file) => file.moveTo(target));
    }
    // The list goes last, so a run that was cut short is finished by the next one.
    remove.concat(ready).forEach((file) => file.setTrashed(true));
    // Photos that were added after the check stay, and so does their folder.
    if (listItems(folder.getFiles()).length + listItems(folder.getFolders()).length === 0) folder.setTrashed(true);
  });
}

/** Starts publishing on GitHub if a shown card or photo changed since the last time. */
function tellGitHub(properties, live, cards) {
  const token = properties.getProperty(TOKEN_SETTING);
  if (!token) {
    console.log('No GitHub token, so changes wait for the hourly check on GitHub.');
    return;
  }
  const folders = listItems(live.getFolders());
  const shown = cards
    .map((card) => ({
      card,
      photos: folders
        .filter((folder) => nameOf(folder) === card[0].toLowerCase())
        .flatMap((folder) => listItems(folder.getFiles()))
        .map((file) => [file.getId(), file.getName(), file.getLastUpdated().getTime()].join(' '))
        .sort(),
    }))
    .filter(({ photos }) => photos.length > 0);
  // Only a short fingerprint is kept, because a setting has little room.
  const { DigestAlgorithm, Charset } = Utilities;
  const bytes = Utilities.computeDigest(DigestAlgorithm.SHA_256, JSON.stringify(shown), Charset.UTF_8);
  const fingerprint = Utilities.base64Encode(bytes);
  if (fingerprint === properties.getProperty(PUBLISHED_SETTING)) return;

  const response = UrlFetchApp.fetch(PUBLISH_URL, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'develop' }),
    muteHttpExceptions: true,
  });
  const status = response.getResponseCode();
  if (status >= 300) {
    throw new Error('GitHub answered ' + status + '. Has the token in ' + TOKEN_SETTING + ' expired?');
  }
  properties.setProperty(PUBLISHED_SETTING, fingerprint);
  console.log('Something changed, so GitHub is publishing the website.');
}

/** Folder names are compared without capitals and outer spaces. */
function nameOf(item) {
  return item.getName().trim().toLowerCase();
}

/** "Photo-2-blurred.jpeg" and "photo-2.png" are the same photo. */
function photoName(file) {
  return nameOf(file).replace(/\.\w+$/, '').replace(/-blurred$/, '');
}

/** All files or folders, without the ones in the trash. */
function listItems(items) {
  const found = [];
  while (items.hasNext()) {
    const item = items.next();
    if (!item.isTrashed()) found.push(item);
  }
  return found;
}
