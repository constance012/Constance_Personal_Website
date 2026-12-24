/**
 * Lives in the main GPU spreadsheet (Extensions > Apps Script), not on the website.
 * Every 15 minutes it copies the public columns of the cards to show into a second
 * spreadsheet, and keeps a photo folder for each of them. Prices are never copied.
 * Setup steps: docs/gpu-sync.md
 */

// Paste the service account's email address here, then run setUpWebsite() once.
const WEBSITE_ACCOUNT = '';

const SHEET_NAME = 'Website GPUs (automatic, do not edit)';
// Both photo folders are kept here, inside My Drive. To move or rename them, change these lines.
const HOME_PATH = ['Personal', 'Website Syncs'];
const FOLDER_NAME = 'Live GPU Photos';
const REMOVED_NAME = 'Removed Cards';
// Long names, so they never clash with the settings of another script in the same project.
const SHEET_SETTING = 'WEBSITE_GPU_SHEET_ID';
const FOLDER_SETTING = 'WEBSITE_GPU_PHOTOS_FOLDER_ID';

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

/** The folder that holds both photo folders. */
function openHome() {
  return HOME_PATH.reduce(openFolder, DriveApp.getRootFolder());
}

/** Runs on the timer. Run it by hand to copy a change straight away. */
function updateWebsiteSheet() {
  const properties = PropertiesService.getScriptProperties();
  const cards = readCards();
  writeCards(SpreadsheetApp.openById(properties.getProperty(SHEET_SETTING)).getSheets()[0], cards);
  const home = openHome();
  // Known by its ID, so the website still finds it after a move or a new name.
  const photos = DriveApp.getFolderById(properties.getProperty(FOLDER_SETTING));
  putFolder(photos, home, FOLDER_NAME);
  arrangePhotoFolders(photos, home, cards);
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
 * Gives every card a folder in "Live GPU Photos", and moves the folders of other cards into
 * "Removed Cards". Nothing is deleted. A card that comes back gets its old folder back, photos included.
 */
function arrangePhotoFolders(photos, home, cards) {
  // An empty list is more likely a mistake in the spreadsheet than an empty collection.
  if (cards.length === 0) return;
  const nameOf = (folder) => folder.getName().trim().toLowerCase();
  const wanted = new Set(cards.map((card) => card[0].toLowerCase()));

  const removed = openFolder(home, REMOVED_NAME);
  const current = listFolders(photos);
  const existing = new Set(current.map(nameOf));

  listFolders(removed)
    .filter((folder) => wanted.has(nameOf(folder)) && !existing.has(nameOf(folder)))
    .forEach((folder) => {
      folder.moveTo(photos);
      existing.add(nameOf(folder));
    });

  cards
    .map((card) => card[0])
    .filter((id) => !existing.has(id.toLowerCase()))
    .forEach((id) => photos.createFolder(id));

  current
    .filter((folder) => !wanted.has(nameOf(folder)))
    .forEach((folder) => folder.moveTo(removed));
}

/** The folders inside a folder, without the ones in the trash. */
function listFolders(parent) {
  const found = [];
  const folders = parent.getFolders();
  while (folders.hasNext()) {
    const folder = folders.next();
    if (!folder.isTrashed()) found.push(folder);
  }
  return found;
}
