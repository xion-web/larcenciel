# 🌿 라르크앙씨엘 예약 → 사장님 구글시트 연동 가이드 (초보자용 · 약 3분)

> **무엇을 하나요?**
> 외국인 예약 페이지(`/booking`)에서 고객이 예약 요청을 보내면 → **사장님 구글시트에 자동으로 한 줄씩 저장**되고 → **새 예약 알림 메일**이 옵니다.
> 고객은 `Check Booking`에서 예약번호+이메일로 본인 예약 상태를 확인하고, 사장님은 `Owner Desk`에서 상태를 `확정/완료/취소`로 바꿀 수 있습니다.
> **별도 서버·서버비 0원** — 구글 계정(무료) 안에서 모두 끝납니다.

이 폴더에는 파일이 2개 있습니다.

| 파일 | 역할 |
|---|---|
| `Code.gs` | 구글시트에 붙여 넣는 프로그램(Apps Script) 본체 |
| `SETUP_사장님용_구글시트연동.md` | 지금 보고 있는 이 설명서 |

---

## ✅ 준비물
- 사장님(또는 관리자) **구글 계정** 1개 (Gmail 주소 `dudtns0313@naver.com`도 구글 계정으로 로그인 가능)
- PC 크롬 브라우저 권장 (스마트폰에서도 가능하지만 PC가 편합니다)
- 약 3~5분

---

## 1단계 — 새 구글시트 만들기 (30초)

1. 크롬에서 [https://sheets.new](https://sheets.new) 를 엽니다. (또는 구글 드라이브 → **새로 만들기 → Google 스프레드시트**)
2. 왼쪽 위 파일 이름을 바꿉니다. 예: **`라르크앙씨엘 예약 장부`**
3. 시트(탭) 이름은 지금 그대로 두셔도 됩니다. (`시트1`) — 프로그램이 **`Bookings`** 라는 탭을 **자동으로 만들어** 줍니다.
   - 👉 헤더(첫 줄 제목)와 예쁜 서식(남색 머리글·고정 첫 줄·컬럼 너비)도 자동으로 생기니 손댈 필요 없습니다.

---

## 2단계 — Apps Script에 `Code.gs` 붙여넣기 (1분)

1. 시트 화면 위쪽 메뉴에서 **확장 프로그램** → **Apps Script** 를 클릭합니다.
2. 새 창이 열리면 왼쪽 `Code.gs` 파일에 기본으로 적힌 `function myFunction() { ... }` 내용을 **전부 지웁니다.** (Ctrl+A → Delete)
3. 이 폴더의 **`Code.gs` 파일 내용을 전부 복사(Ctrl+C) → 붙여넣기(Ctrl+V)** 합니다.
4. 맨 위 `CONFIG` 부분만 아래처럼 고칩니다. (나머지는 그대로 두세요!)

```js
const CONFIG = {
  SHEET_NAME: 'Bookings',                 // 그대로 두세요 (시트 탭 이름)
  ADMIN_PIN: '1234',                      // ⚠️ 반드시 다른 숫자(4~8자리)로 바꾸세요! 예: '8341'
  NOTIFY_EMAIL: 'dudtns0313@naver.com',   // 새 예약 알림 받을 이메일
  SEND_EMAIL_NOTIFICATION: true,          // 알림 메일 받기: true / 받지 않기: false
  TIMEZONE: 'Asia/Seoul'
};
```

5. 왼쪽 위 **💾 저장 아이콘**(또는 Ctrl+S)을 누릅니다. 파일 이름은 그대로 `Code.gs` 로 두세요.

> **꼭 지켜 주세요**
> - `ADMIN_PIN` 은 절대 `1234` 그대로 두지 마세요. 이 PIN은 `Owner Desk`(예약 관리 화면)에서 예약 목록을 보고 상태를 바꿀 때 사용합니다.
> - `NOTIFY_EMAIL`은 사장님이 평소 확인하시는 이메일로 바꿔도 됩니다.
> - 코드를 나중에 수정했다면 **3단계의 "새 배포"를 다시** 해야 반영됩니다. (아래 문제 해결 참고)

---

## 3단계 — 웹 앱으로 배포하고 주소(`/exec`) 복사하기 (1분)

1. Apps Script 화면 **오른쪽 위 파란 버튼 `배포`** → **새 배포** 를 클릭합니다.
2. 왼쪽의 **⚙️(톱니바퀴) 아이콘**을 눌러 **웹 앱** 을 선택합니다.
3. 아래처럼 입력합니다.

| 항목 | 선택/입력 |
|---|---|
| 설명 (선택) | `L'Arc-en-Ciel 예약 연동 v1` |
| 다음 사용자로 실행 | **나 (본인 구글 계정)** |
| 액세스 권한이 있는 사용자 | **모든 사용자 (Anyone)** ← ⚠️ 반드시 "모든 사용자"여야 고객 페이지에서 접속됩니다 |

4. **배포** 버튼 클릭 → **액세스 권한 승인** 창이 뜨면:
   - 본인 구글 계정 선택 → **고급(Advanced)** → 맨 아래 **"프로젝트(안전하지 않음)로 이동"** 클릭 → **허용** 클릭.
   - (처음 한 번만 나오는 구글의 정상 경고창입니다. 이 스크립트는 사장님 본인 시트와 메일만 사용합니다.)
5. 배포가 끝나면 **웹 앱 URL** 이 나옵니다. 아래처럼 생겼고 끝이 **`/exec`** 입니다. **복사(Ctrl+C)** 해 두세요.

```
https://script.google.com/macros/s/AKfycb...아무문자.../exec
```

6. 주소가 잘 되는지 브라우저 새 탭에 아래처럼 붙여서 확인합니다.

```
복사한주소?action=health
```

아래처럼 보이면 성공입니다 🎉

```json
{"ok":true,"service":"larcenciel-booking","time":"2026-12-30 11:30:00","sheet":"Bookings","notification":true}
```

---

## 4단계 — `booking.html`에 주소 한 줄 붙여넣기 → 배포 (1분)

1. GitHub에서 `xion-web/larcenciel` 저장소의 **`booking.html`** 을 엽니다(또는 납품받은 파일).
2. 파일 위쪽 스크립트에서 아래 한 줄을 찾습니다. (대략 1350번째 줄 근처, `/* ===== 🔗 Google Sheets 연동 설정 ===== */` 아래)

```js
const BOOKING_API_ENDPOINT = ''; // Google Apps Script 웹 앱 URL (/exec) 입력 시 실시간 구글시트 연동 활성화
```

3. 빈 따옴표 `''` 안에 3단계에서 복사한 주소를 넣습니다.

```js
const BOOKING_API_ENDPOINT = 'https://script.google.com/macros/s/AKfycb.../exec';
```

4. 저장하고 GitHub에 반영합니다. (웹 편집: **Commit changes** / 또는 아래 명령)

```bash
git add booking.html && git commit -m "chore: connect booking page to Google Sheets" && git push origin main
```

5. Vercel이 자동으로 다시 배포합니다(1~2분). 이 저장소의 `vercel.json`에는 이미
   `connect-src https://script.google.com https://script.googleusercontent.com` 가 허용되어 있어 별도 설정이 필요 없습니다.

> 🔁 **데모로 되돌리고 싶다면**: 따옴표 안을 다시 비우면(`''`) 즉시 `localStorage` 데모 모드로 돌아갑니다.

---

## 5단계 — 실제로 확인하기 (1분)

| # | 확인 내용 | 방법 |
|---|---|---|
| ① | 연결 확인 | 브라우저에 `복사한주소?action=health` → `"ok":true` |
| ② | 예약 저장 | `https://larcenciel-vercel.app/booking` 에서 클래스·날짜·시간·이름·이메일·연락처 입력 → **Send reservation request** → 확인증에 **"Saved to the atelier's Google Sheet"** 표시 |
| ③ | 시트 반영 | 사장님 구글시트 `Bookings` 탭에 새 줄이 생기고 상태가 `Pending` |
| ④ | 알림 메일 | `NOTIFY_EMAIL` 받은편지함에 `[라르크앙씨엘 새 예약] LEC-XXXXXX · ...` 메일 도착 (안 왔으면 스팸함도 확인) |
| ⑤ | 내 예약 조회 | 페이지 위 **Check Booking** 탭 → 예약번호 + 예약한 이메일 입력 → 상태 `요청 접수 · Pending` 표시 |
| ⑥ | 사장님 관리 | 페이지 맨 아래 **Owner Desk** 클릭 → **연결 배지 `Live · Google Sheets Connected`** 확인 → `ADMIN_PIN` 입력 → **시트 불러오기** → 목록 표시 |
| ⑦ | 상태 연동 | Owner Desk에서 상태를 **확정 Confirmed** 로 변경 → 시트 `status` 열이 `Confirmed` 로 바뀜 → 고객 화면 **Check Booking** 에서 다시 조회하면 **예약 확정 · Confirmed** 로 즉시 표시 |

> 💡 **Owner Desk 여는 방법**: 페이지 맨 아래 오른쪽 `OWNER DESK` 버튼, 또는 주소 끝에 `?admin=1` 을 붙여 접속.
> (`https://larcenciel-vercel.app/booking?admin=1`)

---

## 📋 저장되는 시트 컬럼 (17개 · 자동 생성)

| 컬럼 | 뜻 | 예시 |
|---|---|---|
| `booking_code` | 예약번호 | `LEC-482913` |
| `status` | 상태 | `Pending` / `Confirmed` / `Completed` / `Cancelled` / `Cancel Requested` |
| `created_at_kst` | 접수 시각(한국시간) | `2026-12-30 11:30:00` |
| `class_id` | 클래스 코드 | `terrarium` |
| `class_title` | 클래스 이름 | `Self Terrarium Candle` |
| `date` | 체험 날짜 | `2027-01-09` |
| `time_kst` | 시작 시간(한국시간) | `14:00` |
| `guests` | 인원 | `2` |
| `total_krw` | 예상 금액(원) | `39800` |
| `guest_name` | 예약자 이름 | `Emily Park` |
| `email` | 이메일 | `emily@example.com` |
| `contact_app` | 연락 방법 | `whatsapp` / `kakaotalk` / `line` / `wechat` / `phone` |
| `contact_value` | 연락처/ID | `+82 10-1234-5678` |
| `class_lang` | 희망 진행 언어 | `en` / `ja` / `zh` / `ko` |
| `group_type` | 동행 구성 | `solo` / `couple` / `family` / `friends` / `kids` / `pet` / `corporate` |
| `notes` | 요청 사항 (+ 보호자 동반·호텔/출장 문의, 취소 요청 메시지) | `Anniversary surprise — gift wrapping please.` |
| `updated_at_kst` | 마지막 수정 시각(한국시간) | `2026-12-30 11:41:00` |

> 1행의 헤더는 `booking_code (예약번호 Booking code)`처럼 영문 키 + 한글 설명이 함께 표시됩니다.英文 키는 절대 지우지 마세요(앞부분만 고치지 않으면 됩니다).

---

## 🔐 보안·개인정보 주의사항 (꼭 읽어 주세요)

1. **`ADMIN_PIN` 변경은 필수**입니다. `1234` 그대로 두면 누구나 Owner Desk에서 예약 목록을 볼 수 있습니다. (4~8자리 숫자 권장)
   - PIN은 `Code.gs`(구글 서버)에만 저장되고, 예약 페이지 소스에는 들어가지 않습니다.
2. **웹 앱 `/exec` 주소는 페이지 소스에 보입니다.** 즉 주소를 아는 사람은 누구나 "예약 생성" 요청을 보낼 수 있습니다(스팸 가능성). 소상공인 예약 규모에서는 충분하지만, 악용이 걱정되면 나중에 Google 로그인/Cloudflare Turnstile/Supabase 인증 등을 추가하세요.
3. **구글시트 공유 설정은 "비공개(초대된 사람만)"로 유지**하세요. "링크가 있는 모든 사용자"로 편집·보기를 열지 마세요. (예약자 이메일·연락처 같은 개인정보가 들어 있습니다.)
4. **개인정보 보존기간**: 예약 처리 목적으로만 수집한 이름·이메일·연락처입니다. 체험 종료 후 목적이 달성되면 **일정 기간(예: 6개월~1년) 뒤 삭제**하거나 보관용 시트로 옮겨 주세요. 개인정보처리방침에 수집 항목·보관기간·파기 방법을 적어 두시는 것이 안전합니다.
5. **조회 권한**: 고객 조회(`action=lookup`)는 **예약번호 + 이메일이 둘 다 일치**해야만 1건만 돌려줍니다. 전체 목록은 PIN을 아는 사장님만 볼 수 있습니다.
6. **알림 메일 발송 한도**: 무료 Gmail 기준 하루 약 100통. 이 규모에서는 충분하며, 메일 발송이 실패해도 예약 저장은 정상 처리됩니다.
7. **수식 주입 방지**: `+82...` 처럼 `+`로 시작하는 연락처나 `=`로 시작하는 메모는 자동으로 텍스트 처리됩니다.

---

## 🔧 문제 해결 (FAQ)

**Q. 예약 페이지에 `Demo mode · saved on this device` 라고 나와요.**
→ `booking.html`의 `BOOKING_API_ENDPOINT`에 주소를 넣지 않았거나, 저장 후 배포(Commit→Push)가 안 된 경우입니다. 4단계를 확인하세요.

**Q. 예약했는데 시트에 안 보여요.**
→ ① `health` 주소가 정상인지 확인 ② 3단계에서 액세스 권한을 **모든 사용자**로 했는지 확인 ③ Apps Script의 `CONFIG.SHEET_NAME`과 실제 탭 이름이 같은지(`Bookings`) 확인.

**Q. `Code.gs` 내용을 고쳤는데 반영이 안 돼요.**
→ Apps Script는 수정만으로는 반영되지 않습니다. **배포 → 배포 관리 → (연필 아이콘) 수정 → 버전: 새 버전 → 배포** 를 해야 합니다. (새 배포를 또 만들면 이전 주소가 그대로면 안 바뀔 수 있으니 "배포 관리 → 수정"을 권장)

**Q. Owner Desk에서 "PIN이 올바르지 않습니다"가 나와요.**
→ `Code.gs`의 `ADMIN_PIN` 값과 같은지 확인하세요. 코드를 바꿨다면 위처럼 **새 버전으로 재배포**해야 합니다.

**Q. 예약 확인증에 `Not delivered to the live sheet yet` 이 나와요.**
→ 구글시트에 연결하지 못한 상태입니다. 입력 내용은 기기에 저장되어 있으니 **Send by email** 버튼으로 그대로 보내시면 됩니다. 잠시 후 다시 시도해도 됩니다.

**Q. 알림 메일이 안 와요.**
→ 스팸함 확인, `CONFIG.NOTIFY_EMAIL` 철자 확인, `SEND_EMAIL_NOTIFICATION: true` 확인. 그래도 안 되면 시트에는 저장되고 있으니 Owner Desk를 확인하세요.

**Q. 시트 날짜가 `2027-01-09` 대신 다른 형식으로 보여요.**
→ `date` 열은 텍스트 서식으로 설정되어 있습니다. 셀 서식이 바뀌었어도 읽기에는 문제 없습니다. (프로그램이 표시값을 그대로 읽습니다)

**Q. 예약 페이지를 데모로 보여 주고 싶어요.**
→ `const BOOKING_API_ENDPOINT = '';` 로 비우고 배포하면 `Demo · Local Storage` 모드로 동작합니다. (샘플 예약 `LEC-202701` / `demo@example.com` 이 자동 준비됩니다)

---

## 📎 참고 — 액션별 요청/응답 규격 (개발자·추후 확장용)

| 액션 | 방식 | 요청 | 성공 응답 |
|---|---|---|---|
| `create` | POST | `{"action":"create","booking":{class_id, class_title, date, time_kst, guests, total_krw, guest_name, email, contact_app, contact_value, class_lang, group_type, notes}}` | `{"ok":true,"booking":{...17컬럼...}}` |
| `lookup` | GET | `?action=lookup&code=LEC-123456&email=you@example.com` | `{"ok":true,"booking":{...}}` |
| `list` | GET | `?action=list&pin=1234` | `{"ok":true,"bookings":[...]}` |
| `update_status` | POST | `{"action":"update_status","pin":"1234","booking_code":"LEC-123456","status":"Confirmed"}` | `{"ok":true,"booking":{...}}` |
| `cancel_request` | POST | `{"action":"cancel_request","booking_code":"LEC-123456","email":"you@example.com","message":"..."}` | `{"ok":true,"booking":{...}}` |
| `health` | GET | `?action=health` | `{"ok":true,"service":"larcenciel-booking",...}` |

- POST는 CORS 사전요청(preflight)을 피하기 위해 `Content-Type: text/plain;charset=utf-8` 로 JSON 문자열을 보냅니다.
- 상태값은 `Pending` · `Confirmed` · `Completed` · `Cancelled` · `Cancel Requested` 다섯 가지입니다.
- 동시 예약 시 번호 충돌·행 덮어쓰기는 `LockService` 로 방지합니다.

---

*문의: 라르크앙씨엘 — dudtns0313@naver.com · +82 507-1403-6042*
