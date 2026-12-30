(() => {
  'use strict';

  const STORAGE_KEY = 'cast_game_timetable_v1';
  const DAY_SEC = 86400;

  // -------- Utility Helpers --------
  const uid = () => 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  const pad2 = (n) => String(Math.floor(Math.max(0, n))).padStart(2, '0');
  const normSec = (sec) => ((Math.floor(sec) % DAY_SEC) + DAY_SEC) % DAY_SEC;

  function formatHMS(sec) {
    const s = normSec(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return `${pad2(h)}:${pad2(m)}:${pad2(ss)}`;
  }

  function hmsToSec(h, m, s) {
    if (h === '' && m === '' && s === '') return null;
    const hh = parseInt(h || '0', 10);
    const mm = parseInt(m || '0', 10);
    const ss = parseInt(s || '0', 10);
    if (Number.isNaN(hh) || Number.isNaN(mm) || Number.isNaN(ss)) return null;
    return normSec(hh * 3600 + mm * 60 + ss);
  }

  function parseTimeStr(str) {
    if (!str) return null;
    const cleaned = String(str).trim().replace(/[．.：]/g, ':');
    if (!cleaned) return null;
    const parts = cleaned.split(':').map((p) => p.trim());
    if (parts.length === 2) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      if (Number.isNaN(h) || Number.isNaN(m)) return null;
      return { h: ((h % 24) + 24) % 24, m: ((m % 60) + 60) % 60, s: 0, hasHour: true };
    }
    if (parts.length >= 3) {
      const h = parseInt(parts[0], 10);
      const m = parseInt(parts[1], 10);
      const s = parseInt(parts[2], 10);
      if (Number.isNaN(h) || Number.isNaN(m) || Number.isNaN(s)) return null;
      return { h: ((h % 24) + 24) % 24, m: ((m % 60) + 60) % 60, s: ((s % 60) + 60) % 60, hasHour: true };
    }
    // HHMMSS or HHMM
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length === 4) {
      return { h: +digits.slice(0, 2) % 24, m: +digits.slice(2, 4) % 60, s: 0, hasHour: true };
    }
    if (digits.length === 6) {
      return { h: +digits.slice(0, 2) % 24, m: +digits.slice(2, 4) % 60, s: +digits.slice(4, 6) % 60, hasHour: true };
    }
    return null;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // -------- Sample Duty matching uploaded CAST photo (B58 行路 678M) --------
  function createSampleDuty() {
    return {
      id: uid(),
      game: '乗務員シミュレーター',
      line: '奥羽本線',
      title: 'B58 行路',
      badge: '規',
      badgeColor: '#008fd5',
      trainNo: '678M',
      cars: '3 両',
      maxSpeed: '95',
      speedType: '停電Ａ１',
      traction1: '701系',
      traction2: '1M2T',
      subNote1: '(667Mから)',
      subNote2: '(折返し乗継)',
      caution: '・始発 青森駅 出発時 制限35km/h\n・滝内信号場（滝内１）通過時 制限50km/h\n・新青森〜浪岡間 各駅停車・停止位置目標に注意',
      memo: '【サンプル行路：B58 行路 678M】\n・ゲーム開始時に「時刻合わせ」を押すと青森発車時刻（18:23:00）にセットされます。\n・ズレが出た場合は補正ボタン（-1分〜+1分）で微調整してください。\n・行タップで着／発時刻へのジャンプや編集ができます。',
      images: [],
      stations: [
        {
          id: uid(), name: '青森', isPass: false,
          arr: 18 * 3600 + 0 * 60, arrShowHour: true, arrParen: true,
          dep: 18 * 3600 + 23 * 60, depShowHour: true,
          runMin: 2, runSec: 15,
          arrTrack: '', depTrack: '',
          spdTop: '', spdBot: '35',
          note: '', marker: false
        },
        {
          id: uid(), name: '滝内１', isPass: true,
          arr: null, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 25 * 60 + 15, depShowHour: false,
          runMin: 2, runSec: 45,
          arrTrack: '', depTrack: '',
          spdTop: '50', spdBot: '',
          note: '', marker: false
        },
        {
          id: uid(), name: '新青森', isPass: false,
          arr: 18 * 3600 + 28 * 60, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 31 * 60, depShowHour: false,
          runMin: 2, runSec: 30,
          arrTrack: '', depTrack: '',
          spdTop: '60', spdBot: '60',
          note: '', marker: true
        },
        {
          id: uid(), name: '津軽新城', isPass: false,
          arr: 18 * 3600 + 33 * 60 + 30, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 34 * 60, depShowHour: false,
          runMin: 4, runSec: 45,
          arrTrack: '', depTrack: '',
          spdTop: '60', spdBot: '50',
          note: '', marker: false
        },
        {
          id: uid(), name: '鶴ケ坂', isPass: false,
          arr: 18 * 3600 + 38 * 60 + 45, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 39 * 60 + 15, depShowHour: false,
          runMin: 5, runSec: 0,
          arrTrack: '', depTrack: '',
          spdTop: '80', spdBot: '60',
          note: '', marker: false
        },
        {
          id: uid(), name: '大釈迦', isPass: false,
          arr: 18 * 3600 + 44 * 60 + 15, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 44 * 60 + 45, depShowHour: false,
          runMin: 4, runSec: 15,
          arrTrack: '', depTrack: '',
          spdTop: '80', spdBot: '80',
          note: '', marker: false
        },
        {
          id: uid(), name: '浪岡', isPass: false,
          arr: 18 * 3600 + 49 * 60, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 50 * 60, depShowHour: false,
          runMin: 4, runSec: 30,
          arrTrack: '', depTrack: '',
          spdTop: '60', spdBot: '80',
          note: '', marker: true
        },
        {
          id: uid(), name: '北常盤', isPass: false,
          arr: 18 * 3600 + 54 * 60 + 30, arrShowHour: false, arrParen: false,
          dep: 18 * 3600 + 55 * 60 + 30, depShowHour: false,
          runMin: 3, runSec: 30,
          arrTrack: '', depTrack: '',
          spdTop: '80', spdBot: '80',
          note: '', marker: false
        }
      ]
    };
  }

  // -------- State --------
  let state = {
    duties: [],
    activeDutyId: null,
    settings: {
      autoScroll: true,
      wakeLock: false
    }
  };

  // Runtime (non-persisted except gameClock anchor)
  let clockBaseSec = 18 * 3600 + 23 * 60;
  let clockAnchorMs = Date.now();
  let clockRunning = false;
  let timerId = null;

  let editMode = false;
  let trainCollapsed = false;
  let cautionOpen = false;
  let activeTab = 'timetable';
  let hakoFilter = 'すべて';

  let selectedStationIdx = null;
  let lastHighlightKey = '';
  let quickBarTimer = null;
  let toastTimer = null;

  let editingDutyId = null; // null = create new
  let editingStationIdx = null; // null = create new
  let pendingImportData = null;
  let wakeLockSentinel = null;

  // -------- DOM Refs --------
  const $ = (id) => document.getElementById(id);

  const el = {
    hdrTitle: $('hdrTitle'),
    btnBadge: $('btnBadge'),
    btnMenu: $('btnMenu'),
    tabs: Array.from(document.querySelectorAll('.tab-btn')),
    panelTimetable: $('panelTimetable'),
    panelHako: $('panelHako'),
    panelAttach: $('panelAttach'),

    clockDot: $('clockDot'),
    gameClockDisplay: $('gameClockDisplay'),
    btnSyncOrigin: $('btnSyncOrigin'),
    btnRunToggle: $('btnRunToggle'),
    runToggleIcon: $('runToggleIcon'),
    runToggleLabel: $('runToggleLabel'),
    btnTimeInput: $('btnTimeInput'),
    btnCollapseTrain: $('btnCollapseTrain'),

    trainInfoSection: $('trainInfoSection'),
    tiTrainNo: $('tiTrainNo'),
    tiMaxSpeed: $('tiMaxSpeed'),
    tiSpeedType: $('tiSpeedType'),
    tiTraction1: $('tiTraction1'),
    tiTraction2: $('tiTraction2'),
    tiCars: $('tiCars'),
    tiNote1: $('tiNote1'),
    tiNote2: $('tiNote2'),

    editToolbar: $('editToolbar'),
    btnAddStation: $('btnAddStation'),
    btnAutoCalcRun: $('btnAutoCalcRun'),
    btnEditDutyMeta: $('btnEditDutyMeta'),
    btnExitEdit: $('btnExitEdit'),

    ttScroll: $('ttScroll'),
    ttBody: $('ttBody'),
    ttEmptyState: $('ttEmptyState'),

    rowQuickBar: $('rowQuickBar'),
    rqbTitle: $('rqbTitle'),
    rqbSetArr: $('rqbSetArr'),
    rqbSetDep: $('rqbSetDep'),
    rqbEdit: $('rqbEdit'),
    rqbClose: $('rqbClose'),

    cautionDrawer: $('cautionDrawer'),
    cautionText: $('cautionText'),
    btnEditCaution: $('btnEditCaution'),
    bottomCautionBar: $('bottomCautionBar'),

    hakoFilterChips: $('hakoFilterChips'),
    hakoList: $('hakoList'),
    btnNewDuty: $('btnNewDuty'),
    btnHakoImport: $('btnHakoImport'),
    btnHakoExportAll: $('btnHakoExportAll'),

    attachDutyLabel: $('attachDutyLabel'),
    attachSaveStatus: $('attachSaveStatus'),
    attachMemo: $('attachMemo'),
    attachImageInput: $('attachImageInput'),
    attachImagesList: $('attachImagesList'),

    jsonFileInput: $('jsonFileInput'),
    modalBackdrop: $('modalBackdrop'),
    toast: $('toast'),

    optAutoScroll: $('optAutoScroll'),
    optWakeLock: $('optWakeLock'),
    storageUsageInfo: $('storageUsageInfo'),
    miToggleEditLabel: $('miToggleEditLabel')
  };

  // -------- Persistence --------
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.duties) && parsed.duties.length > 0) {
          state = {
            duties: parsed.duties,
            activeDutyId: parsed.activeDutyId || parsed.duties[0].id,
            settings: {
              autoScroll: parsed.settings?.autoScroll !== false,
              wakeLock: !!parsed.settings?.wakeLock
            }
          };
          return;
        }
      }
    } catch (e) {
      console.warn('Failed to load state:', e);
    }
    const sample = createSampleDuty();
    state = {
      duties: [sample],
      activeDutyId: sample.id,
      settings: { autoScroll: true, wakeLock: false }
    };
    saveState();
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (e) {
      showToast('保存容量の上限に達しました。画像等を削除してください。');
      return false;
    }
  }

  function getActiveDuty() {
    let duty = state.duties.find((d) => d.id === state.activeDutyId);
    if (!duty && state.duties.length > 0) {
      duty = state.duties[0];
      state.activeDutyId = duty.id;
    }
    return duty || null;
  }

  // -------- Toast --------
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.add('hidden');
    }, 2200);
  }

  // -------- Clock Engine (drift-free via Date.now() anchor) --------
  function getCurrentGameSec() {
    if (!clockRunning) return normSec(clockBaseSec);
    const elapsed = Math.floor((Date.now() - clockAnchorMs) / 1000);
    return normSec(clockBaseSec + elapsed);
  }

  function setGameSec(sec, keepRunning = null) {
    clockBaseSec = normSec(sec);
    clockAnchorMs = Date.now();
    if (keepRunning !== null) {
      clockRunning = keepRunning;
    }
    updateClockUI();
    updateTimetableHighlight(true);
  }

  function nudgeGameSec(delta) {
    const cur = getCurrentGameSec();
    clockBaseSec = normSec(cur + delta);
    clockAnchorMs = Date.now();
    updateClockUI();
    updateTimetableHighlight(true);
    const label = delta > 0 ? `+${delta >= 60 ? (delta / 60) + '分' : delta + '秒'}` : `${delta <= -60 ? (delta / 60) + '分' : delta + '秒'}`;
    showToast(`時刻補正 ${label} → ${formatHMS(clockBaseSec)}`);
  }

  function toggleClockRunning() {
    const cur = getCurrentGameSec();
    clockBaseSec = cur;
    clockAnchorMs = Date.now();
    clockRunning = !clockRunning;
    updateClockUI();
    if (clockRunning) {
      showToast('時刻同期を開始しました');
    } else {
      showToast('時刻を一時停止しました');
    }
  }

  function getOriginDepSec(duty) {
    if (!duty || !duty.stations || duty.stations.length === 0) return null;
    const first = duty.stations[0];
    if (typeof first.dep === 'number') return first.dep;
    if (typeof first.arr === 'number') return first.arr;
    return null;
  }

  function syncToOrigin() {
    const duty = getActiveDuty();
    const origin = getOriginDepSec(duty);
    if (origin === null) {
      showToast('始発駅の時刻が設定されていません');
      return;
    }
    selectedStationIdx = null;
    hideQuickBar();
    setGameSec(origin);
    showToast(`始発時刻 ${formatHMS(origin)} に合わせました`);
    scrollToRow(0);
  }

  function updateClockUI() {
    const sec = getCurrentGameSec();
    el.gameClockDisplay.textContent = formatHMS(sec);
    el.gameClockDisplay.classList.toggle('running', clockRunning);
    el.clockDot.classList.toggle('running', clockRunning);
    el.clockDot.classList.toggle('paused', !clockRunning);

    if (clockRunning) {
      el.btnRunToggle.classList.remove('paused');
      el.runToggleIcon.textContent = '⊘';
      el.runToggleLabel.textContent = '運行終了';
    } else {
      el.btnRunToggle.classList.add('paused');
      el.runToggleIcon.textContent = '▶';
      el.runToggleLabel.textContent = '運行開始';
    }
  }

  function startLoop() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(() => {
      if (clockRunning) {
        updateClockUI();
        updateTimetableHighlight(false);
      }
    }, 250);
  }

  // -------- Midnight-safe Timeline Builder --------
  function buildTimeline(stations) {
    if (!stations || stations.length === 0) return [];
    let offset = 0;
    let prev = null;
    return stations.map((st) => {
      let arr = typeof st.arr === 'number' ? st.arr : null;
      let dep = typeof st.dep === 'number' ? st.dep : null;
      if (arr !== null) {
        let cand = arr + offset;
        if (prev !== null && cand < prev - 43200) {
          offset += DAY_SEC;
          cand = arr + offset;
        }
        arr = cand;
        prev = arr;
      }
      if (dep !== null) {
        let cand = dep + offset;
        if (prev !== null && cand < prev - 43200) {
          offset += DAY_SEC;
          cand = dep + offset;
        }
        dep = cand;
        prev = dep;
      }
      return { arr, dep };
    });
  }

  // Find active running segment or stopped station index
  function computeProgress(duty, gameSec) {
    const stations = duty?.stations || [];
    if (stations.length === 0) return { runIdx: -1, stoppedIdx: -1, nextIdx: -1 };
    const tl = buildTimeline(stations);

    const firstStart = tl[0].arr !== null ? tl[0].arr : tl[0].dep;
    const lastEnd = tl[tl.length - 1].dep !== null ? tl[tl.length - 1].dep : tl[tl.length - 1].arr;
    if (firstStart === null || lastEnd === null) return { runIdx: 0, stoppedIdx: -1, nextIdx: 0 };

    // Handle midnight wraparound for gameSec relative to duty start
    let t = gameSec;
    if (lastEnd >= DAY_SEC && t < firstStart - 43200) {
      t += DAY_SEC;
    }

    // Before origin departure
    const originDep = tl[0].dep !== null ? tl[0].dep : tl[0].arr;
    if (t < originDep) {
      return { runIdx: 0, stoppedIdx: t >= firstStart ? 0 : -1, nextIdx: 0 };
    }

    // Iterate through stations
    for (let i = 0; i < stations.length; i++) {
      const st = stations[i];
      const curArr = tl[i].arr;
      const curDep = tl[i].dep;

      // Stopped at station i
      if (!st.isPass && curArr !== null && curDep !== null && t >= curArr && t < curDep) {
        return { runIdx: i, stoppedIdx: i, nextIdx: i };
      }

      // Running from station i to i+1
      if (i < stations.length - 1) {
        const nextArr = tl[i + 1].arr !== null ? tl[i + 1].arr : tl[i + 1].dep;
        const start = curDep !== null ? curDep : curArr;
        if (start !== null && nextArr !== null && t >= start && t < nextArr) {
          return { runIdx: i, stoppedIdx: -1, nextIdx: i + 1 };
        }
      }
    }

    // Past final station
    return { runIdx: stations.length - 1, stoppedIdx: stations.length - 1, nextIdx: stations.length - 1 };
  }

  function updateTimetableHighlight(allowScroll) {
    const duty = getActiveDuty();
    if (!duty || !duty.stations || duty.stations.length === 0) return;

    const prog = computeProgress(duty, getCurrentGameSec());
    const activeKey = `${prog.runIdx}_${prog.stoppedIdx}_${prog.nextIdx}`;
    if (activeKey === lastHighlightKey && !allowScroll) return;
    lastHighlightKey = activeKey;

    const wraps = el.ttBody.querySelectorAll('.tt-row-wrap');
    wraps.forEach((w, idx) => {
      const runCell = w.querySelector('.td-run');
      const arrCell = w.querySelector('.td-arr-cell');
      const depCell = w.querySelector('.td-dep-cell');

      if (runCell) runCell.classList.toggle('active-run', idx === prog.runIdx);
      w.classList.toggle('is-stopped', idx === prog.stoppedIdx);
      w.classList.toggle('is-next', prog.stoppedIdx === -1 && idx === prog.nextIdx);
      if (arrCell) arrCell.classList.toggle('is-stopped-cell', idx === prog.stoppedIdx);
      if (depCell) depCell.classList.toggle('is-stopped-cell', idx === prog.stoppedIdx);
    });

    if (state.settings.autoScroll && (allowScroll || clockRunning) && activeTab === 'timetable' && !editMode) {
      const focusIdx = prog.stoppedIdx >= 0 ? prog.stoppedIdx : prog.runIdx;
      if (focusIdx >= 0) scrollToRow(focusIdx);
    }
  }

  function scrollToRow(idx) {
    const row = el.ttBody.querySelector(`.tt-row-wrap[data-index="${idx}"]`);
    if (!row) return;
    const container = el.ttScroll;
    const targetTop = Math.max(0, row.offsetTop - Math.min(80, container.clientHeight * 0.22));
    container.scrollTo({ top: targetTop, behavior: 'smooth' });
  }

  // -------- Formatting Timetable Cells --------
  function formatCastTimeHtml(sec, showHour, paren) {
    if (typeof sec !== 'number') return '';
    const s = normSec(sec);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    let main = showHour ? `${h}.${pad2(m)}` : `${m}`;
    if (paren) {
      return `(${main}${ss > 0 ? `<span class="sec-sub">${pad2(ss)}</span>` : ''})`;
    }
    return `${main}${ss > 0 ? `<span class="sec-sub">${pad2(ss)}</span>` : ''}`;
  }

  function formatRunTimeHtml(runMin, runSec) {
    const hasM = runMin !== '' && runMin !== null && runMin !== undefined;
    const hasS = runSec !== '' && runSec !== null && runSec !== undefined && Number(runSec) > 0;
    if (!hasM && !hasS) return '';
    const m = Number(runMin || 0);
    const s = Number(runSec || 0);
    if (m === 0 && s === 0) return '';
    return `${m}${s > 0 ? `<span class="sec-sub">${pad2(s)}</span>` : ''}`;
  }

  // -------- Rendering --------
  function renderHeaderAndInfo() {
    const duty = getActiveDuty();
    if (!duty) {
      el.hdrTitle.textContent = '行路未選択';
      el.btnBadge.textContent = '規';
      el.btnBadge.style.background = '#008fd5';
      return;
    }
    el.hdrTitle.textContent = duty.title || '無題行路';
    el.btnBadge.textContent = duty.badge || '規';
    el.btnBadge.style.background = duty.badgeColor || '#008fd5';

    el.tiTrainNo.textContent = duty.trainNo || '';
    el.tiMaxSpeed.textContent = duty.maxSpeed || '';
    el.tiSpeedType.textContent = duty.speedType || '';
    el.tiTraction1.textContent = duty.traction1 || '';
    el.tiTraction2.textContent = duty.traction2 || '';
    el.tiCars.textContent = duty.cars || '';
    el.tiNote1.textContent = duty.subNote1 || '';
    el.tiNote2.textContent = duty.subNote2 || '';

    el.cautionText.textContent = duty.caution || '注意事項は登録されていません。';
    el.editToolbar.classList.toggle('hidden', !editMode);
    el.miToggleEditLabel.textContent = editMode ? '編集モードを終了する' : '時刻表を編集モードにする';
  }

  function renderTimetable() {
    const duty = getActiveDuty();
    const stations = duty?.stations || [];
    el.ttBody.innerHTML = '';
    el.ttEmptyState.classList.toggle('hidden', stations.length > 0);
    lastHighlightKey = '';

    stations.forEach((st, idx) => {
      const wrap = document.createElement('div');
      wrap.className = 'tt-row-wrap';
      wrap.dataset.index = String(idx);
      if (selectedStationIdx === idx) wrap.classList.add('is-selected');

      const row = document.createElement('div');
      row.className = 'tt-grid tt-row';

      // 1. 運転時分
      const tdRun = document.createElement('div');
      tdRun.className = 'td-cell td-run';
      tdRun.innerHTML = formatRunTimeHtml(st.runMin, st.runSec);
      row.appendChild(tdRun);

      // 2. 停車場名
      const tdSta = document.createElement('div');
      const nameStr = st.name || '';
      tdSta.className = 'td-cell td-sta';
      if (nameStr.length === 2) tdSta.classList.add('spaced-2');
      else if (nameStr.length >= 5) tdSta.classList.add('long-name');
      tdSta.textContent = nameStr;
      row.appendChild(tdSta);

      // 3. 着
      const tdArr = document.createElement('div');
      tdArr.className = 'td-cell td-time td-arr-cell';
      if (st.isPass) {
        tdArr.classList.add('is-pass');
        tdArr.innerHTML = '<span class="pass-arrow" aria-label="通過">↓</span>';
      } else {
        if (st.arrParen) tdArr.classList.add('has-paren');
        else if (st.arrShowHour) tdArr.classList.add('has-hour');
        tdArr.innerHTML = formatCastTimeHtml(st.arr, st.arrShowHour, st.arrParen);
      }
      row.appendChild(tdArr);

      // 4. 発（通）
      const tdDep = document.createElement('div');
      tdDep.className = 'td-cell td-time td-dep-cell';
      if (st.isPass) tdDep.classList.add('is-pass');
      if (st.depShowHour) tdDep.classList.add('has-hour');
      tdDep.innerHTML = formatCastTimeHtml(st.dep, st.depShowHour, false);
      row.appendChild(tdDep);

      // 5. 着線・発線
      const tdTrk = document.createElement('div');
      tdTrk.className = 'td-cell td-trk';
      if (st.arrTrack || st.depTrack) {
        if (st.arrTrack && st.depTrack && st.arrTrack !== st.depTrack) {
          tdTrk.innerHTML = `<span>${escapeHtml(st.arrTrack)}</span><span>${escapeHtml(st.depTrack)}</span>`;
        } else {
          tdTrk.textContent = st.depTrack || st.arrTrack;
        }
      }
      row.appendChild(tdTrk);

      // 6. 制限速度 (top-left / bottom-right diagonal)
      const tdSpd = document.createElement('div');
      tdSpd.className = 'td-cell td-spd';
      const topHtml = st.spdTop ? `<span class="spd-top">${escapeHtml(st.spdTop)}</span>` : '<span></span>';
      const botHtml = st.spdBot ? `<span class="spd-bot">${escapeHtml(st.spdBot)}</span>` : '<span></span>';
      tdSpd.innerHTML = topHtml + botHtml;
      row.appendChild(tdSpd);

      // 7. 記事
      const tdNote = document.createElement('div');
      tdNote.className = 'td-cell td-note';
      tdNote.textContent = st.note || '';
      row.appendChild(tdNote);

      // 8. マーカー
      const tdMkr = document.createElement('div');
      tdMkr.className = 'td-cell td-mkr';
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.className = 'marker-btn' + (st.marker ? ' checked' : '');
      mBtn.setAttribute('aria-label', `${nameStr} マーカー`);
      mBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        st.marker = !st.marker;
        mBtn.classList.toggle('checked', st.marker);
        saveState();
      });
      tdMkr.appendChild(mBtn);
      row.appendChild(tdMkr);

      // Row Tap
      row.addEventListener('click', () => {
        if (editMode) {
          openStationModal(idx);
        } else {
          selectStationQuick(idx);
        }
      });

      wrap.appendChild(row);

      // Edit mode row action strip
      if (editMode) {
        const strip = document.createElement('div');
        strip.className = 'row-edit-strip';
        strip.innerHTML = `
          <button type="button" class="res-btn" data-act="up" ${idx === 0 ? 'disabled' : ''}>▲上</button>
          <button type="button" class="res-btn" data-act="down" ${idx === stations.length - 1 ? 'disabled' : ''}>▼下</button>
          <button type="button" class="res-btn edit" data-act="edit">編集</button>
          <button type="button" class="res-btn del" data-act="del">削除</button>
        `;
        strip.addEventListener('click', (e) => {
          const btn = e.target.closest('button');
          if (!btn) return;
          const act = btn.dataset.act;
          if (act === 'up' && idx > 0) {
            [stations[idx - 1], stations[idx]] = [stations[idx], stations[idx - 1]];
            saveState(); renderTimetable();
          } else if (act === 'down' && idx < stations.length - 1) {
            [stations[idx + 1], stations[idx]] = [stations[idx], stations[idx + 1]];
            saveState(); renderTimetable();
          } else if (act === 'edit') {
            openStationModal(idx);
          } else if (act === 'del') {
            if (confirm(`「${st.name}」を削除しますか？`)) {
              stations.splice(idx, 1);
              saveState(); renderTimetable();
            }
          }
        });
        wrap.appendChild(strip);
      }

      el.ttBody.appendChild(wrap);
    });

    updateTimetableHighlight(false);
  }

  function selectStationQuick(idx) {
    const duty = getActiveDuty();
    if (!duty || !duty.stations[idx]) return;
    selectedStationIdx = idx;
    el.ttBody.querySelectorAll('.tt-row-wrap').forEach((w, i) => {
      w.classList.toggle('is-selected', i === idx);
    });
    const st = duty.stations[idx];
    el.rqbTitle.textContent = st.name || '(無名駅)';
    el.rqbSetArr.disabled = st.isPass || typeof st.arr !== 'number';
    el.rqbSetDep.disabled = typeof st.dep !== 'number';
    el.rowQuickBar.classList.remove('hidden');
    clearTimeout(quickBarTimer);
    quickBarTimer = setTimeout(hideQuickBar, 6000);
  }

  function hideQuickBar() {
    el.rowQuickBar.classList.add('hidden');
    clearTimeout(quickBarTimer);
    selectedStationIdx = null;
    el.ttBody.querySelectorAll('.tt-row-wrap').forEach((w) => w.classList.remove('is-selected'));
  }

  // -------- ハコ Tab Rendering --------
  function renderHako() {
    const games = ['すべて'];
    state.duties.forEach((d) => {
      const g = (d.game || 'その他').trim() || 'その他';
      if (!games.includes(g)) games.push(g);
    });
    if (!games.includes(hakoFilter)) hakoFilter = 'すべて';

    el.hakoFilterChips.innerHTML = '';
    games.forEach((g) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'filter-chip' + (g === hakoFilter ? ' active' : '');
      chip.textContent = g;
      chip.addEventListener('click', () => {
        hakoFilter = g;
        renderHako();
      });
      el.hakoFilterChips.appendChild(chip);
    });

    const filtered = state.duties.filter((d) => {
      if (hakoFilter === 'すべて') return true;
      return ((d.game || 'その他').trim() || 'その他') === hakoFilter;
    });

    el.hakoList.innerHTML = '';
    if (filtered.length === 0) {
      el.hakoList.innerHTML = '<div class="empty-state">該当する行路がありません。<br/>「＋ 新規行路を作成」から追加できます。</div>';
      return;
    }

    filtered.forEach((d) => {
      const isActive = d.id === state.activeDutyId;
      const card = document.createElement('div');
      card.className = 'duty-card' + (isActive ? ' active' : '');

      const stCount = d.stations ? d.stations.length : 0;
      let rangeStr = '駅データ未登録';
      if (stCount > 0) {
        const first = d.stations[0];
        const last = d.stations[stCount - 1];
        const t1 = typeof first.dep === 'number' ? formatHMS(first.dep).slice(0, 5) : '--:--';
        const lastSec = typeof last.dep === 'number' ? last.dep : last.arr;
        const t2 = typeof lastSec === 'number' ? formatHMS(lastSec).slice(0, 5) : '--:--';
        rangeStr = `${first.name} ${t1} → ${last.name} ${t2}（${stCount}駅）`;
      }

      card.innerHTML = `
        <div class="dc-top">
          <span class="dc-badge" style="background:${escapeHtml(d.badgeColor || '#008fd5')}">${escapeHtml(d.badge || '規')}</span>
          <span class="dc-title">${escapeHtml(d.title || '無題行路')}</span>
          <span class="dc-train">${escapeHtml(d.trainNo || '')}</span>
        </div>
        <div class="dc-meta">
          ${isActive ? '<span class="dc-tag current">表示中</span>' : ''}
          <span class="dc-tag">${escapeHtml(d.game || 'その他')}</span>
          ${d.line ? `<span class="dc-tag">${escapeHtml(d.line)}</span>` : ''}
          ${d.cars ? `<span>${escapeHtml(d.cars)}</span>` : ''}
        </div>
        <div class="dc-range">${escapeHtml(rangeStr)}</div>
        <div class="dc-actions">
          <button type="button" class="dc-btn open" data-act="open">開く</button>
          <button type="button" class="dc-btn" data-act="edit">情報編集</button>
          <button type="button" class="dc-btn" data-act="dup">複製</button>
          <button type="button" class="dc-btn del" data-act="del">削除</button>
        </div>
      `;

      card.addEventListener('click', (e) => {
        const btn = e.target.closest('button');
        if (!btn) return;
        const act = btn.dataset.act;
        if (act === 'open') {
          state.activeDutyId = d.id;
          saveState();
          const origin = getOriginDepSec(d);
          if (origin !== null && !clockRunning) setGameSec(origin);
          renderAll();
          switchTab('timetable');
          showToast(`${d.title} ${d.trainNo} を開きました`);
        } else if (act === 'edit') {
          openDutyModal(d.id);
        } else if (act === 'dup') {
          const copy = clone(d);
          copy.id = uid();
          copy.title = (d.title || '無題') + ' コピー';
          if (copy.stations) copy.stations.forEach((s) => { s.id = uid(); });
          state.duties.push(copy);
          saveState();
          renderHako();
          showToast('行路を複製しました');
        } else if (act === 'del') {
          if (state.duties.length <= 1) {
            showToast('最後の1行路は削除できません');
            return;
          }
          if (confirm(`「${d.title} ${d.trainNo}」を削除しますか？`)) {
            state.duties = state.duties.filter((x) => x.id !== d.id);
            if (state.activeDutyId === d.id) state.activeDutyId = state.duties[0].id;
            saveState();
            renderAll();
            showToast('削除しました');
          }
        }
      });

      el.hakoList.appendChild(card);
    });
  }

  // -------- 行路添付 Tab Rendering --------
  function renderAttach() {
    const duty = getActiveDuty();
    if (!duty) return;
    el.attachDutyLabel.textContent = `${duty.title || '無題行路'} ${duty.trainNo || ''}`;
    el.attachMemo.value = duty.memo || '';
    if (!Array.isArray(duty.images)) duty.images = [];

    el.attachImagesList.innerHTML = '';
    if (duty.images.length === 0) {
      el.attachImagesList.innerHTML = '<p class="helper-text">添付画像はありません。</p>';
      return;
    }

    duty.images.forEach((img, idx) => {
      const item = document.createElement('div');
      item.className = 'attach-img-item';
      item.innerHTML = `
        <img src="${img.dataUrl}" alt="${escapeHtml(img.name || '添付画像')}" />
        <div class="attach-img-foot">
          <span>${escapeHtml(img.name || `画像 ${idx + 1}`)}</span>
          <button type="button" class="btn-danger" style="padding:3px 8px;font-size:11px;">削除</button>
        </div>
      `;
      item.querySelector('button').addEventListener('click', () => {
        if (confirm('この添付画像を削除しますか？')) {
          duty.images.splice(idx, 1);
          saveState();
          renderAttach();
        }
      });
      el.attachImagesList.appendChild(item);
    });
  }

  function renderAll() {
    renderHeaderAndInfo();
    renderTimetable();
    renderHako();
    renderAttach();
    updateClockUI();
    updateStorageInfo();
  }

  function switchTab(tabName) {
    activeTab = tabName;
    el.tabs.forEach((btn) => {
      const on = btn.dataset.tab === tabName;
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    el.panelTimetable.classList.toggle('active', tabName === 'timetable');
    el.panelHako.classList.toggle('active', tabName === 'hako');
    el.panelAttach.classList.toggle('active', tabName === 'attach');

    if (tabName === 'hako') renderHako();
    if (tabName === 'attach') renderAttach();
    if (tabName === 'timetable') updateTimetableHighlight(false);
  }

  // -------- Auto-Calc Running Times --------
  function calcRunTimeSec(stations, idx) {
    if (idx < 0 || idx >= stations.length - 1) return null;
    const cur = stations[idx];
    const nxt = stations[idx + 1];
    const tStart = typeof cur.dep === 'number' ? cur.dep : cur.arr;
    const tEnd = nxt.isPass ? nxt.dep : (typeof nxt.arr === 'number' ? nxt.arr : nxt.dep);
    if (typeof tStart !== 'number' || typeof tEnd !== 'number') return null;
    let diff = tEnd - tStart;
    if (diff < -43200) diff += DAY_SEC;
    if (diff < 0) return null;
    return diff;
  }

  function autoCalcAllRunningTimes() {
    const duty = getActiveDuty();
    if (!duty || !duty.stations.length) return;
    let count = 0;
    for (let i = 0; i < duty.stations.length - 1; i++) {
      const diff = calcRunTimeSec(duty.stations, i);
      if (diff !== null) {
        duty.stations[i].runMin = Math.floor(diff / 60);
        duty.stations[i].runSec = diff % 60;
        count++;
      }
    }
    saveState();
    renderTimetable();
    showToast(`${count}区間の運転時分を計算しました`);
  }

  // -------- Modals --------
  function openModal(id) {
    closeAllModals();
    el.modalBackdrop.classList.remove('hidden');
    $(id).classList.remove('hidden');
    if (id === 'modalMenu') updateStorageInfo();
  }

  function closeAllModals() {
    el.modalBackdrop.classList.add('hidden');
    document.querySelectorAll('.modal-sheet').forEach((m) => m.classList.add('hidden'));
  }

  function updateStorageInfo() {
    try {
      const bytes = new Blob([localStorage.getItem(STORAGE_KEY) || '']).size;
      const kb = (bytes / 1024).toFixed(1);
      el.storageUsageInfo.textContent = `端末内保存容量: 約 ${kb} KB（全${state.duties.length}行路）`;
    } catch {
      el.storageUsageInfo.textContent = `保存行路数: ${state.duties.length}`;
    }
  }

  // Manual Time Input Modal
  function openTimeInputModal() {
    const cur = getCurrentGameSec();
    $('inpGameH').value = Math.floor(cur / 3600);
    $('inpGameM').value = Math.floor((cur % 3600) / 60);
    $('inpGameS').value = cur % 60;
    $('chkStartAfterSet').checked = true;
    openModal('modalTimeInput');
  }

  // Duty Edit Modal
  function openDutyModal(dutyId) {
    editingDutyId = dutyId;
    const isNew = dutyId === null;
    $('dutyModalTitle').textContent = isNew ? '新規行路を作成' : '列車情報・行路編集';
    const d = isNew
      ? {
          game: '乗務員シミュレーター', line: '', title: '新規行路',
          badge: '規', badgeColor: '#008fd5', trainNo: '101M', cars: '4 両',
          maxSpeed: '100', speedType: '', traction1: '', traction2: '',
          subNote1: '', subNote2: '', caution: ''
        }
      : state.duties.find((x) => x.id === dutyId);
    if (!d) return;

    $('fdGame').value = d.game || '';
    $('fdLine').value = d.line || '';
    $('fdTitle').value = d.title || '';
    $('fdBadge').value = d.badge || '規';
    $('fdBadgeColor').value = d.badgeColor || '#008fd5';
    $('fdTrainNo').value = d.trainNo || '';
    $('fdCars').value = d.cars || '';
    $('fdMaxSpeed').value = d.maxSpeed || '';
    $('fdSpeedType').value = d.speedType || '';
    $('fdTraction1').value = d.traction1 || '';
    $('fdTraction2').value = d.traction2 || '';
    $('fdSubNote1').value = d.subNote1 || '';
    $('fdSubNote2').value = d.subNote2 || '';
    $('fdCaution').value = d.caution || '';
    openModal('modalDuty');
  }

  function saveDutyFromModal() {
    const title = $('fdTitle').value.trim() || '無題行路';
    const fields = {
      game: $('fdGame').value.trim() || 'その他',
      line: $('fdLine').value.trim(),
      title,
      badge: $('fdBadge').value.trim() || '規',
      badgeColor: $('fdBadgeColor').value,
      trainNo: $('fdTrainNo').value.trim(),
      cars: $('fdCars').value.trim(),
      maxSpeed: $('fdMaxSpeed').value.trim(),
      speedType: $('fdSpeedType').value.trim(),
      traction1: $('fdTraction1').value.trim(),
      traction2: $('fdTraction2').value.trim(),
      subNote1: $('fdSubNote1').value.trim(),
      subNote2: $('fdSubNote2').value.trim(),
      caution: $('fdCaution').value
    };

    if (editingDutyId === null) {
      const newDuty = { id: uid(), ...fields, memo: '', images: [], stations: [] };
      state.duties.push(newDuty);
      state.activeDutyId = newDuty.id;
      editMode = true;
      saveState();
      renderAll();
      switchTab('timetable');
      showToast('新規行路を作成しました。駅を追加してください。');
    } else {
      const d = state.duties.find((x) => x.id === editingDutyId);
      if (d) {
        Object.assign(d, fields);
        saveState();
        renderAll();
        showToast('列車情報を保存しました');
      }
    }
    closeAllModals();
  }

  // Station Edit Modal
  function openStationModal(idx) {
    const duty = getActiveDuty();
    if (!duty) return;
    editingStationIdx = idx;
    const isNew = idx === null;
    $('stationModalTitle').textContent = isNew ? '新しい駅を追加' : '駅データを編集';
    $('btnDeleteStationModal').classList.toggle('hidden', isNew);
    $('btnInsertAfterStation').classList.toggle('hidden', isNew);

    const st = isNew
      ? {
          name: '', isPass: false,
          arr: null, arrShowHour: false, arrParen: false,
          dep: null, depShowHour: duty.stations.length === 0,
          runMin: '', runSec: '',
          arrTrack: '', depTrack: '',
          spdTop: '', spdBot: '', note: '', marker: false
        }
      : duty.stations[idx];

    $('fsName').value = st.name || '';
    $('fsPass').value = st.isPass ? 'pass' : 'stop';

    if (typeof st.arr === 'number') {
      const a = normSec(st.arr);
      $('fsArrH').value = Math.floor(a / 3600);
      $('fsArrM').value = Math.floor((a % 3600) / 60);
      $('fsArrS').value = a % 60;
    } else {
      $('fsArrH').value = ''; $('fsArrM').value = ''; $('fsArrS').value = '';
    }
    $('fsArrShowHour').checked = !!st.arrShowHour;
    $('fsArrParen').checked = !!st.arrParen;

    if (typeof st.dep === 'number') {
      const p = normSec(st.dep);
      $('fsDepH').value = Math.floor(p / 3600);
      $('fsDepM').value = Math.floor((p % 3600) / 60);
      $('fsDepS').value = p % 60;
    } else {
      $('fsDepH').value = ''; $('fsDepM').value = ''; $('fsDepS').value = '';
    }
    $('fsDepShowHour').checked = !!st.depShowHour;

    $('fsRunM').value = st.runMin !== undefined && st.runMin !== null ? st.runMin : '';
    $('fsRunS').value = st.runSec !== undefined && st.runSec !== null ? st.runSec : '';
    $('fsArrTrack').value = st.arrTrack || '';
    $('fsDepTrack').value = st.depTrack || '';
    $('fsSpdTop').value = st.spdTop || '';
    $('fsSpdBot').value = st.spdBot || '';
    $('fsNote').value = st.note || '';
    $('fsMarker').checked = !!st.marker;

    openModal('modalStation');
  }

  function readStationFromModal(existingId) {
    return {
      id: existingId || uid(),
      name: $('fsName').value.trim() || '新駅',
      isPass: $('fsPass').value === 'pass',
      arr: hmsToSec($('fsArrH').value, $('fsArrM').value, $('fsArrS').value),
      arrShowHour: $('fsArrShowHour').checked,
      arrParen: $('fsArrParen').checked,
      dep: hmsToSec($('fsDepH').value, $('fsDepM').value, $('fsDepS').value),
      depShowHour: $('fsDepShowHour').checked,
      runMin: $('fsRunM').value === '' ? '' : Math.max(0, parseInt($('fsRunM').value, 10) || 0),
      runSec: $('fsRunS').value === '' ? '' : Math.min(59, Math.max(0, parseInt($('fsRunS').value, 10) || 0)),
      arrTrack: $('fsArrTrack').value.trim(),
      depTrack: $('fsDepTrack').value.trim(),
      spdTop: $('fsSpdTop').value.trim(),
      spdBot: $('fsSpdBot').value.trim(),
      note: $('fsNote').value.trim(),
      marker: $('fsMarker').checked
    };
  }

  // -------- Bulk Text Import --------
  function runBulkImport() {
    const duty = getActiveDuty();
    if (!duty) return;
    const raw = $('bulkTextInput').value.trim();
    if (!raw) { showToast('テキストを入力してください'); return; }

    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed = [];
    lines.forEach((line, i) => {
      const cols = line.split(/[,\t]/).map((c) => c.trim());
      if (!cols[0]) return;
      const arrObj = parseTimeStr(cols[1]);
      const depObj = parseTimeStr(cols[2]);
      const passFlag = /通|pass/i.test(cols[3] || '');
      parsed.push({
        id: uid(),
        name: cols[0],
        isPass: passFlag,
        arr: arrObj ? normSec(arrObj.h * 3600 + arrObj.m * 60 + arrObj.s) : null,
        arrShowHour: i === 0 && !!arrObj,
        arrParen: i === 0 && !!arrObj,
        dep: depObj ? normSec(depObj.h * 3600 + depObj.m * 60 + depObj.s) : null,
        depShowHour: i === 0 && !!depObj,
        runMin: '', runSec: '',
        arrTrack: '', depTrack: '',
        spdTop: '', spdBot: '',
        note: '', marker: false
      });
    });

    if (parsed.length === 0) {
      showToast('取り込める駅が見つかりませんでした');
      return;
    }

    if ($('bulkReplace').checked) {
      duty.stations = parsed;
    } else {
      duty.stations.push(...parsed);
    }
    // Auto-calc running times cleanly
    for (let i = 0; i < duty.stations.length - 1; i++) {
      const diff = calcRunTimeSec(duty.stations, i);
      if (diff !== null) {
        duty.stations[i].runMin = Math.floor(diff / 60);
        duty.stations[i].runSec = diff % 60;
      }
    }
    saveState();
    renderAll();
    closeAllModals();
    showToast(`${parsed.length}駅を取り込みました`);
  }

  // -------- JSON Export / Import --------
  function downloadJson(obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportCurrentDuty() {
    const duty = getActiveDuty();
    if (!duty) return;
    const safeName = (duty.trainNo || duty.title || 'duty').replace(/[^\w\u3040-\u9fff-]/g, '_');
    downloadJson({ type: 'cast-game-single-duty', version: 1, duty }, `cast_${safeName}.json`);
    showToast('現在の行路JSONを書き出しました');
  }

  function exportAllBackup() {
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}`;
    downloadJson({ type: 'cast-game-backup', version: 1, ...state }, `cast_game_backup_${stamp}.json`);
    showToast('全データJSONを書き出しました');
  }

  function handleJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        let duties = [];
        if (data.type === 'cast-game-single-duty' && data.duty) {
          duties = [data.duty];
        } else if (Array.isArray(data.duties)) {
          duties = data.duties;
        } else if (data.stations && Array.isArray(data.stations)) {
          duties = [data];
        } else {
          showToast('対応していないJSON形式です');
          return;
        }
        pendingImportData = { duties, settings: data.settings };
        $('importPreviewText').textContent = `${duties.length}件の行路データが見つかりました。読み込み方法を選択してください。`;
        openModal('modalImportChoice');
      } catch {
        showToast('JSONの解析に失敗しました');
      }
    };
    reader.readAsText(file);
  }

  // -------- Image Compression for 行路添付 --------
  function handleImageAttach(file) {
    if (!file) return;
    const duty = getActiveDuty();
    if (!duty) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 900;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
        if (!Array.isArray(duty.images)) duty.images = [];
        duty.images.push({ id: uid(), name: file.name, dataUrl });
        if (saveState()) {
          renderAttach();
          showToast('画像を添付しました');
        } else {
          duty.images.pop();
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  // -------- Wake Lock API --------
  async function syncWakeLock() {
    if (!('wakeLock' in navigator)) return;
    try {
      if (state.settings.wakeLock) {
        if (!wakeLockSentinel) {
          wakeLockSentinel = await navigator.wakeLock.request('screen');
          wakeLockSentinel.addEventListener('release', () => { wakeLockSentinel = null; });
        }
      } else if (wakeLockSentinel) {
        await wakeLockSentinel.release();
        wakeLockSentinel = null;
      }
    } catch {
      // Ignore quietly (e.g. battery saver or unsupported context)
    }
  }

  // -------- Event Wiring --------
  function bindEvents() {
    // Tabs
    el.tabs.forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    // Header
    el.btnMenu.addEventListener('click', () => openModal('modalMenu'));
    el.btnBadge.addEventListener('click', () => {
      const d = getActiveDuty();
      if (d) openDutyModal(d.id);
    });

    // Controls
    el.gameClockDisplay.addEventListener('click', openTimeInputModal);
    el.btnTimeInput.addEventListener('click', openTimeInputModal);
    el.btnSyncOrigin.addEventListener('click', syncToOrigin);
    el.btnRunToggle.addEventListener('click', toggleClockRunning);

    el.btnCollapseTrain.addEventListener('click', () => {
      trainCollapsed = !trainCollapsed;
      el.trainInfoSection.classList.toggle('collapsed', trainCollapsed);
      el.btnCollapseTrain.classList.toggle('collapsed', trainCollapsed);
      el.btnCollapseTrain.setAttribute('aria-expanded', trainCollapsed ? 'false' : 'true');
    });

    document.querySelectorAll('.btn-nudge').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = parseInt(btn.dataset.delta, 10);
        if (!Number.isNaN(delta)) nudgeGameSec(delta);
      });
    });

    // Edit toolbar
    el.btnAddStation.addEventListener('click', () => openStationModal(null));
    el.btnAutoCalcRun.addEventListener('click', autoCalcAllRunningTimes);
    el.btnEditDutyMeta.addEventListener('click', () => {
      const d = getActiveDuty();
      if (d) openDutyModal(d.id);
    });
    el.btnExitEdit.addEventListener('click', () => {
      editMode = false;
      renderHeaderAndInfo();
      renderTimetable();
      showToast('編集モードを終了しました');
    });

    // Row Quick Action Strip
    el.rqbSetArr.addEventListener('click', () => {
      const d = getActiveDuty();
      const st = d?.stations[selectedStationIdx];
      if (st && typeof st.arr === 'number') {
        setGameSec(st.arr);
        showToast(`${st.name} 着 ${formatHMS(st.arr)} に合わせました`);
        hideQuickBar();
      }
    });
    el.rqbSetDep.addEventListener('click', () => {
      const d = getActiveDuty();
      const st = d?.stations[selectedStationIdx];
      if (st && typeof st.dep === 'number') {
        setGameSec(st.dep);
        showToast(`${st.name} 発 ${formatHMS(st.dep)} に合わせました`);
        hideQuickBar();
      }
    });
    el.rqbEdit.addEventListener('click', () => {
      if (selectedStationIdx !== null) {
        const idx = selectedStationIdx;
        hideQuickBar();
        openStationModal(idx);
      }
    });
    el.rqbClose.addEventListener('click', hideQuickBar);

    // Caution Drawer
    el.bottomCautionBar.addEventListener('click', () => {
      cautionOpen = !cautionOpen;
      el.cautionDrawer.classList.toggle('hidden', !cautionOpen);
      el.bottomCautionBar.classList.toggle('open', cautionOpen);
      el.bottomCautionBar.setAttribute('aria-expanded', cautionOpen ? 'true' : 'false');
    });
    el.btnEditCaution.addEventListener('click', (e) => {
      e.stopPropagation();
      const d = getActiveDuty();
      if (d) openDutyModal(d.id);
    });

    // ハコ buttons
    el.btnNewDuty.addEventListener('click', () => openDutyModal(null));
    el.btnHakoImport.addEventListener('click', () => el.jsonFileInput.click());
    el.btnHakoExportAll.addEventListener('click', exportAllBackup);

    // 行路添付
    let memoSaveTimer = null;
    el.attachMemo.addEventListener('input', () => {
      const d = getActiveDuty();
      if (!d) return;
      d.memo = el.attachMemo.value;
      el.attachSaveStatus.textContent = '保存中...';
      clearTimeout(memoSaveTimer);
      memoSaveTimer = setTimeout(() => {
        saveState();
        el.attachSaveStatus.textContent = '自動保存済';
      }, 300);
    });
    el.attachImageInput.addEventListener('change', (e) => {
      handleImageAttach(e.target.files?.[0]);
      e.target.value = '';
    });

    // Menu modal items
    $('miToggleEdit').addEventListener('click', () => {
      editMode = !editMode;
      closeAllModals();
      switchTab('timetable');
      renderHeaderAndInfo();
      renderTimetable();
      showToast(editMode ? '編集モードON：駅をタップで編集できます' : '編集モードを終了しました');
    });
    $('miEditDuty').addEventListener('click', () => {
      const d = getActiveDuty();
      if (d) openDutyModal(d.id);
    });
    $('miBulkImport').addEventListener('click', () => openModal('modalBulk'));
    $('miExportCurrent').addEventListener('click', () => { exportCurrentDuty(); closeAllModals(); });
    $('miExportAll').addEventListener('click', () => { exportAllBackup(); closeAllModals(); });
    $('miImportJson').addEventListener('click', () => { closeAllModals(); el.jsonFileInput.click(); });
    $('miRestoreSample').addEventListener('click', () => {
      const sample = createSampleDuty();
      state.duties.push(sample);
      state.activeDutyId = sample.id;
      saveState();
      setGameSec(getOriginDepSec(sample), false);
      renderAll();
      closeAllModals();
      switchTab('timetable');
      showToast('サンプル（B58 行路 678M）を追加しました');
    });

    // Settings
    el.optAutoScroll.checked = !!state.settings.autoScroll;
    el.optWakeLock.checked = !!state.settings.wakeLock;
    el.optAutoScroll.addEventListener('change', () => {
      state.settings.autoScroll = el.optAutoScroll.checked;
      saveState();
    });
    el.optWakeLock.addEventListener('change', () => {
      state.settings.wakeLock = el.optWakeLock.checked;
      saveState();
      syncWakeLock();
    });

    // Modal Backdrop & Close buttons
    el.modalBackdrop.addEventListener('click', closeAllModals);
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', closeAllModals);
    });

    // Manual Time Input Apply
    $('btnInputOriginDep').addEventListener('click', () => {
      const origin = getOriginDepSec(getActiveDuty());
      if (origin === null) { showToast('始発時刻がありません'); return; }
      $('inpGameH').value = Math.floor(origin / 3600);
      $('inpGameM').value = Math.floor((origin % 3600) / 60);
      $('inpGameS').value = origin % 60;
    });
    $('btnInputNowReal').addEventListener('click', () => {
      const now = new Date();
      $('inpGameH').value = now.getHours();
      $('inpGameM').value = now.getMinutes();
      $('inpGameS').value = now.getSeconds();
    });
    $('btnApplyGameTime').addEventListener('click', () => {
      const h = parseInt($('inpGameH').value || '0', 10);
      const m = parseInt($('inpGameM').value || '0', 10);
      const s = parseInt($('inpGameS').value || '0', 10);
      if ([h, m, s].some((v) => Number.isNaN(v))) {
        showToast('数値を正しく入力してください');
        return;
      }
      const sec = normSec(Math.max(0, h) * 3600 + Math.max(0, m) * 60 + Math.max(0, s));
      const startNow = $('chkStartAfterSet').checked;
      setGameSec(sec, startNow);
      closeAllModals();
      showToast(`${formatHMS(sec)} に設定${startNow ? '・開始' : ''}しました`);
    });

    // Duty Save
    $('btnSaveDuty').addEventListener('click', saveDutyFromModal);

    // Station Modal Actions
    $('btnCalcThisRun').addEventListener('click', () => {
      const duty = getActiveDuty();
      if (!duty || editingStationIdx === null || editingStationIdx >= duty.stations.length - 1) {
        showToast('次の駅が存在しません');
        return;
      }
      const curDep = hmsToSec($('fsDepH').value, $('fsDepM').value, $('fsDepS').value)
        ?? hmsToSec($('fsArrH').value, $('fsArrM').value, $('fsArrS').value);
      const nxt = duty.stations[editingStationIdx + 1];
      const nxtT = nxt.isPass ? nxt.dep : (typeof nxt.arr === 'number' ? nxt.arr : nxt.dep);
      if (typeof curDep !== 'number' || typeof nxtT !== 'number') {
        showToast('自駅発または次駅着の時刻が未入力です');
        return;
      }
      let diff = nxtT - curDep;
      if (diff < -43200) diff += DAY_SEC;
      if (diff < 0) { showToast('次駅の時刻が前になっています'); return; }
      $('fsRunM').value = Math.floor(diff / 60);
      $('fsRunS').value = diff % 60;
      showToast('次駅時刻から計算しました');
    });

    $('btnSaveStation').addEventListener('click', () => {
      const duty = getActiveDuty();
      if (!duty) return;
      if (editingStationIdx === null) {
        duty.stations.push(readStationFromModal(null));
        showToast('駅を追加しました');
      } else {
        const old = duty.stations[editingStationIdx];
        duty.stations[editingStationIdx] = readStationFromModal(old.id);
        showToast('駅データを保存しました');
      }
      saveState();
      renderTimetable();
      renderHako();
      closeAllModals();
    });

    $('btnInsertAfterStation').addEventListener('click', () => {
      const duty = getActiveDuty();
      if (!duty || editingStationIdx === null) return;
      const old = duty.stations[editingStationIdx];
      duty.stations[editingStationIdx] = readStationFromModal(old.id);
      const blank = {
        id: uid(), name: '新駅', isPass: false,
        arr: null, arrShowHour: false, arrParen: false,
        dep: null, depShowHour: false,
        runMin: '', runSec: '',
        arrTrack: '', depTrack: '', spdTop: '', spdBot: '', note: '', marker: false
      };
      duty.stations.splice(editingStationIdx + 1, 0, blank);
      saveState();
      renderTimetable();
      openStationModal(editingStationIdx + 1);
      showToast('直後に新駅を挿入しました');
    });

    $('btnDeleteStationModal').addEventListener('click', () => {
      const duty = getActiveDuty();
      if (!duty || editingStationIdx === null) return;
      const name = duty.stations[editingStationIdx].name;
      if (confirm(`「${name}」を削除しますか？`)) {
        duty.stations.splice(editingStationIdx, 1);
        saveState();
        renderTimetable();
        renderHako();
        closeAllModals();
        showToast(`「${name}」を削除しました`);
      }
    });

    // Bulk Import
    $('btnRunBulkImport').addEventListener('click', runBulkImport);

    // JSON File Import
    el.jsonFileInput.addEventListener('change', (e) => {
      handleJsonFile(e.target.files?.[0]);
      e.target.value = '';
    });
    $('btnImportAppend').addEventListener('click', () => {
      if (!pendingImportData) return;
      pendingImportData.duties.forEach((d) => {
        d.id = uid();
        if (Array.isArray(d.stations)) d.stations.forEach((s) => { s.id = uid(); });
        state.duties.push(d);
      });
      state.activeDutyId = state.duties[state.duties.length - 1].id;
      saveState();
      renderAll();
      closeAllModals();
      showToast(`${pendingImportData.duties.length}件を追加しました`);
      pendingImportData = null;
    });
    $('btnImportOverwrite').addEventListener('click', () => {
      if (!pendingImportData) return;
      if (!confirm('現在の全データを上書きします。よろしいですか？')) return;
      state.duties = pendingImportData.duties.map((d) => ({
        ...d,
        id: d.id || uid(),
        stations: Array.isArray(d.stations) ? d.stations : []
      }));
      state.activeDutyId = state.duties[0]?.id || null;
      if (pendingImportData.settings) {
        state.settings = { ...state.settings, ...pendingImportData.settings };
      }
      saveState();
      renderAll();
      closeAllModals();
      showToast('データを上書き読み込みしました');
      pendingImportData = null;
    });

    // Re-acquire Wake Lock when returning to app
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        syncWakeLock();
        updateClockUI();
      }
    });
  }

  // -------- Register Service Worker (HTTPS / localhost only) --------
  function registerSW() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  // -------- Init --------
  loadState();
  const initialDuty = getActiveDuty();
  const originSec = getOriginDepSec(initialDuty);
  if (originSec !== null) clockBaseSec = originSec;
  bindEvents();
  renderAll();
  startLoop();
  registerSW();
  if (state.settings.wakeLock) syncWakeLock();
})();
