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

let store = loadStore();

let state = {
    mode: 'mix',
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
    mistakes: [],
    genreStats: {},
    traceIdx: 0,
    lastRank: 'A'
};

function loadStore() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            return {
                mastered: Array.isArray(parsed.mastered) ? parsed.mastered : [],
                wrongPool: Array.isArray(parsed.wrongPool) ? parsed.wrongPool : [],
                bestCombo: Number(parsed.bestCombo) || 0,
                runs: Number(parsed.runs) || 0
            };
        }
    } catch (e) {}
    return { mastered: [], wrongPool: [], bestCombo: 0, runs: 0 };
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
    const revBtn = document.getElementById('btn-revenge-title');
    const revCnt = document.getElementById('wrong-pool-count');
    if (mEl) mEl.textContent = `通算制覇: ${store.mastered.length} / ${SENBON_QUESTIONS.length}問`;
    if (sEl) sEl.textContent = `🔥 BEST: ${store.bestCombo} COMBO`;
    if (revBtn && revCnt) {
        if (store.wrongPool.length > 0) {
            revBtn.style.display = 'block';
            revCnt.textContent = String(store.wrongPool.length);
        } else {
            revBtn.style.display = 'none';
        }
    }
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

function startDrill(mode, customList = null) {
    sound.playClick();
    stopTimer();
    const untimedEl = document.getElementById('chk-untimed');
    state.mode = mode;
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
    state.mistakes = [];
    state.genreStats = {
        calc: { ok: 0, total: 0 },
        dncl: { ok: 0, total: 0 },
        trap: { ok: 0, total: 0 }
    };

    showScreen('screen-play');
    // PCでは常駐ON、スマホでは計算モードのみ自動ON・他は省スペースOFF（ヘッダーからいつでもON可）
    const autoShowCalc = window.innerWidth > 880 || mode === 'calc';
    toggleCalcPanel(autoShowCalc, true);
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
    state.traceIdx = 0;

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
        state.score += 100 + Math.min(state.combo * 20, 100);
        if (!store.mastered.includes(q.id)) store.mastered.push(q.id);
        store.wrongPool = store.wrongPool.filter(id => id !== q.id);
        sound.playSuccess();
    } else {
        state.combo = 0;
        state.mistakes.push({ q, chosenText: q.opts[chosenIdx], correctText: q.opts[q.ans] });
        if (!store.wrongPool.includes(q.id)) store.wrongPool.push(q.id);
        sound.playHarisen();
    }
    saveStore();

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
    store.runs += 1;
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
    setTxt('res-comment', comment);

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
    goTitle();
}

function goTitle() {
    sound.playClick();
    stopTimer();
    updateTitleStats();
    showScreen('screen-title');
}

function toggleAudio() {
    const btn = document.getElementById('btn-audio');
    sound.toggleMute(btn, 'main');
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
                html: `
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

    // PCキーボードからの電卓直接入力（プレイ画面＆電卓ON＆モーダル非表示のとき）
    document.addEventListener('keydown', (e) => {
        const playScreen = document.getElementById('screen-play');
        if (!playScreen || !playScreen.classList.contains('active') || !calcOpen) return;
        if (document.querySelector('.lego-modal-backdrop.active')) return;
        if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;

        const k = e.key;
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
