// 1단계에서 배포한 Apps Script 웹 앱 URL을 입력하세요.
const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzffpX_aEcIeUM3_t-u2BdyubKZiNkOsYtfkSNySgr4LucMrJTT7_4l5QgZe4KB0yAUNg/exec';
const POLL_INTERVAL_MS = 5000; // 5초마다 자동 갱신

const formEl = document.getElementById('guestbook-form');
const nameInputEl = document.getElementById('name-input');
const messageInputEl = document.getElementById('message-input');
const submitBtnEl = document.getElementById('submit-btn');
const listEl = document.getElementById('guestbook-list');
const statusTextEl = document.getElementById('status-text');
const refreshBtnEl = document.getElementById('refresh-btn');

let isFetching = false;

// 방명록 데이터 가져오기 (GET)
async function fetchGuestbook() {
  if (isFetching) return;
  isFetching = true;

  try {
    const response = await fetch(SCRIPT_URL);
    if (!response.ok) throw new Error(`HTTP 오류: ${response.status}`);

    const result = await response.json();
    if (result.status !== 'success') {
      throw new Error(result.message || '데이터를 불러오지 못했습니다.');
    }

    renderGuestbook(result.data);
    const now = new Date().toLocaleTimeString('ko-KR');
    statusTextEl.textContent = `최근 갱신: ${now}`;
  } catch (error) {
    console.error(error);
    statusTextEl.textContent = '갱신 실패 (잠시 후 재시도)';
  } finally {
    isFetching = false;
  }
}

// 화면 렌더링 (XSS 방지를 위해 innerHTML 대신 textContent 사용)
function renderGuestbook(entries) {
  listEl.replaceChildren();

  if (!entries || entries.length === 0) {
    const emptyEl = document.createElement('p');
    emptyEl.className = 'empty-message';
    emptyEl.textContent = '아직 작성된 방명록이 없습니다. 첫 글을 남겨보세요!';
    listEl.appendChild(emptyEl);
    return;
  }

  const fragment = document.createDocumentFragment();

  entries.forEach((entry) => {
    const card = document.createElement('article');
    card.className = 'entry-card';

    const header = document.createElement('div');
    header.className = 'entry-header';

    const nameEl = document.createElement('span');
    nameEl.className = 'entry-name';
    nameEl.textContent = entry.name;

    const timeEl = document.createElement('span');
    timeEl.className = 'entry-time';
    timeEl.textContent = entry.timestamp;

    const messageEl = document.createElement('p');
    messageEl.className = 'entry-message';
    messageEl.textContent = entry.message;

    header.append(nameEl, timeEl);
    card.append(header, messageEl);
    fragment.appendChild(card);
  });

  listEl.appendChild(fragment);
}

// 방명록 등록하기 (POST)
async function handleSubmit(event) {
  event.preventDefault();

  const name = nameInputEl.value.trim();
  const message = messageInputEl.value.trim();
  if (!name || !message) return;

  submitBtnEl.disabled = true;
  submitBtnEl.textContent = '등록 중...';

  try {
    // Apps Script의 CORS Preflight(OPTIONS) 오류를 피하기 위해 text/plain 사용
    const response = await fetch(SCRIPT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({ name, message }),
    });

    const result = await response.json();
    if (result.status !== 'success') {
      throw new Error(result.message || '등록에 실패했습니다.');
    }

    nameInputEl.value = '';
    messageInputEl.value = '';
    await fetchGuestbook(); // 등록 즉시 목록 새로고침
  } catch (error) {
    console.error(error);
    alert('방명록 등록 중 오류가 발생했습니다.');
  } finally {
    submitBtnEl.disabled = false;
    submitBtnEl.textContent = '남기기';
  }
}

// 이벤트 연결
formEl.addEventListener('submit', handleSubmit);
refreshBtnEl.addEventListener('click', fetchGuestbook);

// 최초 실행 및 주기적 자동 갱신 (브라우저 탭이 활성화되어 있을 때만 호출)
fetchGuestbook();
setInterval(() => {
  if (!document.hidden) {
    fetchGuestbook();
  }
}, POLL_INTERVAL_MS);