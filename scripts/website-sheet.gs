/**
 * Lives in the main GPU spreadsheet (Extensions > Apps Script), not on the website.
 * Every 15 minutes it copies the public columns of the cards to show into a second
 * spreadsheet, and makes a photo folder for each of them. Prices are never copied.
 * Setup steps: docs/gpu-sync.md
 */

// Paste the service account's email address here, then run setUpWebsite() once.
const WEBSITE_ACCOUNT = '';

const SHEET_NAME = 'Website GPUs (automatic, do not edit)';
const FOLDER_NAME = 'Website GPU photos';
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
  // Found by name first, so running this again never makes a second copy.
  const sheetId =
    findId(DriveApp.getFilesByName(SHEET_NAME)) || SpreadsheetApp.create(SHEET_NAME).getId();
  const folderId =
    findId(DriveApp.getFoldersByName(FOLDER_NAME)) || DriveApp.createFolder(FOLDER_NAME).getId();
  DriveApp.getFileById(sheetId).addViewer(WEBSITE_ACCOUNT);
  DriveApp.getFolderById(folderId).addViewer(WEBSITE_ACCOUNT);
  PropertiesService.getScriptProperties().setProperties({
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
function findId(items) {
  while (items.hasNext()) {
    const item = items.next();
    if (!item.isTrashed()) return item.getId();
  }
  return null;
}

/** Runs on the timer. Run it by hand to copy a change straight away. */
function updateWebsiteSheet() {
  const properties = PropertiesService.getScriptProperties();
  const cards = readCards();
  writeCards(SpreadsheetApp.openById(properties.getProperty(SHEET_SETTING)).getSheets()[0], cards);
  makePhotoFolders(DriveApp.getFolderById(properties.getProperty(FOLDER_SETTING)), cards);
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

/** Folders are only ever added. Removing a card from the website keeps its photos. */
function makePhotoFolders(parent, cards) {
  const existing = new Set();
  const folders = parent.getFolders();
  while (folders.hasNext()) {
    const folder = folders.next();
    if (!folder.isTrashed()) existing.add(folder.getName().trim().toLowerCase());
  }
  cards
    .map((card) => card[0])
    .filter((id) => !existing.has(id.toLowerCase()))
    .forEach((id) => parent.createFolder(id));
}
