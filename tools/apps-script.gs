/**
 * Freako beta: receives story submissions from getfreako.com.
 * Bound to the "Freako beta submissions" Google Sheet.
 * Saves one row per submission and the photos to a Drive folder,
 * then emails the sheet owner.
 * Deploy: Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
 */
const SHEET_NAME = 'Submissions';
const FOLDER_NAME = 'Freako submissions (photos)';
const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const body = JSON.parse(e.postData.contents);
    if (body.website) return out({ ok: true }); // honeypot: bots fill hidden fields
    const p = body.payload || {};
    if (!p.contact || !p.name || !p.consent || !p.consent.over18 || !p.consent.photoPermission) {
      return out({ ok: false, error: 'missing fields' });
    }
    const id = Utilities.getUuid().slice(0, 8);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME);
    if (!sh) {
      sh = ss.insertSheet(SHEET_NAME);
      sh.appendRow(['Received', 'ID', 'For', 'Name', 'From', 'Contact', 'Freaks', 'Freak score', 'Persona', 'Message', 'Picture style', 'Photos', 'Photo folder', 'Status', 'Raw JSON']);
      sh.setFrozenRows(1);
    }
    let folderUrl = '';
    const photos = (body.photos || []).slice(0, MAX_PHOTOS);
    if (photos.length) {
      const root = getFolder_();
      const f = root.createFolder(id + ' · ' + String(p.name).slice(0, 40));
      photos.forEach((ph, i) => {
        const bytes = Utilities.base64Decode(String(ph.data || ''));
        if (!bytes.length || bytes.length > MAX_PHOTO_BYTES) return;
        f.createFile(Utilities.newBlob(bytes, 'image/jpeg', (i === p.coverIndex ? 'COVER-' : '') + (i + 1) + '.jpg'));
      });
      folderUrl = f.getUrl();
    }
    const q = p.quiz || {};
    sh.appendRow([
      new Date(), id, p.for, safe_(p.name), safe_(p.from || ''), safe_(p.contact),
      (p.worlds || []).map(w => w.freak).join(', '), q.freakScore == null ? '' : q.freakScore,
      q.level ? q.level + ' · ' + q.flavour : '', safe_(p.message || ''), p.pictureStyle || '',
      photos.length, folderUrl, 'New', JSON.stringify(p).slice(0, 45000)
    ]);
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New Freako story: ' + safe_(p.name) + ' (' + id + ')',
        'For: ' + p.for + '\nName: ' + p.name + '\nContact: ' + p.contact + '\nFreaks: ' + (p.worlds || []).map(w => w.freak).join(', ') +
        '\nPhotos: ' + folderUrl + '\nSheet: ' + ss.getUrl());
    } catch (err) {}
    return out({ ok: true, id: id });
  } catch (err) {
    return out({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function doGet() { return out({ ok: true, service: 'freako-submissions' }); }

function getFolder_() {
  const props = PropertiesService.getScriptProperties();
  const fid = props.getProperty('FOLDER_ID');
  if (fid) { try { return DriveApp.getFolderById(fid); } catch (e) {} }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('FOLDER_ID', f.getId());
  return f;
}
// Stops a submitted value from running as a formula in the sheet.
function safe_(v) { v = String(v == null ? '' : v); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
