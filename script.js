// 日付操作用
let currentDate = new Date(); // カレンダー表示用の日付
let selectedDate = null;      // タップされた日付

// 集計期間用（初期値は今月1日〜末日）
let analysisStartDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let analysisEndDate = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59);

// DOM要素
const calendarEl = document.getElementById('calendar');
const currentMonthEl = document.getElementById('currentMonth');
const modalEl = document.getElementById('modal');

// スコア・演出用DOM
const scoreKeitoEl = document.getElementById('score-keito');
const scoreNikoEl = document.getElementById('score-niko');
const areaKeito = document.getElementById('area-keito');
const areaNiko = document.getElementById('area-niko');

// 期間設定用DOM
const periodModal = document.getElementById('period-modal');
const periodDisplay = document.getElementById('current-period-display');
const dateStartInput = document.getElementById('date-start');
const dateEndInput = document.getElementById('date-end');

// 初期実行
updatePeriodDisplay(); // 期間表示の更新
renderCalendar();      // カレンダー描画 & スコア計算

// --- イベントリスナー ---

// 前月・次月ボタン（カレンダーの表示だけ切り替える）
document.getElementById('prevMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() - 1);
    renderCalendar();
});
document.getElementById('nextMonth').addEventListener('click', () => {
    currentDate.setMonth(currentDate.getMonth() + 1);
    renderCalendar();
});

// 期間設定ボタン
document.getElementById('btn-open-period').addEventListener('click', () => {
    // 入力欄に現在の設定値を反映
    dateStartInput.value = formatDateForInput(analysisStartDate);
    dateEndInput.value = formatDateForInput(analysisEndDate);
    periodModal.classList.remove('hidden');
});

// --- カレンダー描画関数 ---
function renderCalendar() {
    calendarEl.innerHTML = '';
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    currentMonthEl.textContent = `${year}年 ${month + 1}月`;

    // 曜日ヘッダー
    const weekdays = ['日', '月', '火', '水', '木', '金', '土'];
    weekdays.forEach(day => {
        const el = document.createElement('div');
        el.className = 'weekday';
        el.textContent = day;
        calendarEl.appendChild(el);
    });

    // 空白セル
    const firstDay = new Date(year, month, 1).getDay();
    for (let i = 0; i < firstDay; i++) {
        calendarEl.appendChild(document.createElement('div'));
    }

    // 日付セル
    const lastDate = new Date(year, month + 1, 0).getDate();
    for (let d = 1; d <= lastDate; d++) {
        const el = document.createElement('div');
        el.className = 'day-cell';
        const dateKey = `${year}-${month + 1}-${d}`;
        
        // 今日の日付強調
        const today = new Date();
        if (year === today.getFullYear() && month === today.getMonth() && d === today.getDate()) {
            el.classList.add('today');
        }

        // 勝敗表示
        const savedWinner = localStorage.getItem(dateKey);
        if (savedWinner) {
            el.classList.add(`winner-${savedWinner}`);
            if (savedWinner === 'keito') el.textContent = 'けいと';
            if (savedWinner === 'niko') el.textContent = 'にこ';
            if (savedWinner === 'draw') el.textContent = '引分';
        } else {
            el.textContent = d;
        }

        el.addEventListener('click', () => openModal(dateKey));
        calendarEl.appendChild(el);
    }

    // スコアはカレンダーの月に関わらず、設定期間で計算
    updateScore(); 
}

// --- スコア計算 & 演出ロジック ---
function updateScore() {
    let kCount = 0;
    let nCount = 0;

    // localStorageを全走査
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        // "YYYY-M-D" 形式かチェック
        if (!key.match(/^\d{4}-\d{1,2}-\d{1,2}$/)) continue;

        const parts = key.split('-');
        // 比較用にDateオブジェクト化
        const recordDate = new Date(parts[0], parts[1] - 1, parts[2]);

        // 設定期間内かどうか判定
        if (recordDate >= analysisStartDate && recordDate <= analysisEndDate) {
            const val = localStorage.getItem(key);
            if (val === 'keito') kCount++;
            if (val === 'niko') nCount++;
        }
    }

    // 表示更新
    scoreKeitoEl.textContent = kCount;
    scoreNikoEl.textContent = nCount;

    // 演出（クラス付け替え）
    areaKeito.classList.remove('leading');
    areaNiko.classList.remove('leading');

    if (kCount > nCount) {
        areaKeito.classList.add('leading'); // けいとリード
    } else if (nCount > kCount) {
        areaNiko.classList.add('leading'); // にこリード
    }
    // 引き分け時はどちらもleadingなし
}

// --- 期間設定関連 ---

function applyPeriod() {
    const sVal = dateStartInput.value;
    const eVal = dateEndInput.value;

    if (!sVal || !eVal) {
        alert("日付を入力してください");
        return;
    }

    // 時間情報を補正して設定
    analysisStartDate = new Date(sVal);
    analysisStartDate.setHours(0,0,0,0);
    
    analysisEndDate = new Date(eVal);
    analysisEndDate.setHours(23,59,59,999);

    updatePeriodDisplay();
    updateScore(); // 集計し直し
    closePeriodModal();
}

function updatePeriodDisplay() {
    const sStr = `${analysisStartDate.getMonth()+1}/${analysisStartDate.getDate()}`;
    const eStr = `${analysisEndDate.getMonth()+1}/${analysisEndDate.getDate()}`;
    periodDisplay.textContent = `集計: ${sStr} ~ ${eStr}`;
}

function closePeriodModal() {
    periodModal.classList.add('hidden');
}

// 日付入力欄用のフォーマット変換 (YYYY-MM-DD)
function formatDateForInput(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// --- 勝敗入力モーダル関連 ---
function openModal(dateKey) {
    selectedDate = dateKey;
    modalEl.classList.remove('hidden');
}

function closeModal() {
    modalEl.classList.add('hidden');
    selectedDate = null;
}

function selectWinner(winner) {
    if (!selectedDate) return;
    if (winner) {
        localStorage.setItem(selectedDate, winner);
    } else {
        localStorage.removeItem(selectedDate);
    }
    closeModal();
    renderCalendar(); // ここでupdateScoreも呼ばれるので即反映される
}