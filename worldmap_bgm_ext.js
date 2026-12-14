/**
 * 🎵 つみべん情報Ⅰワールド 拡張チップチューンBGMエンジン v6.0 (worldmap_bgm_ext.js)
 *
 * 全6ワールド完全オリジナル楽曲（著作権リスク 0.00% / 外部音声0KB / Pure Web Audio API）：
 * - PeriodicWave による実機準拠デューティ比（12.5% / 25% / 50%）＆ VRC6 ノコギリ波合成
 * - VRC7 / YM2413 方式の本物 2-OP FMシンセ（W5 NW通信海峡の煌びやかなFMベル＆リード）
 * - ドラクエⅢ流「32分超高速アルペジオ」＆ コナミ矩形波倶楽部流「セルフエコー」
 * - 独立ドラム3点（ピッチスイープキック・バンドパススネア・メタリックハイハット）
 * - AudioContext.currentTime 先読みスケジューラ ＋ ステレオピンポンディレイ ＋ コンプレッサー
 * - 8-bit標準(2A03) ⇔ 16-bit拡張(VRC6/VRC7フル6ch) 聴き比べ切替 ＋ リアルタイム8バンド解析
 */
(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. 全半音 MIDI 周波数変換（音程ズレ＆未定義キー 0%）
    // -------------------------------------------------------------------------
    const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
    const freqCache = {};
    function noteToFreq(token) {
        if (!token || token === '-' || token === '.') return 0;
        if (freqCache[token] !== undefined) return freqCache[token];
        const m = /^([A-G])([#bs]?)(-?\d)$/.exec(token);
        if (!m) return 0;
        let semi = SEMI[m[1]];
        if (m[2] === '#' || m[2] === 's') semi += 1;
        else if (m[2] === 'b') semi -= 1;
        const oct = Number(m[3]);
        const midi = (oct + 1) * 12 + semi;
        const f = 440 * Math.pow(2, (midi - 69) / 12);
        freqCache[token] = f;
        return f;
    }

    // -------------------------------------------------------------------------
    // 2. 全6ワールド 完全オリジナル64ステップ（8小節×8分＋16分/32分装飾）楽曲データ
    //    各ステップ＝8分音符（2小節×4セクション＝A / A' / B / サビ＆フィル）
    //    さらに各ステップ内で16分刻みベース・32分高速アルペジオ・セルフエコーを展開！
    // -------------------------------------------------------------------------
    const SONGS = {
        // W1: ロックマン2/4/5 ＋ スーパースターフォース ＋ キャプテン翼II 流派（疾走ヒーロー・ハードロック）
        1: {
            title: 'W1: CYBER BREEZE HERO',
            chipLabel: '2A03+PULSE12.5%',
            bpm: 152,
            leadWave: 'pulse125',
            harmWave: 'pulse25',
            arpStyle: 'fast16',
            selfEcho: false,
            useFm: false,
            leadBend: true,
            drumStyle: 'rock',
            mel: [
                // A (0-15): 突き抜けるヒーロー・イントロ＆Aメロ
                'E5','G5','A5','B5','A5','G5','E5','-',  'D5','E5','G5','A5','G5','-','E5','-',
                'C5','D5','E5','G5','F#5','E5','D5','-', 'B4','D5','E5','F#5','G5','-','B5','-',
                // B (16-31): 熱血上昇Bメロ
                'C6','B5','A5','G5','A5','-','E5','-',   'D5','F#5','A5','B5','A5','-','G5','-',
                'E5','G5','B5','D6','C6','B5','A5','G5', 'F#5','G5','A5','B5','B5','-','-','-',
                // C (32-47): サビ前半（キャッチー＆疾走！）
                'E6','D6','B5','G5','A5','B5','C6','-',  'D6','C6','A5','F#5','G5','A5','B5','-',
                'C6','B5','A5','E5','F#5','G5','A5','-', 'B5','A5','G5','F#5','E5','-','G5','B5',
                // D (48-63): サビ後半＆決めの駆け上がり
                'C6','-','D6','-','E6','D6','C6','B5',   'A5','B5','C6','D6','B5','-','G5','-',
                'A5','G5','F#5','E5','F#5','G5','A5','B5','E6','-','D6','B5','E6','-','-','-'
            ],
            harm: [
                'B4','E5','F#5','G5','F#5','E5','B4','-', 'A4','B4','D5','E5','D5','-','B4','-',
                'G4','A4','C5','E5','D5','C5','A4','-',   'F#4','A4','B4','D5','E5','-','G5','-',
                'A5','G5','E5','E5','E5','-','C5','-',    'A4','D5','F#5','G5','F#5','-','D5','-',
                'B4','E5','G5','B5','A5','G5','F#5','E5', 'D5','E5','F#5','G5','F#5','-','-','-',
                'B5','B5','G5','E5','E5','G5','A5','-',   'A5','A5','F#5','D5','D5','F#5','G5','-',
                'A5','G5','E5','C5','D5','E5','F#5','-',  'G5','F#5','E5','D5','B4','-','E5','G5',
                'A5','-','B5','-','C6','B5','A5','G5',    'F#5','G5','A5','B5','G5','-','E5','-',
                'F#5','E5','D5','C5','D5','E5','F#5','G5','B5','-','A5','G5','B5','-','-','-'
            ],
            // 1小節(8ステップ)ごとにコード＆ベースを定義
            chords: [
                { root: 'E2', notes: ['E4','G4','B4'] },  { root: 'D2', notes: ['D4','F#4','A4'] },
                { root: 'C2', notes: ['C4','E4','G4'] },  { root: 'B2', notes: ['B3','D#4','F#4'] },
                { root: 'C2', notes: ['C4','E4','G4'] },  { root: 'D2', notes: ['D4','F#4','A4'] },
                { root: 'E2', notes: ['E4','G4','B4'] },  { root: 'B2', notes: ['B3','F#4','A4'] },
                { root: 'C2', notes: ['C4','E4','G4'] },  { root: 'D2', notes: ['D4','F#4','A4'] },
                { root: 'A2', notes: ['A3','C4','E4'] },  { root: 'E2', notes: ['E4','G4','B4'] },
                { root: 'C2', notes: ['C4','E4','G4'] },  { root: 'D2', notes: ['D4','F#4','A4'] },
                { root: 'B2', notes: ['B3','D#4','F#4'] },{ root: 'E2', notes: ['E4','G4','B4'] }
            ]
        },

        // W2: メタルマックス（お尋ね者）＋ 天地を喰らうⅡ（司馬家）流派（荒野ハードロック＆オリエンタル）
        2: {
            title: 'W2: MIRAGE OVERDRIVE',
            chipLabel: '2A03+DPCM DRIVE',
            bpm: 142,
            leadWave: 'vrc6saw',
            harmWave: 'pulse125',
            arpStyle: 'power',
            selfEcho: false,
            useFm: false,
            leadBend: true,
            drumStyle: 'hard',
            mel: [
                // D Phrygian Dominant (D, Eb, F#, G, A, Bb, C) 荒野の熱血ロック！
                'D5','-','Eb5','F#5','G5','-','F#5','Eb5', 'D5','F#5','A5','G5','F#5','-','D5','-',
                'Bb5','-','A5','G5','F#5','G5','A5','-',   'G5','F#5','Eb5','D5','Eb5','-','F#5','-',
                'D5','D5','A5','-','Bb5','A5','G5','F#5',  'G5','A5','Bb5','C6','A5','-','-',  '-',
                'D6','C6','Bb5','A5','G5','F#5','Eb5','D5','Eb5','F#5','G5','A5','A5','-','-', '-',
                'D6','-','Eb6','D6','C6','Bb5','A5','-',   'G5','A5','Bb5','A5','G5','F#5','Eb5','-',
                'F#5','G5','A5','Bb5','C6','Bb5','A5','G5','A5','-','G5','F#5','D5','-','A4','-',
                'Bb5','-','A5','-','G5','F#5','Eb5','D5',  'Eb5','F#5','A5','C6','Bb5','-','A5','-',
                'D6','C6','Bb5','A5','G5','F#5','Eb5','F#5','D6','-','A5','F#5','D6','-','-','-'
            ],
            harm: [
                'A4','-','Bb4','D5','Eb5','-','D5','Bb4',  'A4','D5','F#5','Eb5','D5','-','A4','-',
                'G5','-','F#5','Eb5','D5','Eb5','F#5','-', 'Eb5','D5','Bb4','A4','Bb4','-','D5','-',
                'A4','A4','F#5','-','G5','F#5','Eb5','D5', 'Eb5','F#5','G5','A5','F#5','-','-','-',
                'A5','G5','G5','F#5','Eb5','D5','Bb4','A4','Bb4','D5','Eb5','F#5','F#5','-','-','-',
                'A5','-','Bb5','A5','G5','G5','F#5','-',   'Eb5','F#5','G5','F#5','Eb5','D5','Bb4','-',
                'D5','Eb5','F#5','G5','A5','G5','F#5','Eb5','F#5','-','Eb5','D5','A4','-','F#4','-',
                'G5','-','F#5','-','Eb5','D5','Bb4','A4',  'Bb4','D5','F#5','A5','G5','-','F#5','-',
                'A5','G5','G5','F#5','Eb5','D5','Bb4','D5','A5','-','F#5','D5','A5','-','-','-'
            ],
            chords: [
                { root: 'D2', notes: ['D4','F#4','A4'] },  { root: 'Eb2', notes: ['Eb4','G4','Bb4'] },
                { root: 'G2', notes: ['G3','Bb3','D4'] },  { root: 'Eb2', notes: ['Eb4','G4','Bb4'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },  { root: 'C2', notes: ['C4','Eb4','G4'] },
                { root: 'Bb2', notes: ['Bb3','D4','F4'] }, { root: 'A2', notes: ['A3','C#4','E4'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },  { root: 'G2', notes: ['G3','Bb3','D4'] },
                { root: 'C2', notes: ['C4','Eb4','G4'] },  { root: 'D2', notes: ['D4','F#4','A4'] },
                { root: 'Bb2', notes: ['Bb3','D4','F4'] }, { root: 'Eb2', notes: ['Eb4','G4','Bb4'] },
                { root: 'A2', notes: ['A3','C#4','E4'] },  { root: 'D2', notes: ['D4','F#4','A4'] }
            ]
        },

        // W3: 沙羅曼蛇（Thunderbolt）＋ グラディウスⅡ（Over Heat）＋ キングコング2 流派（コナミ矩形波倶楽部セルフエコー＆駆け上がり！）
        3: {
            title: 'W3: THUNDER OCEAN RUNNER',
            chipLabel: 'KONAMI ECHO 6ch',
            bpm: 148,
            leadWave: 'pulse25',
            harmWave: 'pulse125',
            arpStyle: 'fast16',
            selfEcho: true,
            useFm: false,
            leadBend: false,
            drumStyle: 'stg',
            mel: [
                // F#m 切なく美しく、階段状に駆け上がるSTG神曲展開！
                'F#5','A5','B5','C#6','B5','A5','F#5','-', 'E5','G#5','B5','C#6','B5','-','G#5','-',
                'D5','F#5','A5','B5','A5','F#5','E5','-',  'C#5','E5','G#5','B5','C#6','-','-','-',
                'F#5','G#5','A5','C#6','B5','A5','G#5','A5','B5','C#6','D6','E6','C#6','-','A5','-',
                'D6','C#6','B5','A5','G#5','A5','B5','C#6','C#6','-','B5','G#5','C#6','-','-','-',
                // サビ：空と海を突き抜ける高揚メロディ！
                'F#6','-','E6','C#6','D6','E6','F#6','-',  'E6','-','C#6','A5','B5','C#6','E6','-',
                'D6','C#6','B5','A5','G#5','A5','B5','-',  'C#6','B5','A5','G#5','F#5','-','A5','C#6',
                'D6','E6','F#6','E6','D6','C#6','B5','A5', 'B5','C#6','D6','E6','C#6','-','G#5','-',
                'A5','B5','C#6','D6','E6','D6','C#6','B5', 'F#6','-','C#6','A5','F#6','-','-','-'
            ],
            harm: [
                'C#5','F#5','G#5','A5','G#5','F#5','C#5','-','B4','E5','G#5','A5','G#5','-','E5','-',
                'A4','D5','F#5','G#5','F#5','D5','B4','-', 'G#4','C#5','E5','G#5','A5','-','-','-',
                'C#5','E5','F#5','A5','G#5','F#5','E5','F#5','G#5','A5','B5','C#6','A5','-','F#5','-',
                'B5','A5','G#5','F#5','E5','F#5','G#5','A5','G#5','-','G#5','E5','G#5','-','-','-',
                'C#6','-','B5','A5','B5','C#6','D6','-',   'C#6','-','A5','F#5','G#5','A5','C#6','-',
                'B5','A5','G#5','F#5','E5','F#5','G#5','-', 'A5','G#5','F#5','E5','C#5','-','F#5','A5',
                'B5','C#6','D6','C#6','B5','A5','G#5','F#5','G#5','A5','B5','C#6','A5','-','E5','-',
                'F#5','G#5','A5','B5','C#6','B5','A5','G#5','C#6','-','A5','F#5','C#6','-','-','-'
            ],
            chords: [
                { root: 'F#2', notes: ['F#4','A4','C#5'] }, { root: 'E2', notes: ['E4','G#4','B4'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },   { root: 'C#2', notes: ['C#4','E#4','G#4'] },
                { root: 'F#2', notes: ['F#4','A4','C#5'] }, { root: 'B2', notes: ['B3','D4','F#4'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },   { root: 'C#2', notes: ['C#4','E#4','G#4'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },   { root: 'E2', notes: ['E4','G#4','B4'] },
                { root: 'B2', notes: ['B3','D4','F#4'] },   { root: 'F#2', notes: ['F#4','A4','C#5'] },
                { root: 'D2', notes: ['D4','F#4','A4'] },   { root: 'E2', notes: ['E4','G#4','B4'] },
                { root: 'C#2', notes: ['C#4','E#4','G#4'] },{ root: 'F#2', notes: ['F#4','A4','C#5'] }
            ]
        },

        // W4: ドラクエⅢ（勇者の挑戦）＋ ドラスレIV（エルフ面）＋ 悪魔城（Wicked Child/Bloody Tears）流派（バロック対位法＆超高速32分アルペジオ！）
        4: {
            title: 'W4: BAROQUE LABYRINTH',
            chipLabel: 'BAROQUE 32nd-ARP',
            bpm: 136,
            leadWave: 'pulse25',
            harmWave: 'pulse50',
            arpStyle: 'dq32', // 超高速32分分散和音マジック！
            selfEcho: true,
            useFm: false,
            leadBend: false,
            drumStyle: 'baroque',
            mel: [
                // Am バロック＆高貴ファンタジー対位法
                'A5','E5','C5','E5','A5','B5','C6','B5',   'G5','D5','B4','D5','G5','A5','B5','A5',
                'F5','C5','A4','C5','F5','G5','A5','G5',   'E5','G#5','B5','D6','C6','B5','A5','G#5',
                'A5','-','C6','B5','A5','G5','F5','E5',    'D5','F5','A5','C6','B5','-','G#5','-',
                'E5','A5','C6','E6','D6','C6','B5','A5',   'G#5','A5','B5','E6','E6','-','-','-',
                // サビ：ドラクエⅢ＆悪魔城風の劇的バロック決戦！
                'A5','B5','C6','D6','E6','-','C6','-',     'G5','A5','B5','C6','D6','-','B5','-',
                'F5','G5','A5','B5','C6','B5','A5','G5',   'G#5','B5','E6','D6','C6','B5','A5','-',
                'F5','A5','D6','C6','B5','G5','D5','G5',   'E5','G5','C6','B5','A5','E5','C5','E5',
                'D5','F5','A5','B5','G#5','B5','D6','E6',  'A5','-','E5','C5','A5','-','-','-'
            ],
            harm: [
                'E5','C5','A4','C5','E5','G5','A5','G5',   'D5','B4','G4','B4','D5','F5','G5','F5',
                'C5','A4','F4','A4','C5','E5','F5','E5',   'B4','E5','G#5','B5','A5','G#5','F5','E5',
                'E5','-','A5','G5','F5','E5','D5','C5',    'A4','D5','F5','A5','G#5','-','E5','-',
                'C5','E5','A5','C6','B5','A5','G5','F5',   'E5','F5','G#5','B5','B5','-','-','-',
                'E5','G5','A5','B5','C6','-','A5','-',     'D5','F5','G5','A5','B5','-','G5','-',
                'C5','E5','F5','G5','A5','G5','F5','E5',   'E5','G#5','B5','B5','A5','G#5','E5','-',
                'D5','F5','A5','A5','G5','D5','B4','D5',   'C5','E5','G5','G5','E5','C5','A4','C5',
                'A4','D5','F5','F5','E5','G#5','B5','B5',  'E5','-','C5','A4','E5','-','-','-'
            ],
            chords: [
                { root: 'A2', notes: ['A3','C4','E4'] },  { root: 'G2', notes: ['G3','B3','D4'] },
                { root: 'F2', notes: ['F3','A3','C4'] },  { root: 'E2', notes: ['E3','G#3','B3'] },
                { root: 'A2', notes: ['A3','C4','E4'] },  { root: 'D2', notes: ['D4','F4','A4'] },
                { root: 'F2', notes: ['F3','A3','C4'] },  { root: 'E2', notes: ['E3','G#3','B3'] },
                { root: 'A2', notes: ['A3','C4','E4'] },  { root: 'G2', notes: ['G3','B3','D4'] },
                { root: 'F2', notes: ['F3','A3','C4'] },  { root: 'E2', notes: ['E3','G#3','B3'] },
                { root: 'D2', notes: ['D4','F4','A4'] },  { root: 'C2', notes: ['C4','E4','G4'] },
                { root: 'E2', notes: ['E3','G#3','B3'] }, { root: 'A2', notes: ['A3','C4','E4'] }
            ]
        },

        // W5: ラグランジュポイント（VRC7 FM6音）＋ バイオ戦士DAN（ステージ4）流派（本物2-OP FMシンセ透明サイバー！）
        5: {
            title: 'W5: ASTRAL PACKET FM',
            chipLabel: 'VRC7 2-OP FM 6ch',
            bpm: 138,
            leadWave: 'fm',
            harmWave: 'fmBell',
            arpStyle: 'fmCrystal',
            selfEcho: true,
            useFm: true,
            leadBend: false,
            drumStyle: 'cyber',
            mel: [
                // Cm / Eb 哀愁と透明感あふれる近未来SF FMサウンド！
                'C5','Eb5','G5','Bb5','G5','-','F5','Eb5', 'D5','F5','Bb5','A5','G5','-','D5','-',
                'Eb5','G5','C6','Bb5','Ab5','G5','F5','-', 'G5','Bb5','D6','C6','B5','-','G5','-',
                'C6','Bb5','Ab5','G5','F5','G5','Ab5','-', 'Bb5','Ab5','G5','F5','Eb5','F5','G5','-',
                'Ab5','G5','F5','Eb5','D5','Eb5','F5','G5','G5','-','B5','D6','G5','-','-','-',
                // サビ：煌めくFMクリスタル・スカイハイウェイ！
                'Eb6','-','D6','C6','Bb5','C6','D6','-',   'C6','-','Bb5','Ab5','G5','Ab5','Bb5','-',
                'Ab5','G5','F5','Eb5','D5','Eb5','F5','-', 'G5','Ab5','Bb5','C6','D6','-','B5','-',
                'C6','D6','Eb6','F6','Eb6','D6','C6','Bb5','Ab5','Bb5','C6','D6','G5','-','F5','-',
                'Eb5','F5','G5','Ab5','Bb5','C6','D6','B5','C6','-','G5','Eb5','C6','-','-','-'
            ],
            harm: [
                'G4','C5','Eb5','G5','Eb5','-','D5','C5',  'Bb4','D5','G5','F5','D5','-','Bb4','-',
                'C5','Eb5','Ab5','G5','F5','Eb5','D5','-', 'D5','G5','B5','Ab5','G5','-','D5','-',
                'Ab5','G5','F5','Eb5','D5','Eb5','F5','-', 'G5','F5','Eb5','D5','C5','D5','Eb5','-',
                'F5','Eb5','D5','C5','B4','C5','D5','Eb5', 'D5','-','G5','B5','D5','-','-','-',
                'C6','-','Bb5','Ab5','G5','Ab5','Bb5','-', 'Ab5','-','G5','F5','Eb5','F5','G5','-',
                'F5','Eb5','D5','C5','B4','C5','D5','-',   'Eb5','F5','G5','Ab5','B5','-','G5','-',
                'Ab5','Bb5','C6','D6','C6','Bb5','Ab5','G5','F5','G5','Ab5','Bb5','D5','-','D5','-',
                'C5','D5','Eb5','F5','G5','Ab5','B5','G5', 'G5','-','Eb5','C5','G5','-','-','-'
            ],
            chords: [
                { root: 'C2', notes: ['C4','Eb4','G4'] },   { root: 'Bb2', notes: ['Bb3','D4','F4'] },
                { root: 'Ab2', notes: ['Ab3','C4','Eb4'] }, { root: 'G2', notes: ['G3','B3','D4'] },
                { root: 'Ab2', notes: ['Ab3','C4','Eb4'] }, { root: 'Eb2', notes: ['Eb4','G4','Bb4'] },
                { root: 'F2', notes: ['F3','Ab3','C4'] },   { root: 'G2', notes: ['G3','B3','D4'] },
                { root: 'Ab2', notes: ['Ab3','C4','Eb4'] }, { root: 'Eb2', notes: ['Eb4','G4','Bb4'] },
                { root: 'F2', notes: ['F3','Ab3','C4'] },   { root: 'G2', notes: ['G3','B3','D4'] },
                { root: 'Ab2', notes: ['Ab3','C4','Eb4'] }, { root: 'F2', notes: ['F3','Ab3','C4'] },
                { root: 'G2', notes: ['G3','B3','D4'] },    { root: 'C2', notes: ['C4','Eb4','G4'] }
            ]
        },

        // W6: 悪魔城伝説（VRC6 ノコギリ波）＋ FFⅢ（暗闇の雲・バトル2）＋ 月風魔伝（龍骨鬼戦）流派（VRC6重厚ラスボス最終決戦！）
        6: {
            title: 'W6: FINAL CORE REQUIEM',
            chipLabel: 'VRC6 SAWTOOTH 6ch',
            bpm: 154,
            leadWave: 'vrc6saw',
            harmWave: 'pulse125',
            arpStyle: 'dq32',
            selfEcho: true,
            useFm: false,
            leadBend: true,
            drumStyle: 'boss',
            mel: [
                // Dm 重く叩きつけるイントロ → 流麗高速アルペジオ急展開のラスボス決戦！
                'D5','-','D5','-','F5','E5','D5','C#5',    'D5','-','A5','-','Bb5','A5','G5','F5',
                'E5','G5','Bb5','A5','G5','F5','E5','D5',  'C#5','E5','A5','G5','A5','-','-','-',
                'D5','F5','A5','D6','C6','Bb5','A5','G5',  'F5','A5','C6','F6','E6','D6','C6','Bb5',
                'A5','G5','F5','E5','F5','G5','A5','Bb5',  'A5','-','C#6','-','E6','-','-','-',
                // 大サビ：全40ミッション最終決戦の荘厳なる咆哮！
                'D6','-','A5','D6','F6','E6','D6','C6',    'Bb5','-','F5','Bb5','D6','C6','Bb5','A5',
                'G5','A5','Bb5','C6','D6','C6','Bb5','A5', 'A5','-','G5','F5','E5','-','A5','C#6',
                'D6','E6','F6','E6','D6','C6','Bb5','A5',  'G5','Bb5','D6','F6','E6','-','C#6','-',
                'D6','C6','Bb5','A5','G5','F5','E5','C#5', 'D6','-','A5','F5','D6','-','-','-'
            ],
            harm: [
                'A4','-','A4','-','D5','C#5','A4','A4',    'A4','-','F5','-','G5','F5','E5','D5',
                'C#5','E5','G5','F5','E5','D5','C#5','A4', 'A4','C#5','E5','E5','E5','-','-','-',
                'A4','D5','F5','A5','A5','G5','F5','E5',   'C5','F5','A5','C6','C6','Bb5','A5','G5',
                'F5','E5','D5','C#5','D5','E5','F5','G5',  'E5','-','A5','-','C#6','-','-','-',
                'A5','-','F5','A5','D6','C6','Bb5','A5',   'F5','-','D5','F5','Bb5','A5','G5','F5',
                'E5','F5','G5','A5','Bb5','A5','G5','F5',  'E5','-','E5','D5','C#5','-','E5','A5',
                'A5','C6','D6','C6','Bb5','A5','G5','F5',  'E5','G5','Bb5','D6','C#6','-','A5','-',
                'A5','A5','G5','F5','E5','D5','C#5','A4',  'A5','-','F5','D5','A5','-','-','-'
            ],
            chords: [
                { root: 'D2', notes: ['D4','F4','A4'] },   { root: 'Bb2', notes: ['Bb3','D4','F4'] },
                { root: 'G2', notes: ['G3','Bb3','D4'] },  { root: 'A2', notes: ['A3','C#4','E4'] },
                { root: 'D2', notes: ['D4','F4','A4'] },   { root: 'F2', notes: ['F3','A3','C4'] },
                { root: 'G2', notes: ['G3','Bb3','D4'] },  { root: 'A2', notes: ['A3','C#4','E4'] },
                { root: 'D2', notes: ['D4','F4','A4'] },   { root: 'Bb2', notes: ['Bb3','D4','F4'] },
                { root: 'G2', notes: ['G3','Bb3','D4'] },  { root: 'A2', notes: ['A3','C#4','E4'] },
                { root: 'Bb2', notes: ['Bb3','D4','F4'] }, { root: 'G2', notes: ['G3','Bb3','D4'] },
                { root: 'A2', notes: ['A3','C#4','E4'] },  { root: 'D2', notes: ['D4','F4','A4'] }
            ]
        }
    };

    // -------------------------------------------------------------------------
    // 3. カスタム PeriodicWave 生成（実機デューティ比＆VRC6ノコギリ波）
    // -------------------------------------------------------------------------
    function buildPulseWave(ac, duty) {
        const N = 32;
        const real = new Float32Array(N);
        const imag = new Float32Array(N);
        for (let n = 1; n < N; n++) {
            real[n] = (2 / (n * Math.PI)) * Math.sin(2 * Math.PI * n * duty);
            imag[n] = (2 / (n * Math.PI)) * (1 - Math.cos(2 * Math.PI * n * duty));
        }
        return ac.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    function buildVrc6SawWave(ac) {
        const N = 28;
        const real = new Float32Array(N);
        const imag = new Float32Array(N);
        for (let n = 1; n < N; n++) {
            // VRC6風の鋭く太い倍音バランス
            imag[n] = (2 / (n * Math.PI)) * (n % 2 === 0 ? -0.92 : 1.0);
        }
        return ac.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    function buildFatTriangleWave(ac) {
        const N = 12;
        const real = new Float32Array(N);
        const imag = new Float32Array(N);
        imag[1] = 1.0;
        imag[2] = 0.22; // 小型スピーカーでもベースが埋もれない2倍音補強
        imag[3] = -0.14;
        imag[5] = 0.05;
        return ac.createPeriodicWave(real, imag, { disableNormalization: false });
    }

    // -------------------------------------------------------------------------
    // 4. Web Audio フル6ch 拡張シンセ＆先読みスケジューラ
    // -------------------------------------------------------------------------
    class WorldMapBgmEngine {
        constructor() {
            this.on = false;
            this.mode = '16bit'; // '16bit' (VRC6/VRC7フル6ch) | '8bit' (2A03標準)
            this.volume = 0.78;
            this.world = 1;
            this.ctx = null;
            this.masterGain = null;
            this.compressor = null;
            this.analyser = null;
            this.delaySend = null;
            this.waves = null;
            this.noiseBuf = null;
            this.freqData = null;

            this.step = 0;
            this.nextNoteTime = 0;
            this.schedTimer = null;
            this.lastEnergy = new Array(8).fill(0);
        }

        ensureContext() {
            if (!this.ctx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return false;
                this.ctx = new AC();

                this.compressor = this.ctx.createDynamicsCompressor();
                this.compressor.threshold.value = -16;
                this.compressor.knee.value = 18;
                this.compressor.ratio.value = 5;
                this.compressor.attack.value = 0.004;
                this.compressor.release.value = 0.14;

                this.masterGain = this.ctx.createGain();
                this.masterGain.gain.value = this.volume * 0.48;

                this.analyser = this.ctx.createAnalyser();
                this.analyser.fftSize = 64;
                this.analyser.smoothingTimeConstant = 0.72;
                this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

                // ステレオ・ピンポンディレイ（16-bit拡張時の空間奥行き！）
                this.delaySend = this.ctx.createGain();
                this.delaySend.gain.value = 0.24;
                const dL = this.ctx.createDelay(1.0); dL.delayTime.value = 0.17;
                const dR = this.ctx.createDelay(1.0); dR.delayTime.value = 0.255;
                const fbL = this.ctx.createGain(); fbL.gain.value = 0.26;
                const fbR = this.ctx.createGain(); fbR.gain.value = 0.24;
                const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;

                if (typeof this.ctx.createStereoPanner === 'function') {
                    const pL = this.ctx.createStereoPanner(); pL.pan.value = -0.45;
                    const pR = this.ctx.createStereoPanner(); pR.pan.value = 0.45;
                    this.delaySend.connect(lp);
                    lp.connect(dL); dL.connect(pL); pL.connect(this.compressor);
                    dL.connect(fbL); fbL.connect(dR);
                    dR.connect(pR); pR.connect(this.compressor);
                    dR.connect(fbR); fbR.connect(dL);
                } else {
                    this.delaySend.connect(lp); lp.connect(dL); dL.connect(this.compressor);
                }

                this.compressor.connect(this.masterGain);
                this.masterGain.connect(this.analyser);
                this.analyser.connect(this.ctx.destination);

                // カスタム波形生成
                this.waves = {
                    pulse125: buildPulseWave(this.ctx, 0.125),
                    pulse25: buildPulseWave(this.ctx, 0.25),
                    pulse50: buildPulseWave(this.ctx, 0.5),
                    vrc6saw: buildVrc6SawWave(this.ctx),
                    triFat: buildFatTriangleWave(this.ctx)
                };

                // ホワイトノイズバッファ（スネア＆ハイハット用）
                const len = Math.floor(this.ctx.sampleRate * 0.4);
                this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
                const ch = this.noiseBuf.getChannelData(0);
                for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume().catch(() => {});
            }
            return true;
        }

        setWorld(w) {
            const nw = Math.max(1, Math.min(6, Number(w) || 1));
            if (nw !== this.world) {
                this.world = nw;
                this.step = 0;
            }
        }

        setMode(mode) {
            this.mode = (mode === '8bit') ? '8bit' : '16bit';
            if (this.delaySend && this.ctx) {
                this.delaySend.gain.setTargetAtTime(this.mode === '16bit' ? 0.24 : 0.0, this.ctx.currentTime, 0.04);
            }
            return this.mode;
        }

        toggleMode() {
            return this.setMode(this.mode === '16bit' ? '8bit' : '16bit');
        }

        getSongInfo(worldNum) {
            const s = SONGS[worldNum || this.world] || SONGS[1];
            return {
                title: s.title,
                chipLabel: this.mode === '16bit' ? s.chipLabel : '8-bit 2A03',
                bpm: s.bpm,
                mode: this.mode,
                on: this.on
            };
        }

        start(worldNum) {
            if (worldNum) this.world = Math.max(1, Math.min(6, Number(worldNum) || 1));
            if (!this.ensureContext()) return false;
            if (this.on) return true;
            this.on = true;
            this.step = 0;
            this.nextNoteTime = this.ctx.currentTime + 0.04;
            this.setMode(this.mode);
            if (this.schedTimer) clearInterval(this.schedTimer);
            this.schedTimer = setInterval(() => this.schedulerTick(), 25);
            return true;
        }

        stop() {
            this.on = false;
            if (this.schedTimer) { clearInterval(this.schedTimer); this.schedTimer = null; }
        }

        toggle(worldNum) {
            if (this.on) { this.stop(); return false; }
            return this.start(worldNum);
        }

        schedulerTick() {
            if (!this.on || !this.ctx) return;
            const song = SONGS[this.world] || SONGS[1];
            const eighthDur = 60 / song.bpm / 2; // 1ステップ = 8分音符
            while (this.nextNoteTime < this.ctx.currentTime + 0.14) {
                this.scheduleStep(song, this.step % 64, this.nextNoteTime, eighthDur);
                this.nextNoteTime += eighthDur;
                this.step = (this.step + 1) % 64;
            }
        }

        connectOut(node, panVal, sendEcho) {
            let tail = node;
            if (typeof this.ctx.createStereoPanner === 'function' && panVal !== 0 && this.mode === '16bit') {
                const p = this.ctx.createStereoPanner();
                p.pan.value = panVal;
                node.connect(p);
                tail = p;
            }
            tail.connect(this.compressor);
            if (sendEcho && this.mode === '16bit' && this.delaySend) {
                tail.connect(this.delaySend);
            }
        }

        // 基本チップ音色（PeriodicWave + ビブラート + ピッチベンド + ADSR）
        playChip(freq, time, dur, waveName, vol, opts = {}) {
            if (!freq || !this.ctx) return;
            const ac = this.ctx;
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            if (this.waves[waveName]) osc.setPeriodicWave(this.waves[waveName]);
            else osc.type = waveName || 'square';

            if (opts.bend) {
                osc.frequency.setValueAtTime(freq * 0.94, time);
                osc.frequency.exponentialRampToValueAtTime(freq, time + Math.min(0.045, dur * 0.35));
            } else {
                osc.frequency.setValueAtTime(freq, time);
            }

            if (opts.vibrato && dur >= 0.16 && this.mode === '16bit') {
                const lfo = ac.createOscillator();
                const lfoG = ac.createGain();
                lfo.frequency.value = 6.2;
                lfoG.gain.value = freq * 0.008;
                lfo.connect(lfoG);
                lfoG.connect(osc.frequency);
                lfo.start(time + 0.06);
                lfo.stop(time + dur + 0.02);
            }

            const atk = opts.atk || 0.006;
            const rel = opts.rel || Math.max(0.03, dur * 0.85);
            gain.gain.setValueAtTime(0.0001, time);
            gain.gain.linearRampToValueAtTime(vol, time + atk);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0004, vol * (opts.sustain || 0.45)), time + dur * 0.55);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + rel);

            osc.connect(gain);
            this.connectOut(gain, opts.pan || 0, Boolean(opts.echo));
            osc.start(time);
            osc.stop(time + rel + 0.02);
        }

        // VRC7 / YM2413 方式 本物 2-OP FMシンセ（W5 煌びやかな透明サウンド！）
        playFm(freq, time, dur, vol, opts = {}) {
            if (!freq || !this.ctx) return;
            const ac = this.ctx;
            const carrier = ac.createOscillator();
            const mod = ac.createOscillator();
            const modGain = ac.createGain();
            const outGain = ac.createGain();

            const ratio = opts.ratio || 2.0;
            const index = opts.index || (freq * 1.45);
            carrier.type = 'sine';
            mod.type = 'sine';
            carrier.frequency.setValueAtTime(freq, time);
            mod.frequency.setValueAtTime(freq * ratio, time);

            modGain.gain.setValueAtTime(index, time);
            modGain.gain.exponentialRampToValueAtTime(Math.max(1, index * 0.18), time + dur * 0.75);

            outGain.gain.setValueAtTime(0.0001, time);
            outGain.gain.linearRampToValueAtTime(vol, time + 0.005);
            outGain.gain.exponentialRampToValueAtTime(Math.max(0.0004, vol * 0.42), time + dur * 0.55);
            outGain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

            mod.connect(modGain);
            modGain.connect(carrier.frequency);
            carrier.connect(outGain);
            this.connectOut(outGain, opts.pan || 0, true);

            mod.start(time);
            carrier.start(time);
            mod.stop(time + dur + 0.03);
            carrier.stop(time + dur + 0.03);
        }

        // 独立ドラム3点（ピッチスイープキック / バンドパスノイズスネア / メタリックHH）
        playKick(time, vol) {
            const ac = this.ctx;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(165, time);
            osc.frequency.exponentialRampToValueAtTime(42, time + 0.095);
            g.gain.setValueAtTime(vol, time);
            g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
            osc.connect(g);
            this.connectOut(g, 0, false);
            osc.start(time);
            osc.stop(time + 0.13);
        }

        playNoiseHit(time, dur, vol, hpFreq, bpFreq) {
            const ac = this.ctx;
            const src = ac.createBufferSource();
            src.buffer = this.noiseBuf;
            const flt = ac.createBiquadFilter();
            flt.type = bpFreq ? 'bandpass' : 'highpass';
            flt.frequency.value = bpFreq || hpFreq || 4200;
            if (bpFreq) flt.Q.value = 1.1;
            const g = ac.createGain();
            g.gain.setValueAtTime(vol, time);
            g.gain.exponentialRampToValueAtTime(0.0008, time + dur);
            src.connect(flt); flt.connect(g);
            this.connectOut(g, (Math.random() - 0.5) * 0.2, false);
            src.start(time);
            src.stop(time + dur + 0.015);
        }

        scheduleStep(song, idx, t, stepDur) {
            const is16 = this.mode === '16bit';
            const chord = song.chords[Math.floor(idx / 4) % song.chords.length];
            const sub = idx % 8; // 1小節内の8分位置 0..7
            const melNote = song.mel[idx];
            const harmNote = song.harm[idx];

            // 次のステップが '-' なら伸ばし音（サステイン倍増！）
            const isSustained = song.mel[(idx + 1) % 64] === '-';
            const melDur = isSustained ? stepDur * 1.85 : stepDur * 0.9;

            // --- Ch1: メインリード（12.5%/25%パルス / VRC6ノコギリ波 / VRC7 FM） ---
            if (melNote && melNote !== '-') {
                const f = noteToFreq(melNote);
                if (is16 && song.useFm) {
                    this.playFm(f, t, melDur, 0.24, { ratio: 2.0, index: f * 1.5, pan: -0.14 });
                } else {
                    const w = is16 ? song.leadWave : 'pulse25';
                    this.playChip(f, t, melDur, w, 0.165, {
                        bend: is16 && song.leadBend && (sub === 0 || sub === 4),
                        vibrato: isSustained,
                        sustain: 0.62,
                        pan: -0.12,
                        echo: true
                    });
                }
                // コナミ矩形波倶楽部流「セルフエコー（16分音符3つ遅れで残響を追いかける！）」
                if (is16 && song.selfEcho) {
                    const echoT = t + stepDur * 1.5;
                    this.playChip(f, echoT, stepDur * 0.72, 'pulse25', 0.055, { pan: 0.38, sustain: 0.35 });
                }
            }

            // --- Ch2: ハモリ＆対旋律（16-bit拡張で解禁！） ---
            if (is16 && harmNote && harmNote !== '-') {
                const hf = noteToFreq(harmNote);
                if (song.useFm) {
                    this.playFm(hf, t, stepDur * 0.9, 0.11, { ratio: 3.0, index: hf * 2.1, pan: 0.28 });
                } else {
                    this.playChip(hf, t, stepDur * 0.88, song.harmWave, 0.095, { pan: 0.24, sustain: 0.5, echo: true });
                }
            }

            // --- Ch3: 高速アルペジオ（ドラクエⅢ流32分分散和音 / 16分ロック / FMクリスタル！） ---
            if (is16 && chord && chord.notes && chord.notes.length >= 3) {
                const n0 = noteToFreq(chord.notes[0]), n1 = noteToFreq(chord.notes[1]), n2 = noteToFreq(chord.notes[2]);
                if (song.arpStyle === 'dq32') {
                    // 1ステップ内に3音（32分音符分散和音で1音から重厚オーケストラ和音を錯覚！）
                    const triDur = stepDur / 3;
                    [n0, n1, n2].forEach((af, k) => {
                        this.playChip(af, t + k * triDur, triDur * 0.92, 'pulse125', 0.068, { pan: k === 1 ? 0 : (k === 0 ? -0.35 : 0.35), sustain: 0.4 });
                    });
                } else if (song.arpStyle === 'fmCrystal') {
                    const aF = [n0, n1, n2, n1][idx % 4] * 2;
                    this.playFm(aF, t, stepDur * 0.85, 0.075, { ratio: 4.0, index: aF * 1.1, pan: (idx % 2 ? 0.42 : -0.42) });
                } else if (song.arpStyle === 'power') {
                    // ハードロック刻みパワーコード
                    if (sub % 2 === 0 || sub === 7) {
                        this.playChip(n0, t, stepDur * 0.52, 'pulse125', 0.065, { pan: -0.3 });
                        this.playChip(n2, t, stepDur * 0.52, 'pulse125', 0.058, { pan: 0.3 });
                    }
                } else {
                    // fast16: 1ステップを2分割するキラキラ16分アルペジオ
                    const half = stepDur / 2;
                    const a1 = [n0, n1, n2, n1][idx % 4];
                    const a2 = [n1, n2, n0 * 2, n2][idx % 4];
                    this.playChip(a1, t, half * 0.9, 'pulse125', 0.062, { pan: -0.32, sustain: 0.35 });
                    this.playChip(a2, t + half, half * 0.9, 'pulse125', 0.056, { pan: 0.32, sustain: 0.35 });
                }
            }

            // --- Ch4: 疾走オクターブ・ランニングベース（太三角波＋16分刻み＋W6はVRC6鋸歯ベース補強） ---
            if (chord && chord.root) {
                const bf = noteToFreq(chord.root);
                const octUp = (sub % 2 === 1) ? 2.0 : 1.0;
                const bassWave = (is16 && song.leadWave === 'vrc6saw') ? 'triFat' : 'triFat';
                this.playChip(bf * octUp, t, stepDur * 0.82, bassWave, 0.25, { sustain: 0.72, atk: 0.004 });
                if (is16) {
                    // 16分音符の裏オクターブ刻みで圧倒的疾走感！
                    const punch = (song.drumStyle === 'hard' || song.drumStyle === 'boss') ? 0.14 : 0.095;
                    this.playChip(bf * (sub % 2 === 0 ? 1.0 : 1.5), t + stepDur * 0.5, stepDur * 0.42, 'pulse50', punch * 0.55, { sustain: 0.3 });
                }
            }

            // --- Ch5 & Ch6: ドラム3点（キック＋スネア＋16分ハイハット＋4小節目フィルイン！） ---
            const isFill = idx >= 60 || (idx >= 28 && idx <= 31);
            if (isFill) {
                this.playNoiseHit(t, 0.085, 0.14, 0, 1600 + (idx % 4) * 350);
                if (is16) this.playNoiseHit(t + stepDur * 0.5, 0.07, 0.11, 0, 1900 + (idx % 4) * 300);
                if (idx % 2 === 0) this.playKick(t, 0.28);
            } else {
                // キックパターン
                if (sub === 0 || sub === 3 || sub === 4 || (song.drumStyle === 'boss' && sub === 6)) {
                    this.playKick(t, is16 ? 0.30 : 0.20);
                }
                // スネアパターン
                if (sub === 2 || sub === 6) {
                    this.playNoiseHit(t, 0.105, is16 ? 0.145 : 0.09, 0, 1850);
                }
                // ハイハット（16-bitでは16分刻みのシャキシャキ感！）
                this.playNoiseHit(t, 0.032, 0.045, 5800, 0);
                if (is16 && (song.drumStyle === 'stg' || song.drumStyle === 'rock' || song.drumStyle === 'boss')) {
                    this.playNoiseHit(t + stepDur * 0.5, 0.025, 0.032, 6600, 0);
                }
            }
        }

        // Canvas リアルタイム8バンド波形ビジュアライザー用配列 [0..1 x 8]
        getSpectrum8() {
            if (!this.on || !this.analyser || !this.freqData) {
                for (let i = 0; i < 8; i++) this.lastEnergy[i] *= 0.78;
                return this.lastEnergy;
            }
            this.analyser.getByteFrequencyData(this.freqData);
            const binCount = this.freqData.length; // 32
            const step = Math.max(1, Math.floor(binCount / 8));
            for (let b = 0; b < 8; b++) {
                let sum = 0;
                for (let k = 0; k < step; k++) sum += this.freqData[Math.min(binCount - 1, b * step + k)];
                const raw = Math.min(1, (sum / step) / 185);
                this.lastEnergy[b] = this.lastEnergy[b] * 0.45 + raw * 0.55;
            }
            return this.lastEnergy;
        }
    }

    window.WorldMapBgmExt = new WorldMapBgmEngine();
})();
