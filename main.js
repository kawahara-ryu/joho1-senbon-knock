/**
 * 共通テスト前夜の電脳千本ノック (main.js)
 * - 3分10問タイムアタック（＋時間無制限モード切替）
 * - 総合 / 計算 / DNCL / ひっかけ / 弱点リベンジ の5モード
 * - DNCL 1ステップ送りミニトレース表
 * - 9:16 スマホ待ち受け「直前必勝お守りPNG」Canvas自動描画＆保存
 * - Google Classroom 提出用あいことば＋上位バッジ（★/⚡/👑）
 */

const STORAGE_KEY = 'joho1_senbon_knock_v1';
const BASE_PASSCODE = '3分10問の千本ノックで本番の罠を全部見抜いた達人';
const TIME_LIMIT_SEC = 180;

const sound = new LegoSoundEngine();
let scratchpad = null;
let toraModal = null;

const GENRE_META = {
    calc: { label: '🔢 計算ノック', color: '#00F0FF' },
    dncl: { label: '💻 DNCLトレース', color: '#A3E635' },
    trap: { label: '🚨 ひっかけ正誤', color: '#FACC15' }
};

const BOSS8_DEFS = [
    { id: 'b-bin',  ico: '🔢', name: '2進・補数マン',     weapon: '反転＋1バスター', qIds: ['calc-01', 'calc-06', 'calc-07', 'calc-08'] },
    { id: 'b-med',  ico: '🖼️', name: '画像・音・動画マン', weapon: '÷8面積1/4レーザー', qIds: ['calc-02', 'calc-03', 'calc-04', 'calc-05', 'calc-12'] },
    { id: 'b-cmp',  ico: '📦', name: '圧縮・通信マン',     weapon: '圧縮率スキャナー', qIds: ['calc-09', 'calc-10', 'calc-11'] },
    { id: 'b-loop', ico: '💻', name: '配列・ループマン',   weapon: '0始まりトレーサー', qIds: ['dncl-01', 'dncl-02', 'dncl-03', 'dncl-04', 'dncl-05', 'dncl-06'] },
    { id: 'b-sort', ico: '🥋', name: '二分・バブル師範',   weapon: 'log2Nチョップ',   qIds: ['dncl-07', 'dncl-08', 'dncl-09', 'dncl-10', 'dncl-11', 'dncl-12'] },
    { id: 'b-law',  ico: '⚖️', name: '知財・CC裁判官',     weapon: '無方式70年シールド', qIds: ['trap-01', 'trap-02', 'trap-03', 'trap-04'] },
    { id: 'b-sec',  ico: '🔐', name: '暗号・パリティ怪盗', weapon: '公開鍵・交点ビーム', qIds: ['trap-05', 'trap-06', 'trap-07', 'trap-08', 'trap-12'] },
    { id: 'b-stat', ico: '📊', name: '相関・統計デカ',     weapon: '擬似相関ブレイカー', qIds: ['trap-09', 'trap-10', 'trap-11'] }
];

let store = loadStore();

let state = {
    mode: 'mix',
    bossId: null,
    untimed: false,
    queue: [],
    idx: 0,
    score: 0,
    correct: 0,
    combo: 0,
    maxCombo: 0,
    answered: false,
    remainingSec: TIME_LIMIT_SEC,
    elapsedSec: 0,
    timerId: null,
    atbPct: 100,
    atbTimerId: null,
    armorLevel: 3, // 3:黄金鎧 / 2:鉄鎧 / 1:パンツ一丁
    gradiusPos: 0, // 0..6
    doubleNext: false,
    optionActive: false,
    shieldActive: false,
    weaponUsedThisQ: false,
    mistakes: [],
    genreStats: {},
    traceIdx: 0,
    lastRank: 'A',
    arenaAllyIdx: 0,
    arenaEnemyHp: 100,
    arenaBgmTrack: 6,
    arenaTick: 0
};

function loadStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
                wrongPool: Array.isArray(parsed.wrongPool) ? parsed.wrongPool : [],
                clearedBosses: Array.isArray(parsed.clearedBosses) ? parsed.clearedBosses : [],
                bestCombo: Number(parsed.bestCombo) || 0,
                runs: Number(parsed.runs) || 0
            };
        }
    } catch (e) {}
    return { mastered: [], wrongPool: [], clearedBosses: [], bestCombo: 0, runs: 0 };
}

function saveStore() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
}

function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function formatMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateTitleStats() {
    const mEl = document.getElementById('title-mastery');
    const sEl = document.getElementById('title-streak');
    const bEl = document.getElementById('boss-clear-cnt');
    const revBtn = document.getElementById('btn-revenge-title');
    const revCnt = document.getElementById('wrong-pool-count');
    if (mEl) mEl.textContent = `通算制覇: ${store.mastered.length} / ${SENBON_QUESTIONS.length}問`;
    if (sEl) sEl.textContent = `🔥 BEST: ${store.bestCombo} COMBO`;
    if (bEl) bEl.textContent = String((store.clearedBosses || []).length);
    if (revBtn && revCnt) {
        if (store.wrongPool.length > 0) {
            revBtn.style.display = 'block';
            revCnt.textContent = String(store.wrongPool.length);
        } else {
            revBtn.style.display = 'none';
        }
    }
}

function openBossSelectModal() {
    sound.playClick();
    const grid = document.getElementById('boss8-grid');
    if (grid) {
        const cleared = new Set(store.clearedBosses || []);
        const tiles = [];
        BOSS8_DEFS.slice(0, 4).forEach(b => tiles.push(renderBossTile(b, cleared.has(b.id))));
        tiles.push(`
            <div class="boss-tile center-hero">
                <span class="boss-ico">⚡</span>
                <span class="boss-name">8大ボス制覇</span>
                <span class="boss-wpn">${cleared.size} / 8 撃破済</span>
            </div>
        `);
        BOSS8_DEFS.slice(4).forEach(b => tiles.push(renderBossTile(b, cleared.has(b.id))));
        grid.innerHTML = tiles.join('');
    }
    const modal = document.getElementById('modal-boss8');
    if (modal) modal.classList.add('active');
}

function renderBossTile(b, isCleared) {
    return `
        <button type="button" class="boss-tile ${isCleared ? 'cleared' : ''}" onclick="startBossStage('${b.id}')">
            <span class="boss-ico">${b.ico}</span>
            <span class="boss-name">${b.name}${isCleared ? ' ✅' : ''}</span>
            <span class="boss-wpn">🎁 ${b.weapon}</span>
        </button>
    `;
}

function closeBossSelectModal(e) {
    if (e && e.target !== e.currentTarget) return;
    sound.playClick();
    const modal = document.getElementById('modal-boss8');
    if (modal) modal.classList.remove('active');
}

function startBossStage(bossId) {
    closeBossSelectModal();
    const boss = BOSS8_DEFS.find(b => b.id === bossId);
    if (!boss) return;
    const list = boss.qIds.map(id => SENBON_QUESTIONS.find(q => q.id === id)).filter(Boolean);
    startDrill('boss', list, bossId);
}

function prepareQuestionInstance(q, ansSlot) {
    const correctText = q.opts[q.ans];
    const distractors = shuffleArr(q.opts.filter((_, i) => i !== q.ans));
    const newOpts = [];
    let d = 0;
    const slot = ansSlot % q.opts.length;
    for (let i = 0; i < q.opts.length; i++) {
        newOpts.push(i === slot ? correctText : distractors[d++]);
    }
    return { ...q, opts: newOpts, ans: slot };
}

function buildQueue(mode, customList = null) {
    let pool = [];
    if (customList && customList.length) {
        pool = shuffleArr(customList);
    } else if (mode === 'wrong') {
        const wrongSet = new Set(store.wrongPool);
        pool = shuffleArr(SENBON_QUESTIONS.filter(q => wrongSet.has(q.id))).slice(0, 10);
        if (pool.length === 0) pool = shuffleArr(SENBON_QUESTIONS).slice(0, 10);
    } else if (mode === 'mix') {
        const c = shuffleArr(SENBON_QUESTIONS.filter(q => q.genre === 'calc')).slice(0, 3);
        const d = shuffleArr(SENBON_QUESTIONS.filter(q => q.genre === 'dncl')).slice(0, 4);
        const t = shuffleArr(SENBON_QUESTIONS.filter(q => q.genre === 'trap')).slice(0, 3);
        pool = shuffleArr([...c, ...d, ...t]);
    } else {
        pool = shuffleArr(SENBON_QUESTIONS.filter(q => q.genre === mode)).slice(0, 10);
    }
    const slots = LegoUI.buildBalancedSlots(pool.length, 4);
    return pool.map((q, idx) => prepareQuestionInstance(q, slots[idx]));
}

function startDrill(mode, customList = null, bossId = null) {
    sound.playClick();
    stopTimer();
    stopAtbTimer();
    const untimedEl = document.getElementById('chk-untimed');
    state.mode = mode;
    state.bossId = bossId;
    state.untimed = Boolean(untimedEl && untimedEl.checked);
    state.queue = buildQueue(mode, customList);
    state.idx = 0;
    state.score = 0;
    state.correct = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.answered = false;
    state.remainingSec = TIME_LIMIT_SEC;
    state.elapsedSec = 0;
    state.armorLevel = 3;
    state.gradiusPos = 0;
    state.doubleNext = false;
    state.optionActive = false;
    state.shieldActive = false;
    state.weaponUsedThisQ = false;
    state.mistakes = [];
    state.genreStats = {
        calc: { ok: 0, total: 0 },
        dncl: { ok: 0, total: 0 },
        trap: { ok: 0, total: 0 }
    };

    showScreen('screen-play');
    state.arenaEnemyHp = 100;
    state.arenaBgmTrack = mode === 'calc' ? 1 : (mode === 'dncl' ? 4 : (mode === 'trap' ? 5 : 6));
    if (window.WorldMapBgmExt && window.WorldMapBgmExt.on) {
        window.WorldMapBgmExt.setWorld(state.arenaBgmTrack);
    }
    syncSenbonBgmDeck();
    // PCでは常駐ON、スマホでは計算モードのみ自動ON・他は省スペースOFF（ヘッダーからいつでもON可）
    const autoShowCalc = window.innerWidth > 880 || mode === 'calc';
    toggleCalcPanel(autoShowCalc, true);
    updateSfcHud();
    renderQuestion();
    startTimer();
}

function startTimer() {
    stopTimer();
    updateTimerUI();
    state.timerId = setInterval(() => {
        state.elapsedSec += 1;
        if (!state.untimed) {
            state.remainingSec -= 1;
            updateTimerUI();
            if (state.remainingSec <= 0) {
                stopTimer();
                sound.playAlert();
                finishDrill(true);
            }
        } else {
            updateTimerUI();
        }
    }, 1000);
}

function stopTimer() {
    if (state.timerId) {
        clearInterval(state.timerId);
        state.timerId = null;
    }
}

function stopAtbTimer() {
    if (state.atbTimerId) {
        clearInterval(state.atbTimerId);
        state.atbTimerId = null;
    }
}

function startAtbTimer() {
    stopAtbTimer();
    state.atbPct = 100;
    const lbl = document.getElementById('atb-label');
    const fill = document.getElementById('atb-fill');
    if (state.untimed) {
        if (lbl) lbl.textContent = '🕊️ ATB WAIT（無制限）';
        if (fill) fill.style.width = '100%';
        return;
    }
    if (lbl) lbl.textContent = '⚡ ATB ACTIVE';
    if (fill) fill.style.width = '100%';
    state.atbTimerId = setInterval(() => {
        if (state.answered) { stopAtbTimer(); return; }
        state.atbPct = Math.max(0, state.atbPct - 2);
        if (fill) fill.style.width = `${state.atbPct}%`;
        if (state.atbPct <= 0) {
            if (lbl) lbl.textContent = '⏳ ATB 完了';
            stopAtbTimer();
        }
    }, 240);
}

function showScorePop(text, color = '#FACC15') {
    const layer = document.getElementById('score-pop-layer');
    if (!layer) return;
    const d = document.createElement('div');
    d.className = 'score-pop-msg';
    d.style.color = color;
    d.textContent = text;
    layer.appendChild(d);
    setTimeout(() => d.remove(), 1150);
}

function updateSfcHud() {
    // 超魔界村 鎧ライフ
    const armEl = document.getElementById('hud-armor');
    if (armEl) {
        armEl.className = 'hud-val ' + (state.armorLevel === 3 ? 'armor-gold' : state.armorLevel === 2 ? 'armor-iron' : 'armor-pants');
        armEl.textContent = state.armorLevel === 3 ? '👑黄金鎧' : state.armorLevel === 2 ? '⚔️鉄鎧' : '🩳パンツ';
    }
    // アクティブバフ
    const buffWrap = document.getElementById('active-buffs');
    if (buffWrap) {
        const chips = [];
        if (state.doubleNext) chips.push('<span class="buff-chip">⚡次問2倍</span>');
        if (state.optionActive) chips.push('<span class="buff-chip">🟠OPTION追尾</span>');
        if (state.shieldActive) chips.push('<span class="buff-chip">🛡️SHIELD展開</span>');
        buffWrap.innerHTML = chips.join('');
    }
    // グラディウスⅢ 下部ゲージ
    document.querySelectorAll('#gradius-cells .g-cell').forEach(cell => {
        const idx = Number(cell.dataset.idx);
        cell.classList.toggle('lit', idx === state.gradiusPos);
    });
    const fireBtn = document.getElementById('btn-gradius-fire');
    if (fireBtn) fireBtn.disabled = state.gradiusPos === 0;
    const gMsg = document.getElementById('gradius-msg');
    const names = ['', '⏱+15秒', '✂50:50消去', '⚡次問2倍', '🟠OPTIONヒント', '🛡SHIELD', '🔥必殺LASER'];
    if (gMsg) {
        gMsg.textContent = state.gradiusPos > 0
            ? `🟠 [${state.gradiusPos}] ${names[state.gradiusPos]} 発動可能！(Space可)`
            : '🔴 正解してゲージを右へ進めよう！';
    }
    // 獲得済みロックマンXウェポンバー
    const wBar = document.getElementById('boss-weapon-bar');
    const unlocked = (store.clearedBosses || []).map(id => BOSS8_DEFS.find(b => b.id === id)).filter(Boolean);
    if (wBar) {
        if (unlocked.length) {
            wBar.style.display = 'flex';
            wBar.innerHTML = '<span style="font-size:0.7rem; color:#7DD3FC; font-weight:900;">🤖 獲得ウェポン:</span>' +
                unlocked.map(b => `<button type="button" class="btn-bweapon" ${state.weaponUsedThisQ || state.answered ? 'disabled' : ''} onclick="useBossWeapon('${b.id}')">${b.ico} ${b.weapon}</button>`).join('');
        } else {
            wBar.style.display = 'none';
        }
    }
}

function activateGradiusPower() {
    if (state.gradiusPos === 0) return;
    const slot = state.gradiusPos;
    state.gradiusPos = 0;
    sound.playArpeggio([587.33, 783.99, 1046.5, 1318.5]);
    const q = state.queue[state.idx];

    if (slot === 1) {
        state.remainingSec += 15;
        updateTimerUI();
        showScorePop('⏱ TIME +15s!', '#00F0FF');
    } else if (slot === 2) {
        eliminateWrongChoices(2);
        showScorePop('✂ 50:50 消去!', '#FACC15');
    } else if (slot === 3) {
        state.doubleNext = true;
        showScorePop('⚡ 次問 SCORE ×2!', '#FACC15');
    } else if (slot === 4) {
        state.optionActive = true;
        showOptionHint(q);
        showScorePop('🟠 OPTION 起動!', '#FB923C');
    } else if (slot === 5) {
        state.shieldActive = true;
        showScorePop('🛡️ SHIELD 展開!', '#38BDF8');
    } else if (slot === 6) {
        if (q && !state.answered) {
            state.score += 100;
            showScorePop('🔥 LASER 一撃必殺!', '#FF2E93');
            handleAnswer(q.ans);
        }
    }
    updateSfcHud();
}

function eliminateWrongChoices(count) {
    const q = state.queue[state.idx];
    if (!q || state.answered) return;
    const btns = Array.from(document.querySelectorAll('#choices-wrap .choice-btn'));
    const wrongBtns = btns.filter((b, i) => i !== q.ans && !b.classList.contains('is-eliminated'));
    shuffleArr(wrongBtns).slice(0, count).forEach(b => b.classList.add('is-eliminated'));
}

function showOptionHint(q) {
    const bar = document.getElementById('option-hint-bar');
    const txt = document.getElementById('option-hint-text');
    if (!bar || !txt || !q) return;
    bar.style.display = 'flex';
    txt.textContent = `🟠 OPTION分身のヒント：${q.formula}`;
}

function useBossWeapon(bossId) {
    if (state.weaponUsedThisQ || state.answered) return;
    const b = BOSS8_DEFS.find(x => x.id === bossId);
    const q = state.queue[state.idx];
    if (!b || !q) return;
    state.weaponUsedThisQ = true;
    sound.playSuccess();
    eliminateWrongChoices(1);
    showOptionHint(q);
    showScorePop(`🤖 ${b.weapon} 発動!`, '#38BDF8');
    updateSfcHud();
}

function triggerMarioKartRoulette() {
    const box = document.getElementById('mk-roulette-box');
    const slotEl = document.getElementById('mk-slot');
    const txtEl = document.getElementById('mk-text');
    if (!box || !slotEl || !txtEl) return;
    const prizes = [
        { ico: '⭐', name: 'スーパースター当選！次の正解スコア2倍！', fn: () => { state.doubleNext = true; } },
        { ico: '🐢', name: 'ミドリこうら命中！ハズレ選択肢を2個吹っ飛ばした！', fn: () => { eliminateWrongChoices(2); } },
        { ico: '🍄', name: 'ダッシュキノコ当選！残り時間＋20秒！', fn: () => { state.remainingSec += 20; updateTimerUI(); } },
        { ico: '🔴', name: 'パワーカプセル＋2個補給！ゲージが2マス進んだ！', fn: () => { state.gradiusPos = Math.min(6, state.gradiusPos + 2); } }
    ];
    box.style.display = 'flex';
    let ticks = 0;
    const iv = setInterval(() => {
        const tmp = prizes[ticks % prizes.length];
        slotEl.textContent = tmp.ico;
        txtEl.textContent = '🏁 アイテムルーレット回転中...';
        sound.playTone(520 + (ticks % 4) * 90, 0.05, 'square', 0.12);
        ticks++;
        if (ticks >= 7) {
            clearInterval(iv);
            const win = prizes[Math.floor(Math.random() * prizes.length)];
            slotEl.textContent = win.ico;
            txtEl.textContent = `🎉 ${win.name}`;
            win.fn();
            sound.playSuccess();
            updateSfcHud();
        }
    }, 110);
}

function updateTimerUI() {
    const tEl = document.getElementById('hud-timer');
    const barEl = document.getElementById('time-fill');
    if (tEl) {
        tEl.textContent = state.untimed ? `∞ ${formatMMSS(state.elapsedSec)}` : formatMMSS(state.remainingSec);
        tEl.style.color = (!state.untimed && state.remainingSec <= 30) ? '#FF2E93' : '#00F0FF';
    }
    if (barEl) {
        const pct = state.untimed ? 100 : Math.max(0, (state.remainingSec / TIME_LIMIT_SEC) * 100);
        barEl.style.width = `${pct}%`;
    }
}

function renderQuestion() {
    const q = state.queue[state.idx];
    if (!q) {
        finishDrill(false);
        return;
    }
    state.answered = false;
    state.weaponUsedThisQ = false;
    state.traceIdx = 0;

    const mkBox = document.getElementById('mk-roulette-box');
    if (mkBox) mkBox.style.display = 'none';
    const bossPill = document.getElementById('boss-banner-pill');
    if (bossPill) {
        const boss = state.bossId ? BOSS8_DEFS.find(b => b.id === state.bossId) : null;
        bossPill.style.display = boss ? 'inline-block' : 'none';
        if (boss) bossPill.textContent = `${boss.ico} BOSS: ${boss.name}`;
    }
    const optBar = document.getElementById('option-hint-bar');
    if (optBar) {
        if (state.optionActive) showOptionHint(q);
        else optBar.style.display = 'none';
    }

    const qNumEl = document.getElementById('hud-qnum');
    const comboEl = document.getElementById('hud-combo');
    const scoreEl = document.getElementById('hud-score');
    const gPill = document.getElementById('q-genre-pill');
    const tPill = document.getElementById('q-tag-pill');
    const titleEl = document.getElementById('q-title');
    const promptEl = document.getElementById('q-prompt');
    const visualWrap = document.getElementById('q-visual-wrap');
    const codeWrap = document.getElementById('q-code-wrap');
    const codeEl = document.getElementById('q-code');
    const choicesWrap = document.getElementById('choices-wrap');
    const fbBox = document.getElementById('feedback-box');

    if (qNumEl) qNumEl.textContent = `${state.idx + 1} / ${state.queue.length}`;
    if (comboEl) comboEl.textContent = state.combo > 0 ? `${state.combo}🔥` : '0';
    if (scoreEl) scoreEl.textContent = String(state.score);

    const meta = GENRE_META[q.genre] || GENRE_META.calc;
    if (gPill) {
        gPill.textContent = meta.label;
        gPill.style.color = meta.color;
        gPill.style.borderColor = meta.color;
    }
    if (tPill) tPill.textContent = q.tag;
    if (titleEl) titleEl.textContent = `Q${state.idx + 1}. ${q.title}`;
    if (promptEl) promptEl.innerHTML = q.prompt;

    if (visualWrap) {
        if (q.visual) {
            visualWrap.style.display = 'block';
            visualWrap.innerHTML = q.visual;
        } else {
            visualWrap.style.display = 'none';
            visualWrap.innerHTML = '';
        }
    }

    if (codeWrap && codeEl) {
        if (q.code) {
            codeWrap.style.display = 'block';
            const numbered = q.code.split('\n').map((ln, idx) => `${String(idx + 1).padStart(2, '0')} | ${ln}`).join('\n');
            codeEl.textContent = numbered;
        } else {
            codeWrap.style.display = 'none';
        }
    }

    if (fbBox) fbBox.style.display = 'none';

    if (choicesWrap) {
        choicesWrap.innerHTML = '';
        q.opts.forEach((optText, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'choice-btn';
            btn.innerHTML = `<span class="choice-num">${idx + 1}</span><span>${escapeHtml(optText)}</span>`;
            btn.addEventListener('click', () => handleAnswer(idx));
            choicesWrap.appendChild(btn);
        });
    }
    updateSfcHud();
    updateArenaMonsterForQuestion(q);
    startAtbTimer();
    // 5問目にマリオカート風アイテムルーレット発動！
    if (state.idx === 4 && state.queue.length >= 5) {
        triggerMarioKartRoulette();
    }
}

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function handleAnswer(chosenIdx) {
    if (state.answered) return;
    state.answered = true;
    stopAtbTimer();
    const q = state.queue[state.idx];
    const isOk = chosenIdx === q.ans;

    if (state.genreStats[q.genre]) {
        state.genreStats[q.genre].total += 1;
        if (isOk) state.genreStats[q.genre].ok += 1;
    }

    if (isOk) {
        state.correct += 1;
        state.combo += 1;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        if (state.combo > store.bestCombo) store.bestCombo = state.combo;

        const atbBonus = (!state.untimed && state.atbPct > 25) ? 50 : 0;
        let gained = 100 + Math.min(state.combo * 20, 100) + atbBonus;
        if (state.doubleNext) {
            gained *= 2;
            state.doubleNext = false;
        }
        state.score += gained;

        // グラディウスⅢ カプセル送り（1→6→1）
        state.gradiusPos = state.gradiusPos >= 6 ? 1 : state.gradiusPos + 1;
        // 3連続正解ごとに超魔界村の鎧1段階回復！
        if (state.combo > 0 && state.combo % 3 === 0 && state.armorLevel < 3) {
            state.armorLevel += 1;
            showScorePop(`✨ 鎧復活! +${gained}`, '#A3E635');
        } else {
            showScorePop(atbBonus ? `⚡JUST ATB +${gained}` : `+${gained} pt`, '#FACC15');
        }

        if (!store.mastered.includes(q.id)) store.mastered.push(q.id);
        store.wrongPool = store.wrongPool.filter(id => id !== q.id);
        sound.playSuccess();
        triggerArenaHit(true, gained, false);
    } else {
        if (state.shieldActive) {
            state.shieldActive = false;
            showScorePop('🛡️ SHIELDで防御!', '#38BDF8');
            sound.playAlert();
            triggerArenaHit(false, 0, true);
        } else {
            state.combo = 0;
            if (state.armorLevel > 1) state.armorLevel -= 1;
            showScorePop(state.armorLevel === 1 ? '🩳 鎧が吹き飛んだ!!' : '💥 鎧ダメージ!', '#FF2E93');
            sound.playHarisen();
            triggerArenaHit(false, 0, false);
        }
        state.mistakes.push({ q, chosenText: q.opts[chosenIdx], correctText: q.opts[q.ans] });
        if (!store.wrongPool.includes(q.id)) store.wrongPool.push(q.id);
    }
    saveStore();
    updateSfcHud();

    const comboEl = document.getElementById('hud-combo');
    const scoreEl = document.getElementById('hud-score');
    if (comboEl) comboEl.textContent = state.combo > 0 ? `${state.combo}🔥` : '0';
    if (scoreEl) scoreEl.textContent = String(state.score);

    const btns = document.querySelectorAll('#choices-wrap .choice-btn');
    btns.forEach((btn, idx) => {
        btn.disabled = true;
        if (idx === q.ans) btn.classList.add('is-correct');
        else if (idx === chosenIdx) btn.classList.add('is-wrong');
    });

    const fbBox = document.getElementById('feedback-box');
    const fbHead = document.getElementById('fb-head');
    const fbFormula = document.getElementById('fb-formula');
    const fbExp = document.getElementById('fb-exp');
    const traceWrap = document.getElementById('fb-trace-wrap');
    const nextBtn = document.getElementById('btn-next-q');

    if (fbHead) {
        const comboMsg = state.combo >= 5 ? `（${state.combo} COMBO FEVER!!）` : (state.combo >= 3 ? `（${state.combo} COMBO!）` : '');
        fbHead.textContent = isOk ? `✅ 正解！秒殺だぞ！${comboMsg}` : '❌ ひっかかった！今ここで潰しておこう！';
        fbHead.style.color = isOk ? '#A3E635' : '#FF2E93';
    }
    if (fbFormula) fbFormula.textContent = `⚡ 必出公式：${q.formula}`;
    if (fbExp) fbExp.innerHTML = q.exp;

    if (traceWrap) {
        if (q.traceSteps && q.traceSteps.length) {
            traceWrap.style.display = 'block';
            state.traceIdx = 0;
            renderMiniTrace(q);
        } else {
            traceWrap.style.display = 'none';
        }
    }

    if (nextBtn) {
        nextBtn.textContent = state.idx + 1 >= state.queue.length ? '🏆 結果＆必勝お守りを見る！' : '▶ 次のノックへ！';
    }
    if (fbBox) fbBox.style.display = 'block';
}

function renderMiniTrace(q) {
    const body = document.getElementById('fb-trace-body');
    const btn = document.getElementById('btn-trace-next');
    if (!body || !q.traceSteps) return;
    body.innerHTML = q.traceSteps.map((st, idx) => {
        const cls = idx === state.traceIdx ? 'mini-trace-row active-step' : 'mini-trace-row';
        return `<div class="${cls}"><span class="mono" style="color:#FACC15;">Step ${st.step}</span><div><strong class="mono" style="color:#00F0FF;">${escapeHtml(st.vars)}</strong><br><span style="color:#CBD5E1;">${escapeHtml(st.note)}</span></div></div>`;
    }).join('');
    if (btn) {
        btn.textContent = state.traceIdx + 1 >= q.traceSteps.length ? '↺ 最初から' : '▶ 次ステップ';
    }
}

function stepMiniTrace() {
    sound.playClick();
    const q = state.queue[state.idx];
    if (!q || !q.traceSteps) return;
    state.traceIdx = (state.traceIdx + 1) % q.traceSteps.length;
    renderMiniTrace(q);
}

function nextQuestion() {
    sound.playClick();
    state.idx += 1;
    if (state.idx >= state.queue.length) {
        finishDrill(false);
    } else {
        renderQuestion();
    }
}

function finishDrill(timedOut) {
    stopTimer();
    stopAtbTimer();
    stopSenbonBgm();
    store.runs += 1;

    let bossClearMsg = '';
    if (state.bossId && state.correct >= Math.ceil((state.queue.length || 1) * 0.7)) {
        const b = BOSS8_DEFS.find(x => x.id === state.bossId);
        if (b) {
            if (!store.clearedBosses) store.clearedBosses = [];
            if (!store.clearedBosses.includes(b.id)) store.clearedBosses.push(b.id);
            bossClearMsg = ` 🤖 WEAPON GET!!「${b.weapon}」を奪取したぞ！`;
        }
    }
    saveStore();
    sound.playFanfare();

    const total = state.queue.length || 10;
    const rate = state.correct / total;
    let rank = 'C まだ寝るな';
    let comment = '「ミスした問題を1回リベンジすれば本番＋10点確定だぞ…あと3分だけ頑張ろ…」';
    if (rate === 1 && !timedOut) {
        rank = 'SSS 電脳千本ノック神';
        comment = '「全問ノーミス完走…本番の罠も全部見抜いたし、今すぐコタツで14時間爆睡してよし！」';
    } else if (rate >= 0.8) {
        rank = 'S 共通テスト合格圏';
        comment = '「8割超えナイス！お守り画像を保存して、本番の朝に電車で10秒だけ見返そうな…」';
    } else if (rate >= 0.6) {
        rank = 'A あと一歩で覚醒';
        comment = '「いい線いってるぞ！下の『ミス問だけ即リベンジ』を回せば一気にSランクだ…」';
    } else if (rate >= 0.4) {
        rank = 'B 伸びしろの塊';
        comment = '「今ここで罠を踏んだのが大勝利！本番で踏まなければ実質満点だぞ…」';
    }
    state.lastRank = rank;

    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('res-rank-badge', timedOut ? `⏱ TIME UP // ${rank}` : `🏆 ${rank}`);
    setTxt('res-correct', String(state.correct));
    setTxt('res-total', String(total));
    setTxt('res-time', formatMMSS(state.elapsedSec));
    setTxt('res-max-combo', String(state.maxCombo));
    setTxt('res-comment', comment + bossClearMsg);

    const barsWrap = document.getElementById('res-genre-bars');
    if (barsWrap) {
        barsWrap.innerHTML = Object.keys(GENRE_META).map(key => {
            const st = state.genreStats[key];
            if (!st || st.total === 0) return '';
            const pct = Math.round((st.ok / st.total) * 100);
            return `
                <div class="gbar-row">
                    <div class="gbar-head">
                        <span>${GENRE_META[key].label}</span>
                        <span class="mono">${st.ok} / ${st.total} (${pct}%)</span>
                    </div>
                    <div class="gbar-track"><div class="gbar-fill" style="width:${pct}%;"></div></div>
                </div>
            `;
        }).join('');
    }

    const revBtn = document.getElementById('btn-res-revenge');
    const misWrap = document.getElementById('res-mistakes-wrap');
    if (revBtn) revBtn.style.display = state.mistakes.length > 0 ? 'inline-block' : 'none';
    if (misWrap) {
        if (state.mistakes.length > 0) {
            misWrap.style.display = 'block';
            misWrap.innerHTML = `
                <div style="font-weight:900; color:#FF2E93; margin-bottom:6px;">📝 今回の落とし穴リスト（${state.mistakes.length}問）</div>
                ${state.mistakes.map(m => `
                    <div class="mistake-item">
                        <strong>${escapeHtml(m.q.title)}</strong><br>
                        <span style="color:#FDA4AF;">あなたの解答: ${escapeHtml(m.chosenText)}</span> ／
                        <span style="color:#A3E635;">正解: ${escapeHtml(m.correctText)}</span><br>
                        <span style="color:#FDE047;">⚡ ${escapeHtml(m.q.formula)}</span>
                    </div>
                `).join('')}
            `;
        } else {
            misWrap.style.display = 'none';
        }
    }

    // 上位バッジ計算
    const badges = [];
    const earnedNoMiss = state.correct === total && !timedOut;
    const earnedSpeed = !state.untimed && !timedOut && state.correct >= Math.ceil(total * 0.8);
    const earnedMaster = store.mastered.length >= 30;
    if (earnedNoMiss) badges.push('★');
    if (earnedSpeed) badges.push('⚡');
    if (earnedMaster) badges.push('👑');

    LegoUI.mountPasscodeBox('passcode-slot', BASE_PASSCODE, sound, {
        badges,
        badgeDefs: [
            { icon: '★', label: 'ノーミス満点', earned: earnedNoMiss },
            { icon: '⚡', label: '3分以内8割突破', earned: earnedSpeed },
            { icon: '👑', label: '通算30問制覇', earned: earnedMaster }
        ]
    });

    showScreen('screen-result');
}

function startSessionMistakeRevenge() {
    if (!state.mistakes.length) return;
    const list = state.mistakes.map(m => SENBON_QUESTIONS.find(q => q.id === m.q.id)).filter(Boolean);
    startDrill('wrong', list);
}

function retrySameMode() {
    startDrill(state.mode);
}

function quitToTitle() {
    stopTimer();
    stopAtbTimer();
    stopSenbonBgm();
    goTitle();
}

function goTitle() {
    sound.playClick();
    stopTimer();
    stopAtbTimer();
    stopSenbonBgm();
    updateTitleStats();
    showScreen('screen-title');
}

function toggleAudio() {
    const btn = document.getElementById('btn-audio');
    sound.toggleMute(btn, 'main');
    if (sound.muted) stopSenbonBgm();
}

// ==================== ⚔️ 案2：つみべんRPGバトルアリーナ ＋ 16-bit決戦BGM ====================
const ARENA_PAL = {
    K: '#0D0E12', W: '#FFFFFF', A: '#FACC15', O: '#FB923C',
    R: '#EF4444', P: '#EC4899', C: '#06B6D4', V: '#7C3AED'
};

const ARENA_SPRITES = {
    child_penguin: [
        ['....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', '.KKKWWWWWWWWKKK.', 'KK.KWWCCCCWWK.KK', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '....KK....KK....', '...AAA....AAA...', '................', '................'],
        ['.............C..', '....KKKKKKKK....', '...KKKKKKKKKK...', '..KKKKWWWWKKKK..', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', 'KK.KWWCCCCWWK.KK', '...KWWCCCCWWK...', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '...AAA....AAA...', '................', '................', '................']
    ],
    ult_penguin: [
        ['....A..AA..A....', '....AAAAAAAA....', '...KKKKKKKKKK...', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', '.KKKKKAAAAKKKKK.', 'CC.KWWCCCCWWK.CC', 'C..KWWCAAAWWK..C', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '...KKKK..KKKK...', '..AAAA....AAAA..', '................', '................', '................'],
        ['...A..AAAA..A...', '....AAAAAAAA....', '...KKKKKKKKKK...', '..KWWWWKKWWWWK..', '.KWKWWKWWKWWKWK.', '.KKWWWWAAWWWWKK.', 'CC.KKKAAAAKKK.CC', 'C..KWWCCCCWWK..C', '...KWWCAAAWWK...', '...KWWCCCCWWK...', '...KWWWWWWWWK...', '..AAAA....AAAA..', '................', '................', '................', '................']
    ],
    ult_god: [
        ['..AA.AAAAAA.AA..', '.A..AAAAAAAA..A.', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', '.KWWWWWPPWWWWWK.', 'PP.KKAAAAAAKK.AA', 'PP.KKAWWWWAKK.AA', '.P.KKAAAAAAKK.A.', '...KKKKKKKKKK...', '...KKKK..KKKK...', '..AAAA....AAAA..', '................', '................', '................'],
        ['.AA..AAAAAA..AA.', '..A.AAAAAAAA.A..', '...KKKKKKKKKK...', '..KWWKKKKKKWWK..', '.KWWKWWKKWWKWWK.', '.KWWWWWWWWWWWWK.', 'PP.KWWWPPWWWK.AA', 'PP.KKAAAAAAKK.AA', '...KKAWWWWAKK...', '...KKAAAAAAKK...', '...KKKKKKKKKK...', '..AAAA....AAAA..', '................', '................', '................', '................']
    ],
    child_banana: [
        ['......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '....KAAKKAAK....', '..KKKAAAAAAKKK..', '.KAAKAAAAAAKAAK.', '.KAA.KAAAAK.AAK.', '.....KAAAAK.....', '.....KAAKAK.....', '.....KK..KK.....', '................', '................'],
        ['................', '......KKKK......', '.....KAAAAK.....', '....KPPPPPPK....', '....KAAAAAAK....', '....KWWAAWWK....', '....KWKAAKWK....', '....KAAAAAAK....', '.KKKKAAKKAAKKKK.', 'KAAAKAAAAAAKAAAK', '.....KAAAAK.....', '.....KAAAAK.....', '....KK....KK....', '................', '................', '................']
    ],
    child_shiba: [
        ['..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '..KAAAAAAAAAAK..', '..KAAK....KAAK..', '..KKK......KKK..', '................', '................', '................'],
        ['................', '..KK........KK..', '.KAAK......KAAK.', '.KAAKKKKKKKKAAK.', '.KAAAAAAAAAAAAK.', 'KAAWWAAAAAAWWAAK', 'KAAWKAAAAAAKWAAK', 'KAAAAWWKKWWAAAAK', 'KAAAAWWWWWWAAAAK', '.KPPKKKKKKKKPPK.', '..KAAWWWWWWAAK..', '.KAAK......KAAK.', '.KKK........KKK.', '................', '................', '................']
    ],
    baby_onigiri: [
        ['................', '................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................'],
        ['................', '.......KK.......', '......KWWK......', '.....KWWWWK.....', '....KWWWWWWK....', '...KWWKWWKWWK...', '..KWWWWWWWWWWK..', '..KWWWWKKWWWWK..', '.KWWKKKKKKKKWWK.', '.KWWKKKKKKKKWWK.', '.KKKKKKKKKKKKKK.', '..KKKKKKKKKKKK..', '................', '................', '................', '................']
    ],
    adult_tako: [
        ['...........AA...', '..........AA....', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................'],
        ['............AA..', '...........AA...', '....KKKKKKKK....', '...KPPPPPPPPK...', '..KPPPPPPPPPPK..', '.KPPPPPPPPPPPPK.', '.KAAWWAAAAWWAAK.', '.KAAWKAAAAKWAAK.', '.KAAAAAAAAAAAAK.', '.KAAAAAKKAAAAAK.', '..KAAAAAAAAAAK..', '...KAAAAAAAAK...', '....KKKKKKKK....', '................', '................', '................']
    ],
    char_mushroom: [
        ['....KKKKKKKK....', '..KKAAAAAAAAKK..', '.KAAAWWAAWWAAAK.', 'KAAAAAAAAAAAAAAK', 'KAAAAAAAAAAAAAAK', 'KKKKKKKKKKKKKKKK', '....KWWWWWWK....', '....KWWKKWWK....', '....KWKWWKWK....', '....KWWWWWWK....', '....KWWKKWWK....', '.....KK..KK.....', '................', '................', '................', '................'],
        ['..KKAAAAAAAAKK..', '.KAAAWWAAWWAAAK.', 'KAAAAAAAAAAAAAAK', 'KAAAAAAAAAAAAAAK', 'KKKKKKKKKKKKKKKK', '....KWWWWWWK....', '....KWWKKWWK....', '....KWKWWKWK....', '....KWWWWWWK....', '....KWWKKWWK....', '.....KK..KK.....', '................', '................', '................', '................', '................']
    ],
    char_slyphone: [
        ['...KKKKKKKKKK...', '...KCCCCCCCCK...', '...KCWWCCWWCK...', '...KCWKCCKWCK...', '...KCCPPPPCCK...', '...KCCCCCCCCK...', '..KKPPPPPPPPKK..', '.KPPPPPPPPPPPPK.', '.KPPCCCCCCCCPPK.', '.KPPPPPPPPPPPPK.', '..KPPKPPPPKPPK..', '...KK.KKKK.KK...', '................', '................', '................', '................'],
        ['...KCCCCCCCCK...', '...KCWWCCWWCK...', '...KCWKCCKWCK...', '...KCCPPPPCCK...', '...KCCCCCCCCK...', '..KKPPPPPPPPKK..', '.KPPPPPPPPPPPPK.', '.KPPCCCCCCCCPPK.', '.KPPPPPPPPPPPPK.', '..KPPKPPPPKPPK..', '...KK.KKKK.KK...', '................', '................', '................', '................', '................']
    ],
    adult_dark_ram: [
        ['....KKKKKKKK....', '..KKKKKKKKKKKK..', '.KKKKKWWWWWKKKK.', 'KKWKKWKKKKKWKKK.', 'KKKKKWKKWWKWKKKK', '.KKKKKKKWWKKKKKK', '..KKKKKKKKKKKKKK', '...KKKKKKKKKKKKK', '...KKKAAAAKKKKKK', '...KKKAWWAKKKKK.', '....KKK....KKK..', '....KKK....KKK..', '....KK......KK..', '................', '................', '................'],
        ['...........C....', '....KKKKKKKK....', '..KKKKKKKKKKKK..', '.KKKKKWWWWWKKKK.', 'KKWKKWKKKKKWKKK.', 'KKKKKWKKWWKWKKKK', '.KKKKKKKWWKKKKKK', '..KKKKKKKKKKKKKK', '...KKKAAAAKKKKKK', '...KKKAWWAKKKKK.', '...KKK......KKK.', '...KK........KK.', '................', '................', '................', '................']
    ]
};

const ARENA_ALLIES = [
    { key: 'child_penguin', name: 'チルペンギン' },
    { key: 'child_banana', name: 'ボクバナナ' },
    { key: 'child_shiba', name: '拒否柴' },
    { key: 'baby_onigiri', name: '虚無おにぎり' }
];

let arenaCurrentEnemyKey = 'adult_tako';
let arenaEqRafId = null;

function drawArenaPixel(canvasId, spriteKey, frame, auraColor) {
    const cv = document.getElementById(canvasId);
    if (!cv) return;
    const frames = ARENA_SPRITES[spriteKey] || ARENA_SPRITES.child_penguin;
    const rows = frames[frame % frames.length];
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const s = Math.max(1, Math.floor(Math.min(w, h) / 18));
    const ox = Math.floor((w - 16 * s) / 2);
    const oy = Math.floor((h - 16 * s) / 2) + ((frame % 2 === 0) ? -1 : 1);
    if (auraColor) {
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
        ctx.fill();
    }
    for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
            const ch = rows[r][c];
            if (ch === '.') continue;
            ctx.fillStyle = ARENA_PAL[ch] || '#0D0E12';
            ctx.fillRect(ox + c * s, oy + r * s, s, s);
        }
    }
}

function renderArenaSprites() {
    const ally = ARENA_ALLIES[state.arenaAllyIdx % ARENA_ALLIES.length];
    let allyKey = ally.key;
    let lvTxt = 'Lv.1 見習い';
    let aura = null;
    if (state.combo >= 8) {
        allyKey = 'ult_god';
        lvTxt = 'MAX 虚無神';
        aura = 'rgba(250, 204, 21, 0.34)';
    } else if (state.combo >= 5) {
        if (ally.key === 'child_penguin') allyKey = 'ult_penguin';
        lvTxt = 'Lv.3 覚醒';
        aura = 'rgba(16, 185, 129, 0.28)';
    } else if (state.combo >= 3) {
        lvTxt = 'Lv.2 集中';
        aura = 'rgba(56, 189, 248, 0.25)';
    }
    const aName = document.getElementById('arena-ally-name');
    const aLv = document.getElementById('arena-ally-lv');
    if (aName) aName.textContent = ally.name;
    if (aLv) aLv.textContent = lvTxt;

    drawArenaPixel('arena-ally-cv', allyKey, state.arenaTick, aura);
    drawArenaPixel('arena-enemy-cv', arenaCurrentEnemyKey, state.arenaTick, 'rgba(244, 63, 94, 0.16)');
}

function cycleArenaAlly() {
    sound.playClick();
    state.arenaAllyIdx = (state.arenaAllyIdx + 1) % ARENA_ALLIES.length;
    const ally = ARENA_ALLIES[state.arenaAllyIdx];
    const log = document.getElementById('arena-log');
    if (log) log.textContent = `👾 相棒を「${ally.name}」に交代した！`;
    renderArenaSprites();
}

function updateArenaMonsterForQuestion(q) {
    if (!q) return;
    let enemyName = 'バイナリ大ダコ';
    let enemyKey = 'adult_tako';
    if (state.bossId) {
        const boss = BOSS8_DEFS.find(b => b.id === state.bossId);
        enemyName = boss ? boss.name : '8大ボス';
        enemyKey = 'adult_dark_ram';
    } else if (q.genre === 'dncl') {
        enemyName = '無限ループ茸';
        enemyKey = 'char_mushroom';
    } else if (q.genre === 'trap') {
        enemyName = 'スワイプ怪人';
        enemyKey = 'char_slyphone';
    }
    arenaCurrentEnemyKey = enemyKey;
    const eNameEl = document.getElementById('arena-enemy-name');
    const hpEl = document.getElementById('arena-enemy-hp');
    const log = document.getElementById('arena-log');
    if (eNameEl) eNameEl.textContent = enemyName;
    if (hpEl) hpEl.style.width = `${Math.max(0, state.arenaEnemyHp)}%`;
    if (log) log.textContent = `⚔️ ${enemyName} が立ちはだかった！（HP ${state.arenaEnemyHp}%）`;
    renderArenaSprites();
}

function triggerArenaHit(isOk, gained, shielded) {
    const allyBtn = document.getElementById('btn-arena-ally');
    const enemyBox = document.getElementById('arena-enemy-box');
    const hpEl = document.getElementById('arena-enemy-hp');
    const log = document.getElementById('arena-log');
    if (isOk) {
        const dmg = 34 + Math.min(26, state.combo * 4);
        state.arenaEnemyHp = Math.max(0, state.arenaEnemyHp - dmg);
        if (allyBtn) {
            allyBtn.classList.add('lunge');
            setTimeout(() => allyBtn.classList.remove('lunge'), 220);
        }
        if (enemyBox) {
            enemyBox.classList.add('hit');
            setTimeout(() => enemyBox.classList.remove('hit'), 260);
        }
        if (state.arenaEnemyHp <= 0) {
            if (log) log.textContent = `🏆 撃破！+${gained}pt！（次の強敵が出現準備中）`;
            state.arenaEnemyHp = 100;
        } else if (log) {
            log.textContent = `⚡ CRITICAL HIT! ${dmg}ダメージ！（+${gained}pt）`;
        }
    } else {
        if (allyBtn) {
            allyBtn.classList.add('hurt');
            setTimeout(() => allyBtn.classList.remove('hurt'), 260);
        }
        if (log) {
            log.textContent = shielded ? '🛡️ SHIELDでノーダメージ防御！' : '💥 痛恨のミス！次の一撃で巻き返そう！';
        }
    }
    if (hpEl) hpEl.style.width = `${Math.max(0, state.arenaEnemyHp)}%`;
    renderArenaSprites();
}

function syncSenbonBgmDeck() {
    const bgm = window.WorldMapBgmExt;
    const bgmBtn = document.getElementById('btn-arena-bgm');
    const bitBtn = document.getElementById('btn-arena-bit');
    const trkBtn = document.getElementById('btn-arena-track');
    const isOn = Boolean(bgm && bgm.on);
    const mode = bgm ? bgm.mode : '16bit';
    if (bgmBtn) {
        bgmBtn.classList.toggle('on', isOn);
        bgmBtn.textContent = isOn ? '🎵 決戦BGM: ON' : '🎵 決戦BGM: OFF';
    }
    if (bitBtn) {
        bitBtn.textContent = mode === '16bit' ? '🎛️ 16-bit' : '🎛️ 8-bit';
    }
    if (trkBtn) {
        trkBtn.textContent = `⏭ W${state.arenaBgmTrack}`;
    }
}

function toggleSenbonBgm() {
    const bgm = window.WorldMapBgmExt;
    if (!bgm) return;
    if (bgm.on) {
        bgm.stop();
    } else {
        if (sound.muted) {
            const aBtn = document.getElementById('btn-audio');
            sound.toggleMute(aBtn, 'main');
        }
        bgm.start(state.arenaBgmTrack);
    }
    syncSenbonBgmDeck();
}

function toggleSenbonBgmBit() {
    const bgm = window.WorldMapBgmExt;
    if (!bgm) return;
    bgm.toggleMode();
    syncSenbonBgmDeck();
}

function cycleSenbonBgmTrack() {
    const bgm = window.WorldMapBgmExt;
    state.arenaBgmTrack = (state.arenaBgmTrack % 6) + 1;
    if (bgm) {
        bgm.setWorld(state.arenaBgmTrack);
    }
    syncSenbonBgmDeck();
}

function stopSenbonBgm() {
    const bgm = window.WorldMapBgmExt;
    if (bgm && bgm.on) {
        bgm.stop();
        syncSenbonBgmDeck();
    }
}

function startArenaVisualLoop() {
    if (arenaEqRafId) return;
    setInterval(() => {
        const play = document.getElementById('screen-play');
        if (play && play.classList.contains('active')) {
            state.arenaTick = (state.arenaTick + 1) % 2;
            renderArenaSprites();
        }
    }, 520);

    const drawEq = () => {
        const cv = document.getElementById('arena-eq-cv');
        const bgm = window.WorldMapBgmExt;
        if (cv) {
            const ctx = cv.getContext('2d');
            if (ctx) {
                ctx.clearRect(0, 0, cv.width, cv.height);
                const spec = (bgm && typeof bgm.getSpectrum8 === 'function')
                    ? bgm.getSpectrum8()
                    : [0, 0, 0, 0, 0, 0, 0, 0];
                const bw = 6, gap = 2;
                for (let i = 0; i < 8; i++) {
                    const v = Math.max(0.12, Math.min(1, spec[i] || 0));
                    const bh = Math.round(v * (cv.height - 2));
                    ctx.fillStyle = (bgm && bgm.on) ? (i % 2 ? '#38BDF8' : '#FACC15') : '#334155';
                    ctx.fillRect(1 + i * (bw + gap), cv.height - 1 - bh, bw, bh);
                }
            }
        }
        arenaEqRafId = window.requestAnimationFrame(drawEq);
    };
    arenaEqRafId = window.requestAnimationFrame(drawEq);
}

// ==================== 🧮 情報I専用サイバー電卓（eval不使用・安全パーサ） ====================
let calcOpen = true;
let calcExpr = '';
let calcJustEvaluated = false;
let calcHistory = [];

function toggleCalcPanel(forceState, silent = false) {
    if (!silent) sound.playClick();
    calcOpen = typeof forceState === 'boolean' ? forceState : !calcOpen;
    const layout = document.getElementById('play-layout');
    const btn = document.getElementById('btn-calc-toggle');
    if (layout) layout.classList.toggle('calc-hidden', !calcOpen);
    if (btn) {
        btn.textContent = calcOpen ? '🧮 電卓 ON' : '🧮 電卓 OFF';
        btn.classList.toggle('is-calc-on', calcOpen);
    }
}

function formatCalcDisplay(str) {
    return str.replace(/\*/g, '×').replace(/\//g, '÷') || '0';
}

function formatCalcNum(n) {
    if (!Number.isFinite(n)) return 'エラー';
    const clean = Number(n.toPrecision(12));
    return String(clean);
}

// 安全な再帰下降数式パーサ（+, -, *, /, %, ^, 括弧対応）
function safeEvalMath(rawExpr) {
    const tokens = [];
    let i = 0;
    const s = String(rawExpr).replace(/\s+/g, '');
    while (i < s.length) {
        const ch = s[i];
        if ((ch >= '0' && ch <= '9') || ch === '.') {
            let num = '';
            let dotCount = 0;
            while (i < s.length && ((s[i] >= '0' && s[i] <= '9') || s[i] === '.')) {
                if (s[i] === '.') dotCount++;
                if (dotCount > 1) return NaN;
                num += s[i++];
            }
            tokens.push({ type: 'num', val: parseFloat(num) });
        } else if ('+-*/%^()'.includes(ch)) {
            tokens.push({ type: 'op', val: ch });
            i++;
        } else {
            return NaN;
        }
    }
    if (!tokens.length) return 0;

    let pos = 0;
    const peek = () => tokens[pos];
    const eat = () => tokens[pos++];

    function parseAdd() {
        let left = parseMul();
        while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
            const op = eat().val;
            const right = parseMul();
            left = op === '+' ? left + right : left - right;
        }
        return left;
    }

    function parseMul() {
        let left = parsePow();
        while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/' || peek().val === '%')) {
            const op = eat().val;
            const right = parsePow();
            if (op === '*') left *= right;
            else if (op === '/') {
                if (right === 0) return NaN;
                left /= right;
            } else {
                if (right === 0) return NaN;
                left %= right;
            }
        }
        return left;
    }

    function parsePow() {
        let base = parseUnary();
        if (peek() && peek().type === 'op' && peek().val === '^') {
            eat();
            const exp = parsePow();
            base = Math.pow(base, exp);
        }
        return base;
    }

    function parseUnary() {
        if (peek() && peek().type === 'op' && peek().val === '-') {
            eat();
            return -parseUnary();
        }
        if (peek() && peek().type === 'op' && peek().val === '+') {
            eat();
            return parseUnary();
        }
        return parsePrimary();
    }

    function parsePrimary() {
        const tk = peek();
        if (!tk) return NaN;
        if (tk.type === 'num') {
            eat();
            return tk.val;
        }
        if (tk.type === 'op' && tk.val === '(') {
            eat();
            const val = parseAdd();
            if (!peek() || peek().val !== ')') return NaN;
            eat();
            return val;
        }
        return NaN;
    }

    const result = parseAdd();
    if (pos !== tokens.length) return NaN;
    return result;
}

function updateCalcScreen(previewVal = null) {
    const exprEl = document.getElementById('calc-expr');
    const resEl = document.getElementById('calc-res');
    if (exprEl) exprEl.textContent = formatCalcDisplay(calcExpr);
    if (resEl) {
        if (previewVal !== null) {
            resEl.textContent = previewVal;
        } else if (!calcExpr) {
            resEl.textContent = '0';
        } else {
            const v = safeEvalMath(calcExpr);
            resEl.textContent = Number.isFinite(v) ? `= ${formatCalcNum(v)}` : '...';
        }
    }
}

function calcInput(token) {
    sound.playClick();
    const isOpStart = ['+', '-', '*', '/', '%', '^'].includes(token[0]);
    if (calcJustEvaluated) {
        if (!isOpStart) calcExpr = '';
        calcJustEvaluated = false;
    }
    calcExpr += token;
    updateCalcScreen();
}

function calcShortcut(suffix) {
    sound.playClick();
    if (!calcExpr) return;
    calcJustEvaluated = false;
    calcExpr = `(${calcExpr})${suffix}`;
    calcEval();
}

function calcClear() {
    sound.playClick();
    calcExpr = '';
    calcJustEvaluated = false;
    updateCalcScreen('0');
}

function calcBackspace() {
    sound.playClick();
    calcJustEvaluated = false;
    calcExpr = calcExpr.slice(0, -1);
    updateCalcScreen();
}

function calcEval() {
    sound.playLightOn();
    if (!calcExpr) return;
    const raw = calcExpr;
    const val = safeEvalMath(raw);
    const formatted = formatCalcNum(val);
    if (formatted === 'エラー') {
        updateCalcScreen('エラー');
        calcJustEvaluated = true;
        return;
    }
    calcHistory.unshift({ expr: formatCalcDisplay(raw), result: formatted });
    if (calcHistory.length > 3) calcHistory.pop();
    renderCalcHistory();

    calcExpr = formatted;
    calcJustEvaluated = true;
    const exprEl = document.getElementById('calc-expr');
    const resEl = document.getElementById('calc-res');
    if (exprEl) exprEl.textContent = `${formatCalcDisplay(raw)} =`;
    if (resEl) resEl.textContent = formatted;
}

function renderCalcHistory() {
    const wrap = document.getElementById('calc-hist');
    if (!wrap) return;
    if (!calcHistory.length) {
        wrap.innerHTML = '<span class="calc-hist-empty">まだ計算履歴はありません</span>';
        return;
    }
    wrap.innerHTML = '';
    calcHistory.forEach(item => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'calc-hist-item';
        b.textContent = `${item.expr} = ${item.result}`;
        b.addEventListener('click', () => {
            sound.playClick();
            calcExpr = item.result;
            calcJustEvaluated = false;
            updateCalcScreen(item.result);
        });
        wrap.appendChild(b);
    });
}

// ==================== ⛩️ 9:16 必勝お守りPNG Canvas描画 ====================
function openOmamoriModal() {
    sound.playSuccess();
    const modal = document.getElementById('modal-omamori');
    if (modal) modal.classList.add('active');
    drawOmamoriCanvas();
}

function closeOmamoriModal(e) {
    if (e && e.target !== e.currentTarget) return;
    sound.playClick();
    const modal = document.getElementById('modal-omamori');
    if (modal) modal.classList.remove('active');
}

function drawOmamoriCanvas() {
    const canvas = document.getElementById('canvas-omamori');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const paint = (imgObj = null) => {
        // 深い夜空×和モダンネオン背景
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#090A1A');
        bg.addColorStop(0.5, '#1B0D2E');
        bg.addColorStop(1, '#081828');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // 格子ライン
        ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

        // お守り外枠（六角形上辺風）
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(140, 56);
        ctx.lineTo(W - 140, 56);
        ctx.lineTo(W - 44, 170);
        ctx.lineTo(W - 44, H - 56);
        ctx.lineTo(44, H - 56);
        ctx.lineTo(44, 170);
        ctx.closePath();
        ctx.fillStyle = 'rgba(19, 27, 51, 0.92)';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#FACC15';
        ctx.stroke();
        ctx.restore();

        // 結び紐リボン
        ctx.strokeStyle = '#FF2E93';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.arc(W / 2, 110, 24, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(W / 2 - 70, 134);
        ctx.lineTo(W / 2 + 70, 134);
        ctx.stroke();

        // 上部見出し
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FACC15';
        ctx.font = '900 34px "M PLUS Rounded 1c", sans-serif';
        ctx.fillText('⛩️ 共通テスト「情報Ⅰ」必勝御守', W / 2, 200);

        // バナー画像埋め込み
        if (imgObj) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(86, 224, W - 172, 308);
            ctx.clip();
            ctx.drawImage(imgObj, 86, 224, W - 172, 308);
            ctx.restore();
            ctx.strokeStyle = '#00F0FF';
            ctx.lineWidth = 4;
            ctx.strokeRect(86, 224, W - 172, 308);
        }

        // スコア帯
        ctx.fillStyle = '#FF2E93';
        ctx.fillRect(86, 554, W - 172, 64);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '900 28px "M PLUS Rounded 1c", sans-serif';
        ctx.fillText(`${state.lastRank}  (${state.correct}/${state.queue.length || 10}問)`, W / 2, 597);

        // 必勝3大鉄則（ミスがあればミス公式を優先搭載！）
        ctx.textAlign = 'left';
        ctx.fillStyle = '#00F0FF';
        ctx.font = '900 26px "M PLUS Rounded 1c", sans-serif';
        ctx.fillText('⚡ 本番5分前・絶対に落とすな3大鉄則', 86, 672);

        const tips = [];
        state.mistakes.slice(0, 3).forEach(m => tips.push({ h: `【要注意】${m.q.tag}`, b: m.q.formula }));
        const defaults = [
            { h: '① ビットとバイト・面積の罠', b: '1B = 8bit（÷8忘れ厳禁）／ 縦横1/2 → 面積 1/4倍' },
            { h: '② DNCL 添字＆鍵の取り違え', b: '配列は0始まりか即確認 ／ 暗号=受信者公開鍵・署名=送信者秘密鍵' },
            { h: '③ データ分析・相関≠因果', b: '擬似相関（第3の要因）に注意 ／ 外れ値に強いのは中央値' }
        ];
        while (tips.length < 3) tips.push(defaults[tips.length]);

        let y = 700;
        tips.forEach(tp => {
            ctx.fillStyle = 'rgba(0, 240, 255, 0.1)';
            ctx.fillRect(86, y, W - 172, 118);
            ctx.strokeStyle = 'rgba(0, 240, 255, 0.55)';
            ctx.lineWidth = 2;
            ctx.strokeRect(86, y, W - 172, 118);

            ctx.fillStyle = '#FACC15';
            ctx.font = '900 22px "M PLUS Rounded 1c", sans-serif';
            ctx.fillText(tp.h, 106, y + 36);

            ctx.fillStyle = '#F8FAFC';
            ctx.font = '700 20px "M PLUS Rounded 1c", sans-serif';
            wrapLines(ctx, tp.b, W - 212).slice(0, 2).forEach((ln, li) => {
                ctx.fillText(ln, 106, y + 72 + li * 28);
            });
            y += 136;
        });

        // 通算実績＆合言葉フッター
        ctx.textAlign = 'center';
        ctx.fillStyle = '#A3E635';
        ctx.font = '900 24px "JetBrains Mono", monospace';
        ctx.fillText(`TOTAL MASTERED: ${store.mastered.length}/${SENBON_QUESTIONS.length}  |  BEST COMBO: ${store.bestCombo}`, W / 2, 1144);

        ctx.fillStyle = '#94A3B8';
        ctx.font = '700 20px "M PLUS Rounded 1c", sans-serif';
        ctx.fillText('落ち着いて問題文の単位と添字を読めば絶対勝てる！', W / 2, 1188);
    };

    const img = new Image();
    img.onload = () => paint(img);
    img.onerror = () => paint(null);
    img.src = './clear_knock.jpg';
}

function wrapLines(ctx, text, maxW) {
    const lines = [];
    let cur = '';
    for (const ch of String(text)) {
        if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
            lines.push(cur);
            cur = ch;
        } else {
            cur += ch;
        }
    }
    if (cur) lines.push(cur);
    return lines;
}

function downloadOmamoriPng() {
    sound.playSuccess();
    const canvas = document.getElementById('canvas-omamori');
    if (!canvas) return;
    try {
        const a = document.createElement('a');
        a.download = 'joho1_senbon_omamori_9x16.png';
        a.href = canvas.toDataURL('image/png');
        a.click();
        const toast = document.getElementById('omamori-toast');
        if (toast) toast.textContent = '✅ 必勝お守りPNGを保存したぞ！待ち受けやカメラロールで見返そう！';
    } catch (e) {}
}

// ==================== 初期化 ====================
document.addEventListener('DOMContentLoaded', () => {
    scratchpad = LegoUI.createScratchpad({ soundEngine: sound });
    toraModal = LegoUI.createToraModal({
        modalId: 'tora-modal',
        title: '📘 共通テスト前夜・爆速公式チートシート',
        soundEngine: sound,
        tabs: [
            {
                label: '🔢 計算公式',
                html: `<div class="lego-concept-card" style="margin-top:0;margin-bottom:8px;"><img src="./card_hyp_judge.jpg" alt="⚖️ 直前4大カード：p値棄却・知財・TCP/UDP・二分探索" loading="lazy"><div class="lego-concept-meta"><h5>⚖️ 直前4大カード：p値棄却・知財・TCP/UDP・二分探索</h5><p>本試験直前の1分チェック！各章の頻出トラップを図で思い出してから千本ノックへ挑もう！</p></div></div>
                    <ul style="line-height:1.8; padding-left:18px;">
                        <li><strong>nビット表現数</strong>：<code>2ⁿ</code> 通り（全消灯 000…0 を忘れない！）</li>
                        <li><strong>画像データ量(B)</strong>：<code>縦 × 横 × (色深度bit ÷ 8)</code>（縦横1/2 → 面積<strong>1/4倍</strong>）</li>
                        <li><strong>PCM音声(B)</strong>：<code>標本化Hz × 量子化bit × ch × 秒 ÷ 8</code></li>
                        <li><strong>転送時間(秒)</strong>：<code>ファイル(MB) × 8 ÷ 回線速度(Mbps)</code></li>
                        <li><strong>2の補数</strong>：全ビット反転 → <strong>＋1</strong></li>
                        <li><strong>圧縮率(%)</strong>：<code>圧縮後 ÷ 圧縮前 × 100</code>（削減率と混同注意！）</li>
                    </ul>`
            },
            {
                label: '💻 DNCL鉄則',
                html: `
                    <ul style="line-height:1.8; padding-left:18px;">
                        <li><strong>配列添字</strong>：0始まりか1始まりかを問題文1行目で丸囲み！</li>
                        <li><strong>ループ終了値</strong>：「i を 1 から 5 まで」は <strong>5を含む</strong>！</li>
                        <li><strong>初期化位置</strong>：合計 <code>s ← 0</code> は必ずループの<strong>外側</strong>！</li>
                        <li><strong>スワップ</strong>：<code>temp ← a; a ← b; b ← temp</code> の3行！</li>
                        <li><strong>二分探索</strong>：昇順前提・範囲半減・1000件でも最大<strong>10回</strong>（2¹⁰=1024）</li>
                        <li><strong>スコープ</strong>：関数内のローカル変数への代入は外側の同名変数を変えない</li>
                    </ul>`
            },
            {
                label: '🚨 ひっかけ回避',
                html: `
                    <ul style="line-height:1.8; padding-left:18px;">
                        <li><strong>著作権</strong>：創作した瞬間に無方式発生（死後70年）。出願登録は産業財産権！</li>
                        <li><strong>CCライセンス</strong>：BY表示 / NC非営利 / ND改変禁止 / SA継承</li>
                        <li><strong>鍵の使い分け</strong>：暗号化＝<strong>受信者の公開鍵</strong> ／ 署名＝<strong>送信者の秘密鍵</strong></li>
                        <li><strong>感染初動</strong>：即ネットワーク遮断（LAN抜き・Wi-Fi OFF）</li>
                        <li><strong>相関≠因果</strong>：第3の要因（擬似相関）を疑え！外れ値に強いのは<strong>中央値</strong></li>
                        <li><strong>パリティ</strong>：1次元＝1bit検出のみ ／ 2次元＝行×列交点で<strong>1bit訂正可</strong></li>
                    </ul>`
            }
        ]
    });

    updateTitleStats();
    syncSenbonBgmDeck();
    startArenaVisualLoop();

    // PCキーボードからの電卓直接入力（プレイ画面＆電卓ON＆モーダル非表示のとき）
    document.addEventListener('keydown', (e) => {
        const playScreen = document.getElementById('screen-play');
        if (!playScreen || !playScreen.classList.contains('active') || !calcOpen) return;
        if (document.querySelector('.lego-modal-backdrop.active') || document.querySelector('.lgt-overlay.active')) return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

        const k = e.key;
        if (k === ' ' && state.gradiusPos > 0) {
            e.preventDefault();
            activateGradiusPower();
            return;
        }
        if ((k >= '0' && k <= '9') || ['.', '+', '-', '*', '/', '%', '^', '(', ')'].includes(k)) {
            e.preventDefault();
            calcInput(k);
        } else if (k === 'Enter' || k === '=') {
            e.preventDefault();
            calcEval();
        } else if (k === 'Backspace') {
            e.preventDefault();
            calcBackspace();
        } else if (k === 'Escape' || k === 'Delete') {
            e.preventDefault();
            calcClear();
        }
    });
});

// ==================== 💾 別PC・スマホ引き継ぎ（QR / ふっかつのじゅもん） ====================
const senbonTransfer = (typeof LegoTransfer !== 'undefined') ? LegoTransfer.create({
    appTag: 'K',
    sound,
    getCurrentSummary() {
        return `制覇 <strong>${store.mastered.length} / ${SENBON_QUESTIONS.length}問</strong> ｜ 8大ボス <strong>${(store.clearedBosses || []).length} / 8</strong> ｜ BEST <strong>${store.bestCombo} COMBO</strong>`;
    },
    exportBytes() {
        const qCount = SENBON_QUESTIONS.length;
        const maskBytes = Math.ceil(qCount / 8);
        const out = new Uint8Array(6 + maskBytes * 2);
        let bossMask = 0;
        BOSS8_DEFS.forEach((b, idx) => {
            if ((store.clearedBosses || []).includes(b.id)) bossMask |= (1 << idx);
        });
        out[0] = bossMask;
        const bc = Math.min(65535, Math.max(0, Number(store.bestCombo) || 0));
        const rn = Math.min(65535, Math.max(0, Number(store.runs) || 0));
        out[1] = (bc >>> 8) & 0xff;
        out[2] = bc & 0xff;
        out[3] = (rn >>> 8) & 0xff;
        out[4] = rn & 0xff;
        out[5] = qCount;
        SENBON_QUESTIONS.forEach((q, idx) => {
            const bi = idx >> 3, bit = 1 << (idx & 7);
            if (store.mastered.includes(q.id)) out[6 + bi] |= bit;
            if (store.wrongPool.includes(q.id)) out[6 + maskBytes + bi] |= bit;
        });
        return out;
    },
    describePayload(bytes) {
        if (!bytes || bytes.length < 7) return '電脳千本ノックのセーブデータ';
        let bosses = 0;
        for (let i = 0; i < 8; i++) if (bytes[0] & (1 << i)) bosses++;
        const bc = (bytes[1] << 8) | bytes[2];
        const qCount = Math.min(bytes[5], SENBON_QUESTIONS.length);
        const maskBytes = Math.ceil(bytes[5] / 8);
        let mast = 0, wr = 0;
        for (let idx = 0; idx < qCount; idx++) {
            const bi = idx >> 3, bit = 1 << (idx & 7);
            if (bytes[6 + bi] & bit) mast++;
            if (bytes[6 + maskBytes + bi] & bit) wr++;
        }
        return `🤖 8大ボス撃破：<strong>${bosses} / 8体</strong><br>⚡ 通算制覇：<strong>${mast} / ${SENBON_QUESTIONS.length}問</strong> ／ BEST：<strong>${bc} COMBO</strong> ／ リベンジ対象：<strong>${wr}問</strong>`;
    },
    importBytes(bytes, mode) {
        if (!bytes || bytes.length < 7) throw new Error('Invalid senbon save');
        const bossMask = bytes[0];
        const bc = (bytes[1] << 8) | bytes[2];
        const rn = (bytes[3] << 8) | bytes[4];
        const qCount = Math.min(bytes[5], SENBON_QUESTIONS.length);
        const maskBytes = Math.ceil(bytes[5] / 8);
        const incBosses = BOSS8_DEFS.filter((_, idx) => (bossMask & (1 << idx)) !== 0).map(b => b.id);
        const incMastered = [];
        const incWrong = [];
        for (let idx = 0; idx < qCount; idx++) {
            const bi = idx >> 3, bit = 1 << (idx & 7);
            const qid = SENBON_QUESTIONS[idx].id;
            if (bytes[6 + bi] & bit) incMastered.push(qid);
            if (bytes[6 + maskBytes + bi] & bit) incWrong.push(qid);
        }
        if (mode === 'overwrite') {
            store = {
                mastered: incMastered,
                wrongPool: incWrong,
                clearedBosses: incBosses,
                bestCombo: bc,
                runs: rn
            };
        } else {
            store = {
                mastered: Array.from(new Set([...(store.mastered || []), ...incMastered])),
                wrongPool: Array.from(new Set([...(store.wrongPool || []), ...incWrong])),
                clearedBosses: Array.from(new Set([...(store.clearedBosses || []), ...incBosses])),
                bestCombo: Math.max(Number(store.bestCombo) || 0, bc),
                runs: Math.max(Number(store.runs) || 0, rn)
            };
        }
        saveStore();
        return `（8大ボス ${store.clearedBosses.length}/8・制覇 ${store.mastered.length}問）`;
    },
    onAfterImport() {
        updateTitleStats();
        if (typeof renderBossWeaponBar === 'function') renderBossWeaponBar();
    }
}) : { open() {} };
