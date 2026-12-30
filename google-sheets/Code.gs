/**
 * ============================================================
 *  L'Arc-en-Ciel (라르크앙씨엘) — 예약 접수 Google Sheets 백엔드
 *  Google Apps Script 웹 앱 (doGet / doPost)
 * ------------------------------------------------------------
 *  · 별도 서버비 0원 — 사장님 구글시트에 예약을 자동 저장·조회합니다.
 *  · booking.html 상단의 BOOKING_API_ENDPOINT 에 이 스크립트의
 *    웹 앱 URL(/exec)을 붙여넣으면 즉시 연동됩니다.
 *  · 설정 방법: 같은 폴더의 SETUP_사장님용_구글시트연동.md 참고
 *
 *  [지원 액션]
 *   POST { action:'create', booking:{...} }              → 새 예약 저장 + 알림 메일
 *   POST { action:'update_status', pin, booking_code, status } → 사장님 상태 변경
 *   POST { action:'cancel_request', booking_code, email, message? } → 고객 취소/변경 요청
 *   GET  ?action=lookup&code=LEC-...&email=...           → 고객 본인 예약 조회 (본인 검증)
 *   GET  ?action=list&pin=1234                           → 사장님 전체 목록 (PIN 검증)
 *   GET  ?action=health                                  → 연결 확인
 * ============================================================
 */

/* ===================== CONFIG — 여기만 수정하세요 ===================== */
const CONFIG = {
  SHEET_NAME: 'Bookings',                 // 예약이 저장될 시트(탭) 이름
  ADMIN_PIN: '1234',                      // ⚠️ 설치 후 반드시 다른 숫자로 변경하세요! (Owner Desk PIN)
  NOTIFY_EMAIL: 'dudtns0313@naver.com',   // 새 예약 알림을 받을 사장님 이메일
  SEND_EMAIL_NOTIFICATION: true,          // 새 예약 시 알림 메일 자동 발송 (true/false)
  TIMEZONE: 'Asia/Seoul'
};

/* ===================== 컬럼 정의 (순서 고정) ===================== */
const HEADERS = [
  'booking_code', 'status', 'created_at_kst', 'class_id', 'class_title', 'date', 'time_kst',
  'guests', 'total_krw', 'guest_name', 'email', 'contact_app', 'contact_value', 'class_lang',
  'group_type', 'notes', 'updated_at_kst'
];

/* 1행에 표시할 한글/영문 병기 헤더 라벨 */
const HEADER_LABELS = {
  booking_code: '예약번호 Booking code',
  status: '상태 Status',
  created_at_kst: '접수시각 Created (KST)',
  class_id: '클래스 ID Class ID',
  class_title: '클래스명 Class',
  date: '날짜 Date',
  time_kst: '시간 Time (KST)',
  guests: '인원 Guests',
  total_krw: '예상금액 Total (KRW)',
  guest_name: '예약자 Guest name',
  email: '이메일 Email',
  contact_app: '연락방법 Contact via',
  contact_value: '연락처 Contact',
  class_lang: '진행언어 Language',
  group_type: '동행구성 Group',
  notes: '요청사항 Notes',
  updated_at_kst: '수정시각 Updated (KST)'
};

const STATUS_MAP = {
  'pending': 'Pending',
  'confirmed': 'Confirmed',
  'completed': 'Completed',
  'cancelled': 'Cancelled',
  'canceled': 'Cancelled',
  'cancel requested': 'Cancel Requested',
  'cancel_requested': 'Cancel Requested'
};
const ALLOWED_STATUS = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Cancel Requested'];

/* ===================== HTTP 진입점 ===================== */
function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || 'health').toLowerCase();

    if (action === 'health') {
      return ok_({
        service: 'larcenciel-booking',
        time: nowKst_(),
        sheet: CONFIG.SHEET_NAME,
        notification: !!(CONFIG.SEND_EMAIL_NOTIFICATION && CONFIG.NOTIFY_EMAIL)
      });
    }

    if (action === 'lookup') {
      const code = normalizeCode_(p.code);
      const email = String(p.email || '').trim().toLowerCase();
      if (!code || !email) return err_('missing_params', 'booking code and email are required.');
      const found = findByCodeAndEmail_(code, email);
      if (!found) return err_('not_found', 'No booking matches that code and email.');
      return ok_({ booking: found });
    }

    if (action === 'list') {
      if (!checkPin_(p.pin)) return err_('unauthorized', 'Incorrect admin PIN.');
      return ok_({ bookings: listAll_() });
    }

    return err_('unknown_action', 'Unknown action: ' + action);
  } catch (error) {
    return err_('server_error', String((error && error.message) || error));
  }
}

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) || '{}';
    let body;
    try { body = JSON.parse(raw); } catch (parseErr) { return err_('invalid_json', 'Request body must be JSON.'); }
    const action = String(body.action || '').toLowerCase();

    if (action === 'create') return handleCreate_(body.booking || body);

    if (action === 'update_status') {
      if (!checkPin_(body.pin)) return err_('unauthorized', 'Incorrect admin PIN.');
      return handleUpdateStatus_(body);
    }

    if (action === 'cancel_request') return handleCancelRequest_(body);

    return err_('unknown_action', 'Unknown action: ' + action);
  } catch (error) {
    return err_('server_error', String((error && error.message) || error));
  }
}

/* ===================== Actions ===================== */
function handleCreate_(b) {
  const booking = {
    class_id: clean_(b.class_id, 80),
    class_title: clean_(b.class_title, 160),
    date: clean_(b.date, 10),
    time_kst: normalizeTime_(b.time_kst),
    guests: Math.max(1, Math.min(30, Number(b.guests) || 1)),
    total_krw: Math.max(0, Math.round(Number(b.total_krw) || 0)),
    guest_name: clean_(b.guest_name, 120),
    email: clean_(b.email, 200).toLowerCase(),
    contact_app: clean_(b.contact_app, 40),
    contact_value: clean_(b.contact_value, 160),
    class_lang: clean_(b.class_lang, 12),
    group_type: clean_(b.group_type, 40),
    notes: clean_(b.notes, 1200)
  };

  if (!booking.class_id || !booking.class_title) return err_('invalid_booking', 'class_id and class_title are required.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(booking.date)) return err_('invalid_booking', 'date must be YYYY-MM-DD.');
  if (!booking.time_kst) return err_('invalid_booking', 'time_kst must be HH:MM.');
  if (!booking.guest_name) return err_('invalid_booking', 'guest_name is required.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(booking.email)) return err_('invalid_booking', 'A valid email is required.');

  const lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (lockErr) { return err_('busy', 'The reservation sheet is busy. Please try again.'); }

  try {
    const sheet = getSheet_();
    const code = generateCode_(sheet);
    const stamp = nowKst_();

    const record = {
      booking_code: code,
      status: 'Pending',
      created_at_kst: stamp,
      class_id: booking.class_id,
      class_title: booking.class_title,
      date: booking.date,
      time_kst: booking.time_kst,
      guests: booking.guests,
      total_krw: booking.total_krw,
      guest_name: booking.guest_name,
      email: booking.email,
      contact_app: booking.contact_app,
      contact_value: booking.contact_value,
      class_lang: booking.class_lang,
      group_type: booking.group_type,
      notes: booking.notes,
      updated_at_kst: stamp
    };

    const row = HEADERS.map(function (h) {
      const v = record[h];
      return (typeof v === 'number') ? v : safeCell_(v);
    });
    sheet.appendRow(row);

    // 알림 메일 — 실패해도 예약 저장은 성공 처리
    if (CONFIG.SEND_EMAIL_NOTIFICATION && CONFIG.NOTIFY_EMAIL) {
      try { sendNotification_(record); } catch (mailErr) { /* ignore mail failure */ }
    }

    return ok_({ booking: record });
  } finally {
    try { lock.releaseLock(); } catch (releaseErr) {}
  }
}

function handleUpdateStatus_(body) {
  const code = normalizeCode_(body.booking_code || body.code);
  const status = STATUS_MAP[String(body.status || '').trim().toLowerCase()];
  if (!code || !status) return err_('invalid_params', 'booking_code and a valid status are required.');

  const lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (lockErr) { return err_('busy', 'The reservation sheet is busy. Please try again.'); }

  try {
    const sheet = getSheet_();
    const row = findRowIndexByCode_(sheet, code);
    if (row < 0) return err_('not_found', 'No booking with that code.');

    const stamp = nowKst_();
    sheet.getRange(row, 2).setNumberFormat('@').setValue(status);
    sheet.getRange(row, 17).setNumberFormat('@').setValue(stamp);

    const updated = rowToObj_(sheet.getRange(row, 1, 1, HEADERS.length).getDisplayValues()[0]);
    return ok_({ booking: updated });
  } finally {
    try { lock.releaseLock(); } catch (releaseErr) {}
  }
}

function handleCancelRequest_(body) {
  const code = normalizeCode_(body.booking_code || body.code);
  const email = String(body.email || '').trim().toLowerCase();
  const message = clean_(body.message, 500);
  if (!code || !email) return err_('missing_params', 'booking_code and email are required.');

  const lock = LockService.getScriptLock();
  try { lock.waitLock(15000); } catch (lockErr) { return err_('busy', 'The reservation sheet is busy. Please try again.'); }

  try {
    const sheet = getSheet_();
    const row = findRowIndexByCode_(sheet, code);
    if (row < 0) return err_('not_found', 'No booking with that code.');

    const obj = rowToObj_(sheet.getRange(row, 1, 1, HEADERS.length).getDisplayValues()[0]);
    if (String(obj.email || '').trim().toLowerCase() !== email) {
      return err_('not_found', 'The booking code and email do not match.');
    }

    const curStatus = String(obj.status || '').trim().toLowerCase();
    if (curStatus === 'cancelled') {
      return ok_({ booking: obj, already: true });
    }

    const stamp = nowKst_();
    sheet.getRange(row, 2).setNumberFormat('@').setValue('Cancel Requested');
    sheet.getRange(row, 17).setNumberFormat('@').setValue(stamp);
    if (message) {
      const newNotes = (obj.notes ? obj.notes + ' | ' : '') + '[취소/변경 요청] ' + message;
      sheet.getRange(row, 16).setNumberFormat('@').setValue(safeCell_(newNotes.slice(0, 1500)));
    }

    const updated = rowToObj_(sheet.getRange(row, 1, 1, HEADERS.length).getDisplayValues()[0]);
    return ok_({ booking: updated });
  } finally {
    try { lock.releaseLock(); } catch (releaseErr) {}
  }
}

/* ===================== Sheet helpers ===================== */
function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  ensureHeader_(sheet);
  return sheet;
}

function ensureHeader_(sheet) {
  const hasHeader = sheet.getLastRow() >= 1 && String(sheet.getRange(1, 1).getValue() || '').trim() !== '';
  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  if (!hasHeader) {
    const labels = HEADERS.map(function (h) { return h + ' (' + (HEADER_LABELS[h] || h) + ')'; });
    headerRange.setValues([labels]);
  }
  headerRange
    .setFontWeight('bold')
    .setFontColor('#FAF7F2')
    .setBackground('#241E1B')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle')
    .setWrap(true);
  sheet.setFrozenRows(1);
  sheet.setRowHeight(1, 40);

  // 컬럼 너비 (기본값 100px인 경우에만 세팅)
  const widths = [126, 140, 168, 104, 200, 104, 96, 70, 118, 126, 210, 108, 170, 96, 110, 300, 168];
  widths.forEach(function (w, i) {
    if (sheet.getColumnWidth(i + 1) === 100) sheet.setColumnWidth(i + 1, w);
  });

  // 날짜·시간·금액 서식
  try {
    sheet.getRange(2, 9, 800, 1).setNumberFormat('#,##0');   // total_krw
    [3, 6, 7, 17].forEach(function (col) {                    // created_at, date, time_kst, updated_at → 텍스트
      sheet.getRange(2, col, 800, 1).setNumberFormat('@');
    });
  } catch (fmtErr) { /* formatting is optional */ }
}

function generateCode_(sheet) {
  const existing = {};
  const lastRow = sheet.getLastRow();
  if (lastRow >= 2) {
    sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues().forEach(function (r) {
      existing[normalizeCode_(r[0])] = true;
    });
  }
  let code;
  let guard = 0;
  do {
    code = 'LEC-' + String(100000 + Math.floor(Math.random() * 900000));
    guard++;
  } while (existing[code] && guard < 50);
  return code;
}

function readAll_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];
  const values = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getDisplayValues();
  return values
    .filter(function (r) { return String(r[0] || '').trim() !== ''; })
    .map(rowToObj_);
}

function listAll_() {
  const sheet = getSheet_();
  return readAll_(sheet).sort(function (a, b) {
    return String(b.created_at_kst).localeCompare(String(a.created_at_kst));
  });
}

function findRowIndexByCode_(sheet, code) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return -1;
  const codes = sheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues();
  for (let i = 0; i < codes.length; i++) {
    if (normalizeCode_(codes[i][0]) === code) return i + 2;
  }
  return -1;
}

function findByCodeAndEmail_(code, email) {
  const sheet = getSheet_();
  const row = findRowIndexByCode_(sheet, normalizeCode_(code));
  if (row < 0) return null;
  const obj = rowToObj_(sheet.getRange(row, 1, 1, HEADERS.length).getDisplayValues()[0]);
  if (String(obj.email || '').trim().toLowerCase() !== String(email || '').trim().toLowerCase()) return null;
  return obj;
}

function rowToObj_(row) {
  const o = {};
  HEADERS.forEach(function (h, i) {
    let v = row[i] !== undefined && row[i] !== null ? String(row[i]) : '';
    v = v.replace(/^'/, ''); // safeCell_ 접두 apostrophe 제거
    o[h] = v;
  });
  o.guests = Math.max(1, Number(String(o.guests).replace(/[^0-9]/g, '')) || 1);
  o.total_krw = Math.round(Number(String(o.total_krw).replace(/[^0-9.-]/g, '')) || 0);
  return o;
}

/* ===================== Notification e-mail ===================== */
function sendNotification_(b) {
  const subject = '[라르크앙씨엘 새 예약] ' + b.booking_code + ' · ' + b.class_title + ' · ' + b.date + ' ' + b.time_kst + ' (' + b.guests + '명)';
  const lines = [
    '라르크앙씨엘 예약 페이지에서 새 예약 요청이 접수되었습니다.',
    '',
    '예약번호: ' + b.booking_code,
    '상태: ' + b.status + ' (확정하려면 Owner Desk에서 상태를 Confirmed로 변경하세요)',
    '접수시각(KST): ' + b.created_at_kst,
    '',
    '클래스: ' + b.class_title + ' [' + b.class_id + ']',
    '날짜/시간: ' + b.date + ' ' + b.time_kst + ' KST',
    '인원: ' + b.guests + '명',
    '예상 금액: ' + Number(b.total_krw).toLocaleString('ko-KR') + '원',
    '',
    '예약자: ' + b.guest_name,
    '이메일: ' + b.email,
    '연락처: ' + b.contact_app + ' · ' + b.contact_value,
    '진행 언어: ' + b.class_lang + ' / 동행 구성: ' + b.group_type,
    '',
    '요청 사항: ' + (b.notes || '(없음)'),
    '',
    '구글시트에서 보기: ' + SpreadsheetApp.getActiveSpreadsheet().getUrl()
  ];
  const options = { to: CONFIG.NOTIFY_EMAIL, subject: subject, body: lines.join('\n') };
  if (b.email) options.replyTo = b.email;
  MailApp.sendEmail(options);
}

/* ===================== Utilities ===================== */
function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function ok_(payload) { return jsonOut_(Object.assign({ ok: true }, payload || {})); }
function err_(code, message) { return jsonOut_({ ok: false, error: code || 'error', message: message || '' }); }
function checkPin_(pin) { return String(pin || '') === String(CONFIG.ADMIN_PIN); }
function normalizeCode_(c) { return String(c || '').trim().toUpperCase(); }
function nowKst_() { return Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss'); }
function clean_(v, max) { return String(v === undefined || v === null ? '' : v).trim().slice(0, max || 500); }
function normalizeTime_(t) {
  const s = String(t || '').trim();
  const m = s.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return '';
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
  return ('0' + hh).slice(-2) + ':' + ('0' + mm).slice(-2);
}
/** '+82...', '=...' 처럼 수식으로 해석될 수 있는 값은 앞에 apostrophe를 붙여 텍스트로 저장 */
function safeCell_(v) {
  let s = String(v === undefined || v === null ? '' : v);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
