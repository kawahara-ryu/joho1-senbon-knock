/**
 * ============================================================================
 * LEGO Transfer v1.0 - 完全サーバーレス端末間セーブ引き継ぎエンジン
 * ----------------------------------------------------------------------------
 * - 純粋 Vanilla JS / 外部通信・外部CDN一切ゼロ / 個人情報ゼロ
 * - ISO/IEC 18004 完全準拠 QRコードエンコーダ内蔵（Version 1〜15・ECC Level L）
 * - 3WAY引き継ぎ：①スマホ読み取りQRコード ②ワンタップ引き継ぎURL(#save=...)
 *                 ③SFC風ひらがな「ふっかつのじゅもん」＆英数字コード
 * - 復元時はデフォルトで「今のデータと合体（マージ）」して消滅事故を防止
 * ============================================================================
 */
(() => {
    'use strict';

    // =========================================================================
    // 1. ISO/IEC 18004 完全準拠 QRコードエンコーダ（Version 1〜15・ECC Level L）
    // =========================================================================
    const GF_EXP = new Uint8Array(512);
    const GF_LOG = new Uint8Array(256);
    (() => {
        let x = 1;
        for (let i = 0; i < 255; i++) {
            GF_EXP[i] = x;
            GF_LOG[x] = i;
            x <<= 1;
            if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
    })();

    function gfMul(a, b) {
        if (a === 0 || b === 0) return 0;
        return GF_EXP[GF_LOG[a] + GF_LOG[b]];
    }

    function rsGenPoly(deg) {
        let poly = [1];
        for (let i = 0; i < deg; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const factor = GF_EXP[i];
            for (let j = 0; j < poly.length; j++) {
                next[j] ^= poly[j];
                next[j + 1] ^= gfMul(poly[j], factor);
            }
            poly = next;
        }
        return poly;
    }

    function rsRemainder(data, ecLen) {
        const gen = rsGenPoly(ecLen);
        const rem = new Uint8Array(ecLen);
        for (let i = 0; i < data.length; i++) {
            const factor = data[i] ^ rem[0];
            for (let j = 0; j < ecLen - 1; j++) {
                rem[j] = rem[j + 1] ^ gfMul(gen[j + 1], factor);
            }
            rem[ecLen - 1] = gfMul(gen[ecLen], factor);
        }
        return rem;
    }

    // [totalCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, byteCap]
    const QR_SPEC_L = [
        null,
        [26,  7,  1, 19,  0,  0,  17],  // V1
        [44, 10,  1, 34,  0,  0,  32],  // V2
        [70, 15,  1, 55,  0,  0,  53],  // V3
        [100, 20, 1, 80,  0,  0,  78],  // V4
        [134, 26, 1, 108, 0,  0, 106],  // V5
        [172, 18, 2, 68,  0,  0, 134],  // V6
        [196, 20, 2, 78,  0,  0, 154],  // V7
        [242, 24, 2, 97,  0,  0, 192],  // V8
        [292, 30, 2, 116, 0,  0, 230],  // V9
        [346, 18, 2, 68,  2, 69, 271],  // V10
        [404, 20, 4, 81,  0,  0, 321],  // V11
        [466, 24, 2, 92,  2, 93, 367],  // V12
        [532, 26, 4, 107, 0,  0, 425],  // V13
        [581, 30, 3, 115, 1, 116, 458], // V14
        [655, 22, 5, 87,  1, 88, 520]   // V15
    ];

    const ALIGN_POS = [
        null,
        [],
        [6, 18],
        [6, 22],
        [6, 26],
        [6, 30],
        [6, 34],
        [6, 22, 38],
        [6, 24, 42],
        [6, 26, 46],
        [6, 28, 50],
        [6, 30, 54],
        [6, 32, 58],
        [6, 34, 62],
        [6, 26, 46, 66],
        [6, 26, 48, 70]
    ];

    function utf8Bytes(str) {
        if (typeof TextEncoder !== 'undefined') {
            return new TextEncoder().encode(str);
        }
        const enc = unescape(encodeURIComponent(str));
        const arr = new Uint8Array(enc.length);
        for (let i = 0; i < enc.length; i++) arr[i] = enc.charCodeAt(i);
        return arr;
    }

    function utf8Decode(bytes) {
        if (typeof TextDecoder !== 'undefined') {
            return new TextDecoder().decode(bytes);
        }
        let s = '';
        for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
        return decodeURIComponent(escape(s));
    }

    function calcFormatBitsL(mask) {
        const data = (0x01 << 3) | (mask & 7); // ECC L = 01
        let rem = data << 10;
        for (let i = 14; i >= 10; i--) {
            if ((rem >>> i) & 1) rem ^= 0x537 << (i - 10);
        }
        return ((data << 10) | rem) ^ 0x5412;
    }

    function calcVersionBits(ver) {
        let rem = ver << 12;
        for (let i = 17; i >= 12; i--) {
            if ((rem >>> i) & 1) rem ^= 0x1f25 << (i - 12);
        }
        return (ver << 12) | rem;
    }

    function maskPredicate(mask, r, c) {
        switch (mask) {
            case 0: return ((r + c) % 2) === 0;
            case 1: return (r % 2) === 0;
            case 2: return (c % 3) === 0;
            case 3: return ((r + c) % 3) === 0;
            case 4: return ((Math.floor(r / 2) + Math.floor(c / 3)) % 2) === 0;
            case 5: return ((r * c) % 2 + (r * c) % 3) === 0;
            case 6: return (((r * c) % 2 + (r * c) % 3) % 2) === 0;
            case 7: return (((r + c) % 2 + (r * c) % 3) % 2) === 0;
            default: return false;
        }
    }

    function qrPenalty(mod, size) {
        let pen = 0;
        // N1: 5+ consecutive same color in row / col
        for (let r = 0; r < size; r++) {
            let run = 1;
            for (let c = 1; c < size; c++) {
                if (mod[r][c] === mod[r][c - 1]) {
                    run++;
                } else {
                    if (run >= 5) pen += 3 + (run - 5);
                    run = 1;
                }
            }
            if (run >= 5) pen += 3 + (run - 5);
        }
        for (let c = 0; c < size; c++) {
            let run = 1;
            for (let r = 1; r < size; r++) {
                if (mod[r][c] === mod[r - 1][c]) {
                    run++;
                } else {
                    if (run >= 5) pen += 3 + (run - 5);
                    run = 1;
                }
            }
            if (run >= 5) pen += 3 + (run - 5);
        }
        // N2: 2x2 blocks
        for (let r = 0; r < size - 1; r++) {
            for (let c = 0; c < size - 1; c++) {
                const v = mod[r][c];
                if (v === mod[r][c + 1] && v === mod[r + 1][c] && v === mod[r + 1][c + 1]) pen += 3;
            }
        }
        // N4: dark ratio balance
        let dark = 0;
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) if (mod[r][c]) dark++;
        }
        const pct = (dark * 100) / (size * size);
        pen += Math.floor(Math.abs(pct - 50) / 5) * 10;
        return pen;
    }

    function encodeQRMatrix(text) {
        const payload = utf8Bytes(text);
        let ver = 0;
        for (let v = 1; v < QR_SPEC_L.length; v++) {
            if (payload.length <= QR_SPEC_L[v][6]) {
                ver = v;
                break;
            }
        }
        if (!ver) return null;

        const spec = QR_SPEC_L[ver];
        const ecPerBlock = spec[1];
        const g1Blocks = spec[2], g1Data = spec[3];
        const g2Blocks = spec[4], g2Data = spec[5];
        const totalDataBytes = g1Blocks * g1Data + g2Blocks * g2Data;

        // Build bit buffer (Byte mode = 0100)
        const bits = [];
        const pushBits = (val, len) => {
            for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
        };
        pushBits(0x04, 4);
        pushBits(payload.length, ver >= 10 ? 16 : 8);
        for (let i = 0; i < payload.length; i++) pushBits(payload[i], 8);
        const maxBits = totalDataBytes * 8;
        const termLen = Math.min(4, maxBits - bits.length);
        for (let i = 0; i < termLen; i++) bits.push(0);
        while (bits.length % 8 !== 0) bits.push(0);

        const dataCW = new Uint8Array(totalDataBytes);
        for (let i = 0; i < bits.length; i += 8) {
            let b = 0;
            for (let k = 0; k < 8; k++) b = (b << 1) | bits[i + k];
            dataCW[i >> 3] = b;
        }
        let padIdx = bits.length >> 3;
        const pads = [0xec, 0x11];
        let pTurn = 0;
        while (padIdx < totalDataBytes) {
            dataCW[padIdx++] = pads[pTurn & 1];
            pTurn++;
        }

        // Split into blocks & compute RS EC
        const dBlocks = [];
        const eBlocks = [];
        let offset = 0;
        for (let b = 0; b < g1Blocks; b++) {
            const slice = dataCW.slice(offset, offset + g1Data);
            offset += g1Data;
            dBlocks.push(slice);
            eBlocks.push(rsRemainder(slice, ecPerBlock));
        }
        for (let b = 0; b < g2Blocks; b++) {
            const slice = dataCW.slice(offset, offset + g2Data);
            offset += g2Data;
            dBlocks.push(slice);
            eBlocks.push(rsRemainder(slice, ecPerBlock));
        }

        // Interleave codewords
        const allCW = [];
        const maxDataLen = Math.max(g1Data, g2Data);
        for (let i = 0; i < maxDataLen; i++) {
            for (let b = 0; b < dBlocks.length; b++) {
                if (i < dBlocks[b].length) allCW.push(dBlocks[b][i]);
            }
        }
        for (let i = 0; i < ecPerBlock; i++) {
            for (let b = 0; b < eBlocks.length; b++) {
                allCW.push(eBlocks[b][i]);
            }
        }

        const size = 17 + 4 * ver;
        const base = Array.from({ length: size }, () => new Uint8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

        const setFunc = (r, c, dark) => {
            if (r >= 0 && r < size && c >= 0 && c < size) {
                base[r][c] = dark ? 1 : 0;
                isFunc[r][c] = 1;
            }
        };

        // Finder + separator
        const drawFinder = (r0, c0) => {
            for (let dr = -1; dr <= 7; dr++) {
                for (let dc = -1; dc <= 7; dc++) {
                    const r = r0 + dr, c = c0 + dc;
                    if (r < 0 || r >= size || c < 0 || c >= size) continue;
                    const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
                    const dark = inOuter && (
                        dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
                        (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
                    );
                    setFunc(r, c, dark);
                }
            }
        };
        drawFinder(0, 0);
        drawFinder(0, size - 7);
        drawFinder(size - 7, 0);

        // Timing patterns
        for (let i = 8; i < size - 8; i++) {
            const dark = (i % 2) === 0;
            if (!isFunc[6][i]) setFunc(6, i, dark);
            if (!isFunc[i][6]) setFunc(i, 6, dark);
        }

        // Alignment patterns (skip only the 3 corners overlapping Finder patterns)
        const ap = ALIGN_POS[ver];
        const apLast = ap.length - 1;
        for (let i = 0; i < ap.length; i++) {
            for (let j = 0; j < ap.length; j++) {
                if ((i === 0 && j === 0) || (i === 0 && j === apLast) || (i === apLast && j === 0)) continue;
                const ar = ap[i], ac = ap[j];
                for (let dr = -2; dr <= 2; dr++) {
                    for (let dc = -2; dc <= 2; dc++) {
                        const dist = Math.max(Math.abs(dr), Math.abs(dc));
                        setFunc(ar + dr, ac + dc, dist !== 1);
                    }
                }
            }
        }

        // Dark module
        setFunc(4 * ver + 9, 8, true);

        // Reserve Format Info slots
        for (let i = 0; i < 9; i++) {
            if (!isFunc[8][i]) setFunc(8, i, false);
            if (!isFunc[i][8]) setFunc(i, 8, false);
        }
        for (let i = 0; i < 8; i++) {
            setFunc(8, size - 1 - i, false);
        }
        for (let i = 0; i < 7; i++) {
            setFunc(size - 1 - i, 8, false);
        }

        // Version Info (ver >= 7)
        if (ver >= 7) {
            const vBits = calcVersionBits(ver);
            for (let i = 0; i < 18; i++) {
                const bit = (vBits >>> i) & 1;
                const a = Math.floor(i / 3);
                const b = size - 11 + (i % 3);
                setFunc(a, b, bit === 1);
                setFunc(b, a, bit === 1);
            }
        }

        // Place data bits (unmasked)
        const unmasked = base.map(row => row.slice());
        let bitPos = 0;
        const totalBits = allCW.length * 8;
        let dir = -1;
        for (let col = size - 1; col >= 1; col -= 2) {
            if (col === 6) col--;
            for (let step = 0; step < size; step++) {
                const r = dir === -1 ? (size - 1 - step) : step;
                for (let k = 0; k < 2; k++) {
                    const c = col - k;
                    if (isFunc[r][c]) continue;
                    let dark = 0;
                    if (bitPos < totalBits) {
                        dark = (allCW[bitPos >> 3] >>> (7 - (bitPos & 7))) & 1;
                        bitPos++;
                    }
                    unmasked[r][c] = dark;
                }
            }
            dir = -dir;
        }

        const writeFormat = (grid, mask) => {
            const fBits = calcFormatBitsL(mask);
            // Copy 1: around top-left finder (bit 14 -> bit 0)
            const coords1 = [
                [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
                [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
            ];
            for (let i = 0; i < 15; i++) {
                const bit = (fBits >>> (14 - i)) & 1;
                grid[coords1[i][0]][coords1[i][1]] = bit;
            }
            // Copy 2: bottom-left (bits 14..8) & top-right (bits 7..0)
            for (let i = 0; i < 7; i++) {
                grid[size - 1 - i][8] = (fBits >>> (14 - i)) & 1;
            }
            for (let i = 0; i < 8; i++) {
                grid[8][size - 8 + i] = (fBits >>> (7 - i)) & 1;
            }
        };

        // Pick best mask 0..7
        let bestGrid = null;
        let bestPen = Infinity;
        for (let m = 0; m < 8; m++) {
            const g = unmasked.map(row => row.slice());
            for (let r = 0; r < size; r++) {
                for (let c = 0; c < size; c++) {
                    if (!isFunc[r][c] && maskPredicate(m, r, c)) {
                        g[r][c] ^= 1;
                    }
                }
            }
            writeFormat(g, m);
            const p = qrPenalty(g, size);
            if (p < bestPen) {
                bestPen = p;
                bestGrid = g;
            }
        }
        return { version: ver, size, matrix: bestGrid };
    }

    function drawQRToCanvas(canvas, text) {
        if (!canvas) return null;
        const qr = encodeQRMatrix(text);
        const ctx = canvas.getContext('2d');
        if (!qr) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#DC2626';
            ctx.font = 'bold 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('データ超過（URLコピーを利用）', canvas.width / 2, canvas.height / 2);
            return null;
        }
        const quiet = 4;
        const total = qr.size + quiet * 2;
        const scale = Math.max(2, Math.floor(240 / total));
        const px = total * scale;
        canvas.width = px;
        canvas.height = px;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, px, px);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < qr.size; r++) {
            for (let c = 0; c < qr.size; c++) {
                if (qr.matrix[r][c]) {
                    ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
                }
            }
        }
        return qr;
    }

    // =========================================================================
    // 2. CRC16 ＋ Base64URL ＋ SFCドラクエ風ひらがな「ふっかつのじゅもん」変換
    // =========================================================================
    const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    // 64文字の一意なひらがな（小文字・紛らわしい記号を除外した64文字テーブル）
    const KANA_64 =
        'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみ' +
        'むめもやゆよらりるれろわをんがぎぐげござじずぜぞだでどばびぶべぼ';

    const KANA_MAP = {};
    for (let i = 0; i < 64; i++) KANA_MAP[KANA_64[i]] = B64_CHARS[i];

    const APP_NAMES = {
        P: '情報I 総合スタンプラリーポータル',
        M: '2027年 共通テスト予想模試（3部作）',
        K: '共通テスト前夜の電脳千本ノック'
    };

    function crc16(bytes) {
        let crc = 0xffff;
        for (let i = 0; i < bytes.length; i++) {
            crc ^= bytes[i] << 8;
            for (let b = 0; b < 8; b++) {
                crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
            }
        }
        return crc;
    }

    function bytesToB64Url(bytes) {
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    }

    function b64UrlToBytes(str) {
        let s = str.replace(/-/g, '+').replace(/_/g, '/');
        while (s.length % 4) s += '=';
        const bin = atob(s);
        const out = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
        return out;
    }

    function packToken(appTag, payloadBytes) {
        const tagCode = appTag.charCodeAt(0) & 0xff;
        const body = new Uint8Array(2 + payloadBytes.length);
        body[0] = tagCode;
        body[1] = 1; // format v1
        body.set(payloadBytes, 2);
        const sum = crc16(body);
        const full = new Uint8Array(body.length + 2);
        full.set(body, 0);
        full[body.length] = (sum >>> 8) & 0xff;
        full[body.length + 1] = sum & 0xff;
        return bytesToB64Url(full);
    }

    function unpackToken(rawInput, expectedTag) {
        let text = String(rawInput || '').trim();
        if (!text) return { ok: false, error: 'じゅもん・コード・URLのいずれかを貼り付けてね！' };

        // URL形式（#save=... や ?save=...）ならトークン部分を抽出
        const mUrl = text.match(/[#?&]save=([A-Za-z0-9_-]+)/);
        if (mUrl) {
            text = mUrl[1];
        } else {
            // 空白・改行・全角スペース・プレフィックス除去
            text = text.replace(/[\s\u3000\r\n]/g, '').replace(/^J1-/i, '');
        }

        // ひらがな「ふっかつのじゅもん」ならBase64URLへ逆変換
        let b64 = text;
        if (/[\u3041-\u3096]/.test(text)) {
            let conv = '';
            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (KANA_MAP[ch]) {
                    conv += KANA_MAP[ch];
                } else {
                    return { ok: false, error: 'じゅもんに正しくない文字が含まれています（コピペ漏れを確認してね）。' };
                }
            }
            b64 = conv;
        } else if (!/^[A-Za-z0-9_-]+$/.test(b64)) {
            return { ok: false, error: '形式が認識できませんでした。URL・コード・ひらがなじゅもんのいずれかを貼ってね！' };
        }

        let full;
        try {
            full = b64UrlToBytes(b64);
        } catch (_) {
            return { ok: false, error: 'コードが途中で切れています。最後までコピーできているか確認してね！' };
        }
        if (full.length < 5) {
            return { ok: false, error: 'コードが短すぎます。' };
        }

        const body = full.slice(0, full.length - 2);
        const gotCrc = (full[full.length - 2] << 8) | full[full.length - 1];
        if (crc16(body) !== gotCrc) {
            return { ok: false, error: 'じゅもんが ちがいます！（1文字でも抜けると復元できません）' };
        }

        const tag = String.fromCharCode(body[0]);
        if (tag !== expectedTag) {
            const other = APP_NAMES[tag] || '別アプリ';
            return { ok: false, error: `これは『${other}』用のじゅもんです！該当アプリで開いてね。` };
        }

        return { ok: true, version: body[1], payload: body.slice(2) };
    }

    function tokenToKana(b64) {
        let s = '';
        for (let i = 0; i < b64.length; i++) {
            const idx = B64_CHARS.indexOf(b64[i]);
            s += idx >= 0 ? KANA_64[idx] : '';
        }
        // 4文字ごとに見やすくスペース区切り
        return s.replace(/(.{4})/g, '$1 ').trim();
    }

    // =========================================================================
    // 3. モーダルUI ＆ URLハッシュ(#save=...)自動受信
    // =========================================================================
    function createManager(cfg) {
        let activeTab = 'export';
        let codeMode = 'kana'; // 'kana' | 'ascii'
        let currentToken = '';
        let currentUrl = '';
        let pendingPayload = null;
        let overlayEl = null;
        let recvOverlayEl = null;

        function playSe(fnName) {
            try {
                if (cfg.sound && typeof cfg.sound[fnName] === 'function') cfg.sound[fnName]();
            } catch (_) {}
        }

        function buildCurrentPackage() {
            const payloadBytes = cfg.exportBytes();
            currentToken = packToken(cfg.appTag, payloadBytes);
            const baseUrl = cfg.canonicalUrl || (window.location.origin + window.location.pathname);
            currentUrl = `${baseUrl}#save=${currentToken}`;
        }

        function ensureModal() {
            if (overlayEl) return overlayEl;
            const el = document.createElement('div');
            el.className = 'lgt-overlay';
            el.id = 'lgt-main-overlay';
            el.innerHTML = `
                <div class="lgt-modal" role="dialog" aria-modal="true" aria-label="セーブデータの別端末引き継ぎ">
                    <div class="lgt-head">
                        <h3 class="lgt-title">💾 別PC・スマホへ引き継ぎ（QR / ふっかつのじゅもん）</h3>
                        <button type="button" class="lgt-close" id="lgt-btn-close" aria-label="閉じる">✕</button>
                    </div>
                    <div class="lgt-summary-pill" id="lgt-current-summary"></div>
                    <div class="lgt-tabs">
                        <button type="button" class="lgt-tab active" id="lgt-tab-export">📤 今のデータを送る（QR / じゅもん）</button>
                        <button type="button" class="lgt-tab" id="lgt-tab-import">📥 別端末から復元（読み込み）</button>
                    </div>

                    <div class="lgt-pane active" id="lgt-pane-export">
                        <div class="lgt-export-grid">
                            <div class="lgt-qr-card">
                                <canvas class="lgt-qr-canvas" id="lgt-qr-canvas" width="200" height="200"></canvas>
                                <div class="lgt-qr-cap">📱 スマホのカメラで読むだけで<br><strong>3秒引き継ぎ完了！</strong></div>
                            </div>
                            <div class="lgt-code-col">
                                <div class="lgt-box">
                                    <div class="lgt-box-head">
                                        <span class="lgt-box-lbl">📜 ふっかつのじゅもん</span>
                                        <div class="lgt-mode-switch">
                                            <button type="button" class="lgt-mini-btn active" id="lgt-mode-kana">ひらがな</button>
                                            <button type="button" class="lgt-mini-btn" id="lgt-mode-ascii">英数字</button>
                                        </div>
                                    </div>
                                    <textarea class="lgt-code-out kana" id="lgt-code-out" readonly></textarea>
                                    <div class="lgt-btn-row">
                                        <button type="button" class="lgt-btn gold" id="lgt-btn-copy-code">📋 じゅもんをコピー</button>
                                        <button type="button" class="lgt-btn" id="lgt-btn-copy-url">🔗 引き継ぎURLをコピー</button>
                                    </div>
                                </div>
                                <div class="lgt-msg" id="lgt-export-msg"></div>
                                <p class="lgt-note">🔒 サーバー送信・ログイン一切なし！自分のスマホへQRで送るか、引き継ぎURLをGoogle Classroomのメモ等に保存しておけば別のPCからでも即続きから遊べるよ。</p>
                            </div>
                        </div>
                    </div>

                    <div class="lgt-pane" id="lgt-pane-import">
                        <div class="lgt-box">
                            <div class="lgt-box-head">
                                <span class="lgt-box-lbl">📥 ひらがなじゅもん / 英数字コード / 引き継ぎURL を貼り付け</span>
                            </div>
                            <textarea class="lgt-textarea" id="lgt-import-input" placeholder="ここに「ふっかつのじゅもん」または「引き継ぎURL」を貼り付けてね！"></textarea>
                            <div class="lgt-btn-row">
                                <button type="button" class="lgt-btn green" id="lgt-btn-merge">🤝 今のデータと合体（マージ）して復元</button>
                                <button type="button" class="lgt-btn danger" id="lgt-btn-overwrite">🔄 完全に上書きして復元</button>
                            </div>
                            <div class="lgt-msg" id="lgt-import-msg"></div>
                            <p class="lgt-note">💡 <strong>「合体（マージ）」がおすすめ！</strong> 学校のPCでクリアした分とスマホでクリアした分が消えずにいいとこ取りで合体するよ。</p>
                        </div>
                    </div>
                </div>
            `;
            document.body.appendChild(el);
            overlayEl = el;

            el.addEventListener('click', (e) => { if (e.target === el) close(); });
            el.querySelector('#lgt-btn-close').addEventListener('click', close);
            el.querySelector('#lgt-tab-export').addEventListener('click', () => switchTab('export'));
            el.querySelector('#lgt-tab-import').addEventListener('click', () => switchTab('import'));
            el.querySelector('#lgt-mode-kana').addEventListener('click', () => { codeMode = 'kana'; refreshExportView(); });
            el.querySelector('#lgt-mode-ascii').addEventListener('click', () => { codeMode = 'ascii'; refreshExportView(); });

            el.querySelector('#lgt-btn-copy-code').addEventListener('click', () => {
                const out = el.querySelector('#lgt-code-out');
                copyStr(out ? out.value : '', el.querySelector('#lgt-export-msg'), '✅ ふっかつのじゅもんをコピーしたよ！');
            });
            el.querySelector('#lgt-btn-copy-url').addEventListener('click', () => {
                copyStr(currentUrl, el.querySelector('#lgt-export-msg'), '✅ ワンクリック引き継ぎURLをコピーしたよ！別端末で開いてね！');
            });
            el.querySelector('#lgt-btn-merge').addEventListener('click', () => handleManualImport('merge'));
            el.querySelector('#lgt-btn-overwrite').addEventListener('click', () => handleManualImport('overwrite'));

            return el;
        }

        function ensureRecvModal() {
            if (recvOverlayEl) return recvOverlayEl;
            const el = document.createElement('div');
            el.className = 'lgt-overlay';
            el.id = 'lgt-recv-overlay';
            el.innerHTML = `
                <div class="lgt-modal" role="dialog" aria-modal="true" aria-label="ふっかつのじゅもん受信確認">
                    <div class="lgt-head">
                        <h3 class="lgt-title">✨ ふっかつのじゅもん を受信しました！</h3>
                        <button type="button" class="lgt-close" id="lgt-recv-close" aria-label="閉じる">✕</button>
                    </div>
                    <div class="lgt-recv-card">
                        <div class="lgt-recv-title">📦 読み込んだセーブデータの内容</div>
                        <div class="lgt-recv-diff" id="lgt-recv-summary"></div>
                    </div>
                    <div class="lgt-btn-row">
                        <button type="button" class="lgt-btn green" id="lgt-recv-merge">🤝 今のデータと合体（マージ）して復元！（おすすめ）</button>
                        <button type="button" class="lgt-btn danger" id="lgt-recv-overwrite">🔄 このデータで完全に上書き</button>
                        <button type="button" class="lgt-btn ghost" id="lgt-recv-cancel">キャンセル</button>
                    </div>
                </div>
            `;
            document.body.appendChild(el);
            recvOverlayEl = el;

            const dismiss = () => {
                el.classList.remove('active');
                pendingPayload = null;
                cleanHash();
            };
            el.querySelector('#lgt-recv-close').addEventListener('click', dismiss);
            el.querySelector('#lgt-recv-cancel').addEventListener('click', dismiss);
            el.querySelector('#lgt-recv-merge').addEventListener('click', () => applyPending('merge'));
            el.querySelector('#lgt-recv-overwrite').addEventListener('click', () => applyPending('overwrite'));
            return el;
        }

        function copyStr(text, msgEl, okMsg) {
            playSe('playClick');
            const done = () => {
                playSe('playSuccess');
                if (msgEl) {
                    msgEl.className = 'lgt-msg';
                    msgEl.textContent = okMsg;
                }
            };
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done));
            } else {
                fallbackCopy(text, done);
            }
        }

        function fallbackCopy(text, cb) {
            const ta = document.createElement('textarea');
            ta.value = text;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            try { document.execCommand('copy'); } catch (_) {}
            ta.remove();
            if (cb) cb();
        }

        function switchTab(tab) {
            playSe('playClick');
            activeTab = tab;
            const el = ensureModal();
            el.querySelector('#lgt-tab-export').classList.toggle('active', tab === 'export');
            el.querySelector('#lgt-tab-import').classList.toggle('active', tab === 'import');
            el.querySelector('#lgt-pane-export').classList.toggle('active', tab === 'export');
            el.querySelector('#lgt-pane-import').classList.toggle('active', tab === 'import');
        }

        function refreshExportView() {
            const el = ensureModal();
            const sumEl = el.querySelector('#lgt-current-summary');
            if (sumEl && cfg.getCurrentSummary) {
                sumEl.innerHTML = `📊 現在のこの端末の記録：${cfg.getCurrentSummary()}`;
            }
            const out = el.querySelector('#lgt-code-out');
            const btnK = el.querySelector('#lgt-mode-kana');
            const btnA = el.querySelector('#lgt-mode-ascii');
            if (btnK) btnK.classList.toggle('active', codeMode === 'kana');
            if (btnA) btnA.classList.toggle('active', codeMode === 'ascii');
            if (out) {
                out.classList.toggle('kana', codeMode === 'kana');
                out.value = codeMode === 'kana' ? tokenToKana(currentToken) : `J1-${currentToken}`;
            }
            drawQRToCanvas(el.querySelector('#lgt-qr-canvas'), currentUrl);
        }

        function handleManualImport(mode) {
            const el = ensureModal();
            const inp = el.querySelector('#lgt-import-input');
            const msg = el.querySelector('#lgt-import-msg');
            const parsed = unpackToken(inp ? inp.value : '', cfg.appTag);
            if (!parsed.ok) {
                playSe('playHarisen');
                if (msg) {
                    msg.className = 'lgt-msg ng';
                    msg.textContent = `❌ ${parsed.error}`;
                }
                return;
            }
            try {
                const info = cfg.importBytes(parsed.payload, mode);
                playSe('playFanfare');
                if (inp) inp.value = '';
                buildCurrentPackage();
                refreshExportView();
                if (msg) {
                    msg.className = 'lgt-msg';
                    msg.textContent = `🎉 ${mode === 'merge' ? '合体（マージ）' : '上書き'}復元が完了しました！ ${info || ''}`;
                }
                if (typeof cfg.onAfterImport === 'function') cfg.onAfterImport();
            } catch (err) {
                playSe('playHarisen');
                if (msg) {
                    msg.className = 'lgt-msg ng';
                    msg.textContent = '❌ データの復元に失敗しました（コードを確認してね）。';
                }
            }
        }

        function cleanHash() {
            try {
                if (window.location.hash && window.location.hash.includes('save=')) {
                    history.replaceState(null, '', window.location.pathname + window.location.search);
                }
            } catch (_) {}
        }

        function applyPending(mode) {
            if (!pendingPayload) return;
            try {
                cfg.importBytes(pendingPayload, mode);
                playSe('playFanfare');
                if (typeof cfg.onAfterImport === 'function') cfg.onAfterImport();
            } catch (_) {
                playSe('playHarisen');
            }
            pendingPayload = null;
            if (recvOverlayEl) recvOverlayEl.classList.remove('active');
            cleanHash();
        }

        function checkHashIncoming() {
            const hash = window.location.hash || '';
            const m = hash.match(/save=([A-Za-z0-9_-]+)/);
            if (!m) return false;
            const parsed = unpackToken(m[1], cfg.appTag);
            if (!parsed.ok) {
                cleanHash();
                return false;
            }
            pendingPayload = parsed.payload;
            const el = ensureRecvModal();
            const sumEl = el.querySelector('#lgt-recv-summary');
            if (sumEl) {
                const desc = cfg.describePayload ? cfg.describePayload(parsed.payload) : '別端末のセーブデータを読み込みました。';
                const cur = cfg.getCurrentSummary ? `<br><span style="color:#94A3B8;">（この端末の現在：${cfg.getCurrentSummary()}）</span>` : '';
                sumEl.innerHTML = `${desc}${cur}`;
            }
            el.classList.add('active');
            return true;
        }

        function open(initialTab) {
            playSe('playClick');
            buildCurrentPackage();
            const el = ensureModal();
            const expMsg = el.querySelector('#lgt-export-msg');
            const impMsg = el.querySelector('#lgt-import-msg');
            if (expMsg) expMsg.textContent = '';
            if (impMsg) impMsg.textContent = '';
            refreshExportView();
            switchTab(initialTab === 'import' ? 'import' : 'export');
            el.classList.add('active');
        }

        function close() {
            if (overlayEl) overlayEl.classList.remove('active');
        }

        window.addEventListener('hashchange', checkHashIncoming);
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => setTimeout(checkHashIncoming, 120));
        } else {
            setTimeout(checkHashIncoming, 120);
        }

        return {
            open,
            close,
            getToken: () => { buildCurrentPackage(); return currentToken; },
            getUrl: () => { buildCurrentPackage(); return currentUrl; },
            checkHashIncoming
        };
    }

    window.LegoTransfer = {
        create: createManager,
        encodeQRMatrix,
        drawQRToCanvas,
        packToken,
        unpackToken,
        tokenToKana,
        utf8Bytes,
        utf8Decode
    };
})();
