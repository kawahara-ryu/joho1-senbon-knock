/**
 * 共通テスト前夜の電脳千本ノック — 収録問題バンク（全36問：各ジャンル12問）
 * 過去問DB（2021〜2026本試・追試・進研模試）頻出TOP3構造をオリジナル数値・設定へ翻案
 * - calc  : ビット・画像・音・圧縮 計算即答（12問）
 * - dncl  : DNCL 5行ミニコード 即トレース（12問・全問トレース表データ付）
 * - trap  : 著作権・NW・統計 ひっかけ正誤（12問）
 */
const SENBON_QUESTIONS = [
    // ==================== 🔢 計算ノック (12問) ====================
    {
        id: 'calc-01',
        genre: 'calc',
        tag: 'ビット表現',
        title: '7本LEDの表現パターン数',
        prompt: '下図のように独立に点灯・消灯できる7本のLEDランプを使って文字や記号を表すとき、<strong>全部で何通り</strong>のパターンを表現できるか？（全消灯も含む）',
        visual: '<svg viewBox="0 0 220 96" style="max-width:220px; width:100%; height:auto;"><rect x="76" y="10" width="44" height="8" rx="4" fill="#FACC15"/><rect x="68" y="18" width="8" height="28" rx="4" fill="#00F0FF"/><rect x="120" y="18" width="8" height="28" rx="4" fill="#00F0FF"/><rect x="76" y="46" width="44" height="8" rx="4" fill="#FF2E93"/><rect x="68" y="54" width="8" height="28" rx="4" fill="#00F0FF"/><rect x="120" y="54" width="8" height="28" rx="4" fill="#00F0FF"/><rect x="76" y="82" width="44" height="8" rx="4" fill="#FACC15"/><text x="150" y="42" fill="#E2E8F0" font-size="11" font-weight="bold">LED × 7本</text><text x="150" y="60" fill="#94A3B8" font-size="10">各 0(消) / 1(点)</text></svg>',
        formula: 'nビット（独立スイッチn個）の表現数 ＝ 2ⁿ 通り',
        opts: ['128通り', '127通り', '64通り', '14通り'],
        ans: 0,
        exp: '1本あたり2通り（点灯/消灯）なので、積の法則より 2⁷ ＝ 128通り。全消灯（0000000）をうっかり引き算して127にするのが定番の罠だぞ！'
    },
    {
        id: 'calc-02',
        genre: 'calc',
        tag: '画像データ量',
        title: '縦横を半分に縮小した画像サイズ',
        prompt: '下図のように、非圧縮のフルカラー画像（24ビット）の<strong>縦と横の画素数をそれぞれ半分（1/2）</strong>にすると、データ量は元の何倍になるか？',
        visual: '<svg viewBox="0 0 280 96" style="max-width:280px; width:100%; height:auto;"><rect x="18" y="14" width="88" height="64" fill="rgba(0,240,255,0.18)" stroke="#00F0FF" stroke-width="2"/><line x1="62" y1="14" x2="62" y2="78" stroke="#00F0FF" stroke-dasharray="3 3"/><line x1="18" y1="46" x2="106" y2="46" stroke="#00F0FF" stroke-dasharray="3 3"/><text x="62" y="92" text-anchor="middle" fill="#94A3B8" font-size="10">元画像 (縦H × 横W)</text><text x="140" y="52" text-anchor="middle" fill="#FACC15" font-size="16" font-weight="bold">→</text><rect x="176" y="30" width="44" height="32" fill="rgba(255,46,147,0.28)" stroke="#FF2E93" stroke-width="2"/><text x="198" y="50" text-anchor="middle" fill="#FFF" font-size="10" font-weight="bold">縮小後</text><text x="198" y="92" text-anchor="middle" fill="#FDA4AF" font-size="10">縦H/2 × 横W/2</text></svg>',
        formula: '総画素数 ＝ 縦 × 横 → 縦1/2 × 横1/2 ＝ 面積 1/4倍',
        opts: ['1/4倍', '1/2倍', '1/8倍', '1/3倍'],
        ans: 0,
        exp: '「縦も横も半分」なので画素数は (1/2) × (1/2) ＝ 1/4倍！1/2と即答するひっかけに気をつけよう。'
    },
    {
        id: 'calc-03',
        genre: 'calc',
        tag: '画像データ量',
        title: 'フルカラー画像のバイト数計算',
        prompt: '下表の仕様で画像を非圧縮保存したときのデータ量は何KBか？（1KB ＝ 1,000B とする）',
        visual: '<table><tr><th>縦の画素数</th><th>横の画素数</th><th>色深度（RGB各8bit）</th></tr><tr><td class="mono">100 画素</td><td class="mono">200 画素</td><td class="mono" style="color:#FACC15;">24 bit / 画素</td></tr></table>',
        formula: 'データ量(B) ＝ 総画素数 × (色深度bit ÷ 8)',
        opts: ['60 KB', '480 KB', '20 KB', '600 KB'],
        ans: 0,
        exp: '総画素数＝100×200＝20,000画素。24bit＝3バイトなので、20,000×3＝60,000B＝60KB！「÷8」を忘れると480KBを選んでしまうぞ！'
    },
    {
        id: 'calc-04',
        genre: 'calc',
        tag: '音のデジタル化',
        title: 'PCM音声のデータ量計算',
        prompt: '下表のPCM録音設定で音を録音したときの非圧縮データ量は？（1KB ＝ 1,000B）',
        visual: '<table><tr><th>標本化周波数</th><th>量子化ビット数</th><th>チャンネル</th><th>録音時間</th></tr><tr><td class="mono">10,000 Hz</td><td class="mono" style="color:#FACC15;">8 bit</td><td class="mono">1 ch (モノラル)</td><td class="mono">10 秒</td></tr></table>',
        formula: '音声(B) ＝ 標本化周波数(Hz) × 量子化bit × ch数 × 秒 ÷ 8',
        opts: ['100 KB', '800 KB', '200 KB', '10 KB'],
        ans: 0,
        exp: '10,000 × 8 × 1 × 10 ÷ 8 ＝ 100,000B ＝ 100KB！ステレオ(2ch)なら2倍の200KBになる点も要チェック。'
    },
    {
        id: 'calc-05',
        genre: 'calc',
        tag: '標本化定理',
        title: '元の波を復元できる最低サンプリング周波数',
        prompt: '最高周波数 <strong>20 kHz</strong> の音声信号を劣化なく元の波形に復元するために必要な、標本化周波数の<strong>理論上の下限</strong>（標本化定理）は？',
        formula: '標本化定理：元の最高周波数の「2倍」より高く標本化する',
        opts: ['40 kHz（2倍）', '20 kHz（1倍）', '10 kHz（半分）', '80 kHz（4倍）'],
        ans: 0,
        exp: '1周期の山と谷を拾うには最低「2倍」の頻度でサンプリングする必要がある（CDが44.1kHzなのは人間の可聴上限20kHzの2倍超だから！）。'
    },
    {
        id: 'calc-06',
        genre: 'calc',
        tag: '2進数・16進数',
        title: '2進数 10110110 を16進数へ秒速変換',
        prompt: '下のビット配置表が示す8ビットの2進数を<strong>16進数（2桁）</strong>で表したものはどれか？',
        visual: '<table><tr><th colspan="4">上位4bit（重み 8・4・2・1）</th><th colspan="4">下位4bit（重み 8・4・2・1）</th></tr><tr class="mono" style="font-size:1rem; color:#00F0FF; font-weight:900;"><td>1</td><td>0</td><td>1</td><td>1</td><td>0</td><td>1</td><td>1</td><td>0</td></tr></table>',
        formula: '2進4桁 ＝ 16進1桁（重み 8・4・2・1、10=A, 11=B, …, 15=F）',
        opts: ['B6', 'A6', 'B5', 'C6'],
        ans: 0,
        exp: '上位4bit 1011 ＝ 8+2+1 ＝ 11 → B。下位4bit 0110 ＝ 4+2 ＝ 6。くっつけて「B6」！4ビット区切りが最速。'
    },
    {
        id: 'calc-07',
        genre: 'calc',
        tag: '2の補数',
        title: '4ビットの2の補数表現で「-5」',
        prompt: '負の数を<strong>4ビットの2の補数</strong>で表すとき、10進数の <strong>-5</strong> はどれになるか？',
        formula: '2の補数 ＝ 正の2進数 → 全ビット反転 → ＋1',
        opts: ['1011', '1010', '1101', '0101'],
        ans: 0,
        exp: '+5 は 0101 → 全ビット反転で 1010（これが1の補数！）→ さらに +1 して 1011！+1忘れで 1010 を選ぶのが定番の罠。'
    },
    {
        id: 'calc-08',
        genre: 'calc',
        tag: 'シフト演算',
        title: '左2ビットシフトで何倍？',
        prompt: '正の整数を表す2進数（桁あふれしないものとする）を、<strong>左に2ビットシフト</strong>して右端に0を2つ入れると、値は元の何倍になるか？',
        formula: '左に k ビットシフト ＝ 2ᵏ 倍 ／ 右シフト ＝ ÷ 2ᵏ',
        opts: ['4倍', '2倍', '8倍', '1/4倍'],
        ans: 0,
        exp: '2進数は1桁左へずれるごとに2倍！2ビット左シフトなら 2² ＝ 4倍になる（10進数で末尾に00をつけると100倍になるのと同じ原理）。'
    },
    {
        id: 'calc-09',
        genre: 'calc',
        tag: 'データ圧縮',
        title: '圧縮率の計算（分母・分子に注意）',
        prompt: '下図のように <strong>200 ビット</strong> のデータをハフマン符号で圧縮したら <strong>148 ビット</strong> になった。このときの<strong>圧縮率</strong>は？（圧縮率 ＝ 圧縮後 ÷ 圧縮前 × 100）',
        visual: '<svg viewBox="0 0 300 76" style="max-width:300px; width:100%; height:auto;"><text x="6" y="22" fill="#94A3B8" font-size="10">圧縮前</text><rect x="52" y="10" width="200" height="18" rx="4" fill="#475569"/><text x="258" y="23" fill="#E2E8F0" font-size="10" font-weight="bold">200bit</text><text x="6" y="54" fill="#A3E635" font-size="10">圧縮後</text><rect x="52" y="42" width="148" height="18" rx="4" fill="#22C55E"/><text x="206" y="55" fill="#A3E635" font-size="10" font-weight="bold">148bit</text></svg>',
        formula: '圧縮率(%) ＝ (圧縮後 ÷ 圧縮前) × 100（小さいほど高圧縮！）',
        opts: ['74%', '26%', '135%', '52%'],
        ans: 0,
        exp: '148 ÷ 200 × 100 ＝ 74%！26%は「削減率（減った割合）」なので、問題文が「圧縮率」か「削減率」かを必ず確認しよう！'
    },
    {
        id: 'calc-10',
        genre: 'calc',
        tag: 'ハフマン符号',
        title: '可変長ハフマン符号のデータ量',
        prompt: '下表の出現回数とハフマン符号で 8文字（<code>AIAIGASA</code>）を符号化すると、固定長（1文字2bit＝計16bit）と比べて<strong>何ビット削減</strong>できるか？',
        visual: '<table><tr><th>文字</th><th>A</th><th>I</th><th>G</th><th>S</th></tr><tr><td>出現回数</td><td>4回</td><td>2回</td><td>1回</td><td>1回</td></tr><tr><td>ハフマン符号</td><td class="mono">0</td><td class="mono">10</td><td class="mono">110</td><td class="mono">111</td></tr></table>',
        formula: '総ビット数 ＝ Σ(各文字の出現回数 × ビット長)',
        opts: ['2ビット削減（計14bit）', '4ビット削減（計12bit）', '6ビット削減（計10bit）', '0ビット（変化なし）'],
        ans: 0,
        exp: 'A(4回×1bit)＋I(2回×2bit)＋G(1回×3bit)＋S(1回×3bit) ＝ 4+4+3+3 ＝ 14bit。固定長16bit − 14bit ＝ 2ビット削減！'
    },
    {
        id: 'calc-11',
        genre: 'calc',
        tag: '通信速度',
        title: '100MBのファイル転送にかかる時間',
        prompt: '実効速度 <strong>80 Mbps</strong>（メガビット毎秒）の回線で、<strong>100 MB</strong>（メガバイト）のファイルをダウンロードすると何秒かかるか？（1B ＝ 8bit）',
        formula: '転送時間(秒) ＝ ファイルサイズ(bit) ÷ 回線速度(bps)',
        opts: ['10秒', '1.25秒', '80秒', '0.8秒'],
        ans: 0,
        exp: '100 MB ＝ 100 × 8 ＝ 800 Mbit！これを 80 Mbps で割ると 800 ÷ 80 ＝ 10秒。Bとb（大文字バイトと小文字ビット）の8倍換算を忘れると1.25秒になるぞ！'
    },
    {
        id: 'calc-12',
        genre: 'calc',
        tag: '動画データ量',
        title: '動画のデータ量（フレームレート）',
        prompt: '1フレームあたり <strong>2 MB</strong> の静止画を <strong>30 fps</strong>（1秒間に30コマ）で <strong>10秒間</strong> 記録した非圧縮動画のデータ量は？（音声は除く）',
        formula: '動画データ量 ＝ 1フレーム容量 × fps × 秒数',
        opts: ['600 MB', '60 MB', '200 MB', '300 MB'],
        ans: 0,
        exp: '1秒あたり 2MB × 30コマ ＝ 60MB。これが10秒続くので 60 × 10 ＝ 600MB！fps＝1秒間のコマ数（Frames Per Second）。'
    },

    // ==================== 💻 DNCL即トレース (12問) ====================
    {
        id: 'dncl-01',
        genre: 'dncl',
        tag: '配列添字',
        title: '0始まり配列の要素参照',
        prompt: '次のDNCLプログラム（添字は<strong>0始まり</strong>）を実行したとき、表示される値はどれか？',
        code: 'A ← [12, 25, 38, 41, 59]\ni ← 1\n表示する(A[i] + A[i + 2])',
        formula: '0始まり配列：A[0]=先頭、A[1]=2番目、A[3]=4番目',
        opts: ['66', '50', '83', '79'],
        ans: 0,
        exp: '0始まりなので A[1] ＝ 25、A[1+2] ＝ A[3] ＝ 41。合計 25 + 41 ＝ 66！1始まりと勘違いすると 12+38=50 を選んでしまうぞ。',
        traceSteps: [
            { step: 1, vars: 'A=[12,25,38,41,59], i=1', note: '配列と添字 i を初期化' },
            { step: 2, vars: 'A[1]=25, A[3]=41', note: '0始まりで2番目(25)と4番目(41)を取得' },
            { step: 3, vars: '出力 = 66', note: '25 + 41 = 66 を表示して終了' }
        ]
    },
    {
        id: 'dncl-02',
        genre: 'dncl',
        tag: 'ループ回数',
        title: 'forループの最終合計',
        prompt: '次のDNCLプログラムを実行したとき、最後に表示される <code>s</code> の値は？',
        code: 's ← 0\ni を 2 から 8 まで 2 ずつ増やしながら繰り返す:\n    s ← s + i\n表示する(s)',
        formula: '初期値2から終了値8まで2刻み → i = 2, 4, 6, 8（終了値も含む！）',
        opts: ['20', '12', '18', '22'],
        ans: 0,
        exp: 'DNCLの「から〜まで」は<strong>終了値8を含む</strong>！i は 2, 4, 6, 8 と4回動くので 2+4+6+8 ＝ 20。8を含めないと12になる罠！',
        traceSteps: [
            { step: 1, vars: 'i=2, s=2', note: '0 + 2 = 2' },
            { step: 2, vars: 'i=4, s=6', note: '2 + 4 = 6' },
            { step: 3, vars: 'i=6, s=12', note: '6 + 6 = 12' },
            { step: 4, vars: 'i=8, s=20', note: '12 + 8 = 20（8まで含む！）→ 20を表示' }
        ]
    },
    {
        id: 'dncl-03',
        genre: 'dncl',
        tag: '整数除算・剰余',
        title: '商（÷の整数部）と余り（%）のコンボ',
        prompt: '次のDNCLプログラムを実行したとき、表示される数値の組はどれか？（<code>%</code> は余り、<code>÷の整数部</code> は商とする）',
        code: 'x ← 27\na ← x ÷ 4 の整数部\nb ← x % 4\n表示する(a, b)',
        formula: '27 ＝ 4 × 6 ＋ 3 → 商 a = 6、余り b = 3',
        opts: ['6, 3', '7, 3', '6, 75', '3, 6'],
        ans: 0,
        exp: '27 ÷ 4 ＝ 6 あまり 3。よって商の整数部 a ＝ 6、余り b ＝ 3。四捨五入ではなく「切り捨て（整数部）」になるのがポイント！',
        traceSteps: [
            { step: 1, vars: 'x=27', note: 'xに27を代入' },
            { step: 2, vars: 'a=6', note: '27 ÷ 4 = 6.75 の整数部 → 6' },
            { step: 3, vars: 'b=3', note: '27 を 4 で割った余り → 3。出力: 6, 3' }
        ]
    },
    {
        id: 'dncl-04',
        genre: 'dncl',
        tag: '条件反復・break',
        title: '抜ける（break）で早期終了するループ',
        prompt: '次のDNCLプログラムを実行したとき、最後に表示される <code>total</code> の値は？',
        code: 'A ← [4, 7, 5, 9, 3]  # 添字0〜4\ntotal ← 0\ni を 0 から 4 まで 1 ずつ増やしながら繰り返す:\n    もし total + A[i] > 15 ならば:\n        抜ける\n    total ← total + A[i]\n表示する(total)',
        formula: '加算する前に条件判定 → 15を超える直前でループ脱出！',
        opts: ['11', '16', '20', '15'],
        ans: 0,
        exp: 'i=0: 0+4=4(<=15)→total=4。i=1: 4+7=11(<=15)→total=11。i=2: 11+5=16(>15)→加算せず即「抜ける」！答えは11だ！',
        traceSteps: [
            { step: 1, vars: 'i=0, A[0]=4', note: '0+4=4 <= 15 → total ← 4' },
            { step: 2, vars: 'i=1, A[1]=7', note: '4+7=11 <= 15 → total ← 11' },
            { step: 3, vars: 'i=2, A[2]=5', note: '11+5=16 > 15 → 抜ける！(totalは11のまま)' }
        ]
    },
    {
        id: 'dncl-05',
        genre: 'dncl',
        tag: '値交換スワップ',
        title: '一時変数tempを忘れたバグの結果',
        prompt: '2つの変数 <code>x</code> と <code>y</code> の値を入れ替えようとしたが、<strong>一時変数を使わず</strong>次のように書いてしまった。実行後の <code>x, y</code> は？',
        code: 'x ← 10\ny ← 30\nx ← y\ny ← x\n表示する(x, y)',
        formula: '正しいスワップは temp ← x, x ← y, y ← temp の3行！',
        opts: ['30, 30', '30, 10', '10, 10', '10, 30'],
        ans: 0,
        exp: '3行目「x ← y」で x が 30 に上書きされ、元の 10 が消滅！4行目「y ← x」でも 30 が入るので両方 30, 30 になる！',
        traceSteps: [
            { step: 1, vars: 'x=10, y=30', note: '初期状態' },
            { step: 2, vars: 'x=30, y=30', note: 'x ← y で x が30になり10が消滅！' },
            { step: 3, vars: 'x=30, y=30', note: 'y ← x をしても 30, 30 のまま出力' }
        ]
    },
    {
        id: 'dncl-06',
        genre: 'dncl',
        tag: '初期化の位置罠',
        title: 'ループの中に初期化を書いてしまったバグ',
        prompt: '配列の合計を求めたいのに、<code>s ← 0</code> の位置を間違えてしまった。次のプログラムが表示する値は？',
        code: 'A ← [5, 10, 15, 20]  # 添字0〜3\ni を 0 から 3 まで 1 ずつ増やしながら繰り返す:\n    s ← 0\n    s ← s + A[i]\n表示する(s)',
        formula: '累積和の初期化（s ← 0）は必ずループの「外」に置く！',
        opts: ['20', '50', '0', '5'],
        ans: 0,
        exp: 'ループを回るたびに毎回 s が 0 にリセットされてしまう！最後に実行された i=3 の A[3] ＝ 20 だけが残って表示されるぞ。',
        traceSteps: [
            { step: 1, vars: 'i=0 → s=0 → s=5', note: '1周目で s=5' },
            { step: 2, vars: 'i=1 → s=0 → s=10', note: 'リセットされて s=10' },
            { step: 3, vars: 'i=2 → s=0 → s=15', note: 'リセットされて s=15' },
            { step: 4, vars: 'i=3 → s=0 → s=20', note: '最後の A[3]=20 だけ残って表示！' }
        ]
    },
    {
        id: 'dncl-07',
        genre: 'dncl',
        tag: '二分探索',
        title: '二分探索の初回 mid と範囲更新',
        prompt: '昇順配列 <code>A = [10, 20, 30, 40, 50, 60, 70]</code>（添字0〜6）から <strong>Target = 60</strong> を二分探索するとき、1回目の判定直後に更新される変数は？',
        code: 'left ← 0, right ← 6\nmid ← (left + right) ÷ 2 の整数部\nもし A[mid] < Target ならば:\n    【 ア 】',
        formula: '中央値より大きいなら右半分へ絞る → left ← mid + 1',
        opts: ['left ← 4（mid + 1）', 'right ← 2（mid - 1）', 'left ← 3（mid）', 'right ← 4（mid + 1）'],
        ans: 0,
        exp: '初回 mid ＝ (0+6)÷2 ＝ 3、A[3] ＝ 40。40 < 60 なので左半分（添字0〜3）は不要！左端を left ← mid + 1 ＝ 4 へ更新する。',
        traceSteps: [
            { step: 1, vars: 'left=0, right=6', note: '探索範囲は全7要素（添字0〜6）' },
            { step: 2, vars: 'mid=3, A[3]=40', note: '中央 A[3]=40 と Target=60 を比較' },
            { step: 3, vars: 'left ← 4 (right=6)', note: '40 < 60 なので left ← mid + 1 = 4 に更新' }
        ]
    },
    {
        id: 'dncl-08',
        genre: 'dncl',
        tag: '二分探索の計算量',
        title: '1000件のデータから二分探索する最大比較回数',
        prompt: '昇順に並んだ <strong>1,000件</strong> のデータから、二分探索で目的の値を探すときの<strong>最大比較回数</strong>（最悪でも何回以内か）は？',
        formula: '2⁹ = 512 < 1,000 <= 1,024 = 2¹⁰ → 最大 10回！',
        opts: ['10回', '100回', '500回', '1,000回'],
        ans: 0,
        exp: '1回調べるごとに範囲が半分！2¹⁰ ＝ 1,024 なので、1,000件あっても最大たった10回で必ず決着がつく（線形探索は最大1,000回）。',
        traceSteps: [
            { step: 1, vars: '残り 1000 → 500 → 250', note: '1〜2回目で4分の1に激減' },
            { step: 2, vars: '125 → 62 → 31 → 15 → 7', note: '3〜7回目で残り7件' },
            { step: 3, vars: '3 → 1 (計10回以内)', note: '2¹⁰=1024 >= 1000 なので最大10回！' }
        ]
    },
    {
        id: 'dncl-09',
        genre: 'dncl',
        tag: 'バブルソート',
        title: 'バブルソート1パス終了後の配列',
        prompt: '配列 <code>[5, 2, 8, 1]</code> を昇順（小さい順）にするため、左から隣同士を比べて左が大きければ交換する操作を<strong>左端から右端まで1周（1パス）</strong>した直後の配列は？',
        code: 'j を 0 から 2 まで 1 ずつ増やしながら繰り返す:\n    もし A[j] > A[j + 1] ならば:\n        A[j] と A[j + 1] を交換する',
        formula: 'バブルソート1パス完了 → 最大値が必ず一番右端へ確定！',
        opts: ['[2, 5, 1, 8]', '[1, 2, 5, 8]', '[2, 1, 5, 8]', '[5, 2, 1, 8]'],
        ans: 0,
        exp: 'j=0: (5,2)交換→[2,5,8,1]。j=1: (5,8)そのまま。j=2: (8,1)交換→[2,5,1,8]。1周で最大値8が右端へ浮き上がるぞ！',
        traceSteps: [
            { step: 1, vars: 'j=0: 5>2 交換', note: '[2, 5, 8, 1]' },
            { step: 2, vars: 'j=1: 5<8 そのまま', note: '[2, 5, 8, 1]' },
            { step: 3, vars: 'j=2: 8>1 交換', note: '[2, 5, 1, 8]（最大値8が右端確定！）' }
        ]
    },
    {
        id: 'dncl-10',
        genre: 'dncl',
        tag: '関数とスコープ',
        title: '戻り値を受け取らない＆ローカル変数の罠',
        prompt: '次のDNCLプログラムを実行したとき、最後に表示される <code>x</code> の値はどれか？（関数内の <code>x</code> はローカル変数とする）',
        code: '関数 f(x):\n    x ← x + 10\n    返す(x)\nx ← 5\ny ← f(x)\n表示する(x)',
        formula: '関数内のローカル変数への代入は、呼び出し元の x を変えない！',
        opts: ['5', '15', '10', '20'],
        ans: 0,
        exp: '戻り値15は <code>y</code> に入ったが、表示しているのは <code>x</code>！関数内で x に +10 しても外側の x は 5 のまま変わらない！',
        traceSteps: [
            { step: 1, vars: '外x=5', note: 'メイン側で x に 5 を代入' },
            { step: 2, vars: '内x=5→15, 戻り値=15', note: '関数 f 内でローカル x が15になり返る' },
            { step: 3, vars: 'y=15, 外x=5', note: '外xは5のまま！表示する(x) → 5' }
        ]
    },
    {
        id: 'dncl-11',
        genre: 'dncl',
        tag: '二重ループ',
        title: '二重ループの内側実行回数',
        prompt: '次のDNCLプログラムを実行したとき、最後に表示される <code>cnt</code> の値はいくつか？',
        code: 'cnt ← 0\ni を 1 から 4 まで 1 ずつ増やしながら繰り返す:\n    j を i + 1 から 4 まで 1 ずつ増やしながら繰り返す:\n        cnt ← cnt + 1\n表示する(cnt)',
        formula: '総当たりペア数（n=4）＝ 4 × 3 ÷ 2 ＝ 6回（選択ソートと同じ！）',
        opts: ['6', '16', '12', '10'],
        ans: 0,
        exp: 'i=1でj=2,3,4(3回)、i=2でj=3,4(2回)、i=3でj=4(1回)、i=4でjは5から4(0回)。合計 3+2+1+0 ＝ 6回！',
        traceSteps: [
            { step: 1, vars: 'i=1 → j=2,3,4 (+3)', note: 'cnt = 3' },
            { step: 2, vars: 'i=2 → j=3,4 (+2)', note: 'cnt = 5' },
            { step: 3, vars: 'i=3 → j=4 (+1)', note: 'cnt = 6（i=4は0回）→ 6を表示' }
        ]
    },
    {
        id: 'dncl-12',
        genre: 'dncl',
        tag: '条件分岐の優先順',
        title: 'そうでなくもし（else if）の上から評価罠',
        prompt: '点数 <code>p = 85</code> のとき、次のDNCLプログラムが<strong>表示する文字</strong>はどれか？',
        code: 'p ← 85\nもし p >= 60 ならば:\n    表示する("C")\nそうでなくもし p >= 80 ならば:\n    表示する("A")\nそうでなければ:\n    表示する("D")',
        formula: '上から順に評価し、最初に真になった1つだけ実行して抜ける！',
        opts: ['C', 'A', 'C と A の両方', 'D'],
        ans: 0,
        exp: '85 >= 60 がいきなり真になるため「C」を表示して分岐終了！厳しい条件（p >= 80）を上に書かないと起きる超定番バグだぞ！',
        traceSteps: [
            { step: 1, vars: 'p=85', note: '上から最初の条件 p >= 60 をチェック' },
            { step: 2, vars: '85 >= 60 は 真！', note: '"C" を表示して以降の分岐はすべてスキップ！' }
        ]
    },

    // ==================== 🚨 ひっかけ正誤ノック (12問) ====================
    {
        id: 'trap-01',
        genre: 'trap',
        tag: '著作権・知財',
        title: '著作権の発生タイミングと登録の要否',
        prompt: '日本の著作権法における<strong>著作権の発生</strong>について、正しい記述はどれか？',
        formula: '著作権＝無方式主義（創作と同時に発生・死後70年）',
        opts: [
            '作品を創作した瞬間に自動的に発生し、出願や登録は不要である',
            '文化庁へ出願して審査を通過し、登録料を納めた時点から発生する',
            '©マークと氏名・発行年を明記しなければ権利は発生しない',
            '保護期間は原則として作品の公表から20年間である'
        ],
        ans: 0,
        exp: '著作権は「無方式主義」！ノートに描いた落書きでも創作した瞬間に発生し、原則「著作者の死後70年」まで保護される。出願が必要なのは産業財産権（特許・実用新案・意匠・商標）！'
    },
    {
        id: 'trap-02',
        genre: 'trap',
        tag: '産業財産権',
        title: '4つの産業財産権の守り分け',
        prompt: '商品の<strong>ロゴマークやブランド名</strong>（文字・図形の組み合わせ）を独占的に保護するために特許庁へ出願する権利はどれか？',
        formula: '特許＝高度な発明 ／ 意匠＝デザイン形状 ／ 商標＝ロゴ・ブランド名',
        opts: ['商標権', '意匠権', '特許権', '実用新案権'],
        ans: 0,
        exp: 'ブランド名・ロゴマークは「商標権」（10年ごとに更新すれば半永久的に維持可能！）。商品の外観デザインは「意匠権」、高度な技術発明は「特許権」だぞ！'
    },
    {
        id: 'trap-03',
        genre: 'trap',
        tag: 'CCライセンス',
        title: 'クリエイティブ・コモンズ「BY-NC-ND」の意味',
        prompt: '画像に <strong>CC BY-NC-ND</strong> が付いていた。許可されている利用方法はどれか？',
        formula: 'BY=クレジット表示 / NC=非営利 / ND=改変禁止 / SA=同じ条件で継承',
        opts: [
            '作者名を表示し、一切加工せず、非営利の学校の調べ学習レポートに掲載する',
            '作者名を表示すれば、トリミングして文字入れ加工しても非営利ブログに載せてよい',
            '非営利であれば作者名のクレジット表示を省略して配布してよい',
            '作者名を表示すれば、加工せずにグッズ化して文化祭で営利販売してよい'
        ],
        ans: 0,
        exp: 'BY（表示必須）・NC（非営利のみ）・ND（改変禁止）の3条件すべてを満たす必要がある！加工（トリミングや文字入れ）はND違反、販売はNC違反だ。'
    },
    {
        id: 'trap-04',
        genre: 'trap',
        tag: 'メール・情報モラル',
        title: '一斉送信メールの宛先指定（TO / CC / BCC）',
        prompt: '面識のない保護者100名へ一斉連絡メールを送るとき、<strong>お互いのメールアドレスが見えないようにする</strong>ために全員の宛先を入れるべき欄は？',
        formula: 'BCC（ブラインドカーボンコピー）＝他人に宛先を隠して一斉送信',
        opts: ['BCC欄', 'CC欄', 'TO欄', '件名（Subject）欄'],
        ans: 0,
        exp: 'TOやCCに入れると受信者全員に他の人のメールアドレスが丸見えになり、個人情報漏えい事故（大炎上）になる！秘匿一斉送信は必ず BCC だ。'
    },
    {
        id: 'trap-05',
        genre: 'trap',
        tag: '認証セキュリティ',
        title: '「二要素認証」に当てはまる組み合わせ',
        prompt: 'セキュリティ強度の高い<strong>二要素認証</strong>（異なる2種類の要素を使う認証）に該当する組み合わせはどれか？',
        formula: '3要素：①知識（パスワード） ②所持（スマホ/ICカード） ③生体（指紋/顔）',
        opts: [
            'ログインパスワード（知識） ＋ スマホのワンタイムコード（所持）',
            'ログインパスワード（知識） ＋ 秘密の質問（知識）',
            '指紋認証（生体） ＋ 顔認証（生体）',
            '暗証番号4桁（知識） ＋ パターンロック（知識）'
        ],
        ans: 0,
        exp: 'パスワード＋秘密の質問は「知識×知識」なので二段階認証だが二要素ではない！知識・所持・生体のうち<strong>異なる2種類</strong>を組み合わせて初めて二要素認証になる。'
    },
    {
        id: 'trap-06',
        genre: 'trap',
        tag: '公開鍵暗号・署名',
        title: '暗号化とデジタル署名の「鍵の取り違え」罠',
        prompt: '下図のようにAさんがBさんへ秘密の文書を送る際、<strong>①暗号化に使う鍵</strong> と <strong>②デジタル署名に使う鍵</strong> の正しい組は？',
        visual: '<svg viewBox="0 0 320 82" style="max-width:320px; width:100%; height:auto;"><rect x="8" y="16" width="66" height="50" rx="8" fill="#1E293B" stroke="#00F0FF"/><text x="41" y="45" text-anchor="middle" fill="#FFF" font-size="11" font-weight="bold">送信者A</text><rect x="246" y="16" width="66" height="50" rx="8" fill="#1E293B" stroke="#FF2E93"/><text x="279" y="45" text-anchor="middle" fill="#FFF" font-size="11" font-weight="bold">受信者B</text><line x1="78" y1="30" x2="240" y2="30" stroke="#00F0FF" stroke-width="2"/><text x="160" y="24" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">① 公開鍵暗号化 (どの鍵？)</text><line x1="78" y1="56" x2="240" y2="56" stroke="#FF2E93" stroke-width="2"/><text x="160" y="50" text-anchor="middle" fill="#FDA4AF" font-size="10" font-weight="bold">② デジタル署名 (どの鍵？)</text></svg>',
        formula: '暗号化＝受信者(B)の公開鍵 ／ デジタル署名＝送信者(A)の秘密鍵',
        opts: [
            '① Bの公開鍵　② Aの秘密鍵',
            '① Aの公開鍵　② Bの秘密鍵',
            '① Aの秘密鍵　② Bの公開鍵',
            '① Bの秘密鍵　② Aの公開鍵'
        ],
        ans: 0,
        exp: '「南京錠（Bの公開鍵）で箱を閉めてBの秘密鍵で開ける」「実印（Aの秘密鍵）でハンコを押してAの公開鍵で検証する」と覚えれば二度と間違えない！'
    },
    {
        id: 'trap-07',
        genre: 'trap',
        tag: 'ネットワーク',
        title: 'DNSとIPアドレスの役割',
        prompt: 'インターネット通信における <strong>DNS（Domain Name System）</strong> と <strong>IPv4 / IPv6</strong> について正しいものはどれか？',
        formula: 'DNS＝ドメイン名⇔IP変換 ／ IPv4＝32bit・IPv6＝128bit',
        opts: [
            'DNSはドメイン名をIPアドレスへ変換し、IPv6は128ビットで枯渇問題を解消する',
            'DNSは通信内容を暗号化し、IPv4は128ビットで構成されている',
            'DNSはプライベートIPをグローバルIPへ変換するルータ機能である',
            'IPv6のアドレス数はIPv4のちょうど4倍である'
        ],
        ans: 0,
        exp: 'IPv4は32bit（約43億個）、IPv6は128bit（約340澗個＝4倍ではなく2の96乗倍！）。プライベート⇔グローバル変換は NAT / NAPT の役割だ。'
    },
    {
        id: 'trap-08',
        genre: 'trap',
        tag: 'セキュリティ初動',
        title: 'マルウェア感染が疑われた瞬間の最優先初動',
        prompt: '校内LANにつながったPCがランサムウェア（マルウェア）に感染した疑いがあるとき、<strong>被害拡大を防ぐために最優先で行うべき対応</strong>は？',
        formula: 'マルウェア感染初動 ＝ 最速でネットワークから隔離（LAN切断・Wi-Fi OFF）',
        opts: [
            '直ちにLANケーブルを抜く・Wi-Fiを切るなどしてネットワークから遮断する',
            '念のため校内共有フォルダへ重要ファイルをバックアップコピーする',
            '全員にメールで「感染したので気をつけて」と感染ファイルを添付して知らせる',
            '身代金を支払えば必ず安全に復号されるので指定口座へ振り込む'
        ],
        ans: 0,
        exp: 'ネットワークに繋いだままだと共有フォルダや他PCへ一瞬で感染が広がる！最優先は物理的・無線的なネットワーク隔離＆管理者への報告だ。'
    },
    {
        id: 'trap-09',
        genre: 'trap',
        tag: 'データベース',
        title: 'リレーショナルDBの「主キー」と「排他制御」',
        prompt: 'リレーショナルデータベースにおける<strong>主キー（Primary Key）</strong>のルールとして正しいものはどれか？',
        formula: '主キー ＝ 重複禁止（一意） かつ 空値（NULL）禁止！',
        opts: [
            'すべてのレコードで値が重複せず、かつ空欄（NULL）であってはならない',
            '氏名や生年月日など、同姓同名が重複しても主キーに設定できる',
            '別のテーブルを参照するために必ず同じ値が複数回登場する必要がある',
            '1つのテーブルに必ず2つ以上の列を組み合わせなければならない'
        ],
        ans: 0,
        exp: '主キーはレコードをたった1件に特定するIDなので「重複NG・NULL(空)NG」！氏名や生年月日は重複しうるため単独では主キーに不適だぞ。'
    },
    {
        id: 'trap-10',
        genre: 'trap',
        tag: 'データ分析・相関',
        title: '相関係数と因果関係の「擬似相関」罠',
        prompt: '下図の散布図で「アイスの売上」と「水難事故件数」の相関係数が <code>r = +0.85</code> となった。このグラフから言える正しい解釈は？',
        visual: '<svg viewBox="0 0 280 96" style="max-width:280px; width:100%; height:auto;"><line x1="34" y1="12" x2="34" y2="76" stroke="#475569"/><line x1="34" y1="76" x2="178" y2="76" stroke="#475569"/><circle cx="52" cy="66" r="3.5" fill="#00F0FF"/><circle cx="72" cy="58" r="3.5" fill="#00F0FF"/><circle cx="92" cy="52" r="3.5" fill="#00F0FF"/><circle cx="114" cy="40" r="3.5" fill="#00F0FF"/><circle cx="136" cy="30" r="3.5" fill="#00F0FF"/><circle cx="158" cy="20" r="3.5" fill="#00F0FF"/><text x="106" y="90" text-anchor="middle" fill="#94A3B8" font-size="9">アイス売上 →</text><text x="228" y="42" text-anchor="middle" fill="#FACC15" font-size="12" font-weight="bold">r = +0.85</text><text x="228" y="60" text-anchor="middle" fill="#FDA4AF" font-size="9.5">因果と言える？</text></svg>',
        formula: '相関関係 ≠ 因果関係（第3の交絡因子「気温」による擬似相関！）',
        opts: [
            '「気温が高い」という第3の要因が両方を増やしている可能性（擬似相関）があり、アイス販売を禁止しても水難事故は減るとは限らない',
            'r = +0.85 なので、アイスを食べることが水難事故の直接原因だと証明された',
            '相関係数がプラスなので、必ず右下がりの散布図になる',
            '相関係数は外れ値の影響をまったく受けない頑健な指標である'
        ],
        ans: 0,
        exp: '「相関がある＝因果がある」と断定するのが第4問最大の罠！また、相関係数は<strong>外れ値の影響を強く受ける</strong>点も要注意だ。'
    },
    {
        id: 'trap-11',
        genre: 'trap',
        tag: '統計・代表値',
        title: '外れ値・欠損値0埋めと代表値の変化',
        prompt: 'アンケート結果に未回答（欠損値）が混ざっていた。未回答を安易に<strong>「0」で埋めて集計</strong>すると起きる問題と、外れ値に強い代表値の組み合わせは？',
        formula: '欠損の0埋め → 平均値が実態より低下 ／ 外れ値に強い ＝ 中央値・四分位範囲',
        opts: [
            '平均値が実態より不当に下がる ／ 外れ値に強いのは「中央値」',
            '平均値が実態より不当に上がる ／ 外れ値に強いのは「平均値」',
            '平均値は変化しない ／ 外れ値に強いのは「最大値と最小値の差（範囲）」',
            '中央値だけが極端に壊れる ／ 外れ値に強いのは「分散」'
        ],
        ans: 0,
        exp: '未回答を0にするとデータ数が増えつつ合計は増えないため平均値がガクッと下がる！極端な外れ値の影響を受けにくいのは「中央値」と「四分位範囲（Q3−Q1）」だ。'
    },
    {
        id: 'trap-12',
        genre: 'trap',
        tag: '誤り検出・訂正',
        title: '1次元パリティ vs 2次元（水平垂直）パリティ',
        prompt: '下図のようにデータ本体に<strong>1ビットだけの誤り（赤）</strong>が発生したとき、1次元パリティと2次元（水平垂直）パリティでできることの正しい組み合わせは？',
        visual: '<svg viewBox="0 0 300 84" style="max-width:300px; width:100%; height:auto;"><text x="66" y="15" text-anchor="middle" fill="#00F0FF" font-size="10" font-weight="bold">1次元パリティ</text><rect x="12" y="34" width="84" height="22" fill="#1E293B" stroke="#475569"/><rect x="44" y="34" width="16" height="22" fill="rgba(255,46,147,0.45)" stroke="#FF2E93"/><rect x="98" y="34" width="22" height="22" fill="rgba(250,204,21,0.2)" stroke="#FACC15"/><text x="109" y="49" text-anchor="middle" fill="#FACC15" font-size="10" font-weight="bold">P</text><text x="224" y="15" text-anchor="middle" fill="#A3E635" font-size="10" font-weight="bold">2次元(水平垂直)パリティ</text><rect x="176" y="22" width="66" height="44" fill="#1E293B" stroke="#475569"/><line x1="176" y1="44" x2="264" y2="44" stroke="#FF2E93" stroke-width="2"/><line x1="208" y1="22" x2="208" y2="80" stroke="#FF2E93" stroke-width="2"/><circle cx="208" cy="44" r="5" fill="#FF2E93"/><rect x="246" y="22" width="18" height="44" fill="rgba(250,204,21,0.2)" stroke="#FACC15"/><rect x="176" y="68" width="66" height="12" fill="rgba(250,204,21,0.2)" stroke="#FACC15"/></svg>',
        formula: '1次元パリティ＝1bit検出のみ（位置不明） ／ 2次元パリティ＝行×列の交点で1bit訂正可能！',
        opts: [
            '1次元：検出のみ可（訂正不可） ／ 2次元：検出も訂正も可',
            '1次元：検出も訂正も可 ／ 2次元：検出のみ可',
            '1次元：2ビット誤りも必ず検出可 ／ 2次元：訂正不可',
            '1次元も2次元も、パリティビット自体が壊れると検出できない'
        ],
        ans: 0,
        exp: '1次元パリティは「どこかに1bitエラーがある」ことだけ分かる（2bit同時反転だと偶奇が変わらずすり抜ける！）。2次元パリティは行と列のエラー交点から1bitの位置を特定して訂正できるぞ！'
    }
];
