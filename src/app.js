const ASSET_ROOT = './public/assets/HYDRA_画像素材_v1.0/public/assets';
const asset = (relativePath) => new URL(`${ASSET_ROOT}/${relativePath}`, document.baseURI).href;

const BASE_PARTS = [
  { slot: 'head', label: '頭部', name: 'Aegis Crown', code: 'H-07 / SENSOR', rarity: 'SSR', score: 88, hp: 620, weight: '1.4 t', ability: '広域索敵リンク', accent: '#52d8ff', image: asset('parts/head/aegis_crown.png') },
  { slot: 'chest', label: '胸部', name: 'Bastion Core', code: 'C-12 / ARMOR', rarity: 'SSR', score: 94, hp: 1240, weight: '8.8 t', ability: '衝撃吸収装甲', accent: '#ffb84d', image: asset('parts/chest/bastion_core.png') },
  { slot: 'rightArm', label: '右腕', name: 'Ion Fist Mk.II', code: 'R-03 / WEAPON', rarity: 'SR', score: 78, hp: 570, weight: '3.2 t', ability: '帯電打撃', accent: '#b783ff', image: asset('parts/right_arm/ion_fist_mk2.png') },
  { slot: 'leftArm', label: '左腕', name: 'Valkyrie Guard', code: 'L-06 / SHIELD', rarity: 'SSR', score: 86, hp: 640, weight: '3.7 t', ability: '偏向バリア', accent: '#ffb84d', image: asset('parts/left_arm/valkyrie_guard.png') },
  { slot: 'rightLeg', label: '右足', name: 'Strider R', code: 'LR-02 / MOBILITY', rarity: 'SR', score: 82, hp: 710, weight: '4.6 t', ability: '地形適応', accent: '#b783ff', image: asset('parts/right_leg/strider_r.png') },
  { slot: 'leftLeg', label: '左足', name: 'Strider L', code: 'LL-02 / MOBILITY', rarity: 'SR', score: 82, hp: 710, weight: '4.6 t', ability: '地形適応', accent: '#b783ff', image: asset('parts/left_leg/strider_l.png') },
  { slot: 'engine', label: 'エンジン', name: 'Helios Reactor', code: 'E-01 / POWER', rarity: 'SSR', score: 97, hp: 880, weight: '6.1 t', ability: '高出力炉心', accent: '#ffb84d', image: asset('parts/engine/helios_reactor.png') },
];

const MATERIALS = [
  { name: '高密度結晶', grade: 'SSR', amount: 12, icon: '◇', color: 'gold', detail: '出力系の製造素材', image: asset('materials/high_density_crystal.png') },
  { name: 'チタン装甲片', grade: 'SR', amount: 48, icon: '◈', color: 'purple', detail: '装甲系の製造素材', image: asset('materials/titanium_armor_fragment.png') },
  { name: '強化ボルト', grade: 'R', amount: 126, icon: '⬡', color: 'blue', detail: '全パーツ共通素材', image: asset('materials/reinforced_bolt.png') },
  { name: '怪獣性物質', grade: 'UR', amount: 3, icon: '✦', color: 'red', detail: '未知の反応を示す', image: asset('materials/monster_matter.png') },
];

const state = {
  view: 'hangar',
  coins: 12840,
  stones: 420,
  rank: 12,
  xp: 68,
  mechName: 'HYDRA-01 / AEGIS',
  selectedSlot: 'chest',
  selectedColor: '#52d8ff',
  partLevels: { head: 8, chest: 10, rightArm: 7, leftArm: 9, rightLeg: 8, leftLeg: 8, engine: 10 },
  damage: {},
  inventory: MATERIALS.map((item) => ({ ...item })),
  jobs: [
    { id: 1, name: 'Aegis Crown / H-08', slot: '頭部', progress: 72, remaining: '01:42:18', status: 'RUNNING', durationMs: 3 * 60 * 60 * 1000 },
  ],
  battle: { enemyHp: 78, timer: 608, mode: 'training', log: ['戦術リンク確立。交戦区域へ進入。'] },
  result: { xp: 0, coins: 0, mode: 'training' },
  lastDrop: null,
};

const STORAGE_KEY = 'hydra-local-prototype-v2';

function restoreState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved) return;
    Object.assign(state, saved, { view: 'hangar' });
  } catch (error) {
    // file://環境やプライベートブラウジングで保存できない場合も、画面はそのまま使える。
  }
}

function persistState() {
  try {
    const { view, ...snapshot } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch (error) {
    // 保存不可の環境ではメモリ上の状態だけを使う。
  }
}

function syncJobs() {
  const now = Date.now();
  state.jobs.forEach((job) => {
    const duration = job.durationMs || 3 * 60 * 60 * 1000;
    if (!job.startedAt) job.startedAt = now - (Number(job.progress || 0) / 100) * duration;
    const ratio = Math.max(0, Math.min(1, (now - job.startedAt) / duration));
    job.progress = Math.floor(ratio * 100);
    job.status = ratio >= 1 ? 'READY' : 'RUNNING';
    job.remaining = ratio >= 1 ? '受領可能' : fmtTime(Math.ceil((duration - (now - job.startedAt)) / 1000));
  });
}

restoreState();
state.heavySlots = BASE_PARTS.filter(({slot}) =>
  Array.isArray(state.heavySlots) && state.heavySlots.includes(slot)
).map(({slot}) => slot);

function assemblyImage(slot) {
  return './public/assembly/' + slot + (state.heavySlots.includes(slot) ? '-heavy' : '') + '.webp';
}

function equippedParts() {
  return BASE_PARTS.map(base => {
    const image = assemblyImage(base.slot);
    if (!state.heavySlots.includes(base.slot)) return { ...base, image };
    return { ...base, image, name: base.name + ' / 重装', score: base.score + 3,
      hp: base.hp + 120, weight: (parseFloat(base.weight) + 0.6).toFixed(1) + ' t' };
  });
}
let PARTS = equippedParts();
state.damage = state.damage || {};
state.partLevels = state.partLevels || { head: 8, chest: 10, rightArm: 7, leftArm: 9, rightLeg: 8, leftLeg: 8, engine: 10 };
const previewView = new URLSearchParams(window.location.search).get('view');
if (['hangar', 'customize', 'gacha', 'manufacture', 'maintenance', 'sortie', 'combat', 'result', 'inventory', 'missions', 'codex', 'market', 'rankings', 'social', 'admin', 'settings'].includes(previewView)) state.view = previewView;

const $ = (selector) => document.querySelector(selector);
const page = $('#page-content');

function esc(value) {
  return String(value).replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function fmtTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const rest = Math.max(0, seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${rest}`;
}

function part(slot) {
  return PARTS.find((item) => item.slot === slot) || PARTS[0];
}

function rarityClass(rarity) {
  return `rarity-${rarity.toLowerCase()}`;
}

function mechMarkup(size = 'large') {
  return `<div class="mech-stage mech-${size}" style="--mech-accent:${state.selectedColor}">
    <div class="scan-lines"></div><div class="mech-grid"></div><div class="target-ring"></div>
    <div class="mech-aura"></div>
    <div class="mech-model" aria-label="H.Y.D.R.A 01 機体プレビュー"><div class="armor-frame">${['engine','rightLeg','leftLeg','rightArm','leftArm','chest','head'].map(slot =>
      `<img class="assembly-layer armor-${slot} ${size === 'medium' && slot === state.selectedSlot ? 'focused' : ''}" src="${assemblyImage(slot)}" alt="${part(slot).label}" />`
    ).join('')}</div></div>
    <div class="mech-readout readout-a">SYS / NOMINAL</div><div class="mech-readout readout-b">CORE 98.4%</div>
  </div>`;
}

function statBar(label, value, width, tone = 'blue') {
  return `<div class="stat-line"><div><span>${label}</span><b>${value}</b></div><div class="bar"><i class="bar-${tone}" style="width:${width}%"></i></div></div>`;
}

function slotRows() {
  return PARTS.map((item) => `<button class="slot-row ${state.selectedSlot === item.slot ? 'selected' : ''}" data-action="select-slot" data-slot="${item.slot}">
    <span class="slot-icon ${rarityClass(item.rarity)}"><img src="${item.image}" alt="${item.name}" loading="lazy" /></span>
    <span class="slot-copy"><small>${item.label}</small><strong>${item.name}</strong></span><span class="slot-score">${item.score}</span><span class="slot-arrow">›</span>
  </button>`).join('');
}

function renderHangar() {
  const totalScore = PARTS.reduce((sum, item) => sum + item.score, 0);
  return `<section class="view hangar-view" style="--screen-bg:url('${asset('backgrounds/hangar_background.webp')}')">
    <div class="page-heading">
      <div><p class="eyebrow cyan">OPERATIONS / HANGAR 01</p><h1>格納庫 <span>//</span> AEGIS</h1><p class="subheading">装備を変更するか、出撃準備から任務を選びます。</p></div>
      <div class="heading-actions"><button class="ghost-button" data-action="customize">パーツ交換</button><button class="primary-button launch-button" data-action="launch"><span>▶</span> 出撃準備</button></div>
    </div>

    <div class="hangar-layout">
      <article class="panel mech-panel">
        <div class="panel-top"><div><span class="section-label">ACTIVE UNIT</span><h2>${state.mechName}</h2></div><div class="unit-status"><span class="status-dot"></span>${state.damage.rightArm ? '右腕損傷' : '出撃可能'}</div></div>
        ${mechMarkup('large')}
        <div class="mech-footer"><div><span class="micro-label">機体耐久率</span><strong>98.4<span>%</span></strong></div><div><span class="micro-label">総重量</span><strong>${(42.8 + state.heavySlots.length * 0.6).toFixed(1)}<span> t</span></strong></div><div><span class="micro-label">出力</span><strong>8,420<span> kW</span></strong></div><button class="round-control" aria-label="パーツ交換" data-action="customize">↗</button></div>
      </article>

      <aside class="right-stack">
        <article class="panel system-panel"><div class="panel-title"><div><span class="section-label">SYSTEM OVERVIEW</span><h3>機体パラメータ</h3></div><span class="rank-chip">RANK ${state.rank}</span></div>
          <div class="level-progress"><div><span>獲得経験値</span><b>${state.xp}<em>/100 XP</em></b></div><div class="progress-track"><i style="width:${state.xp}%"></i></div></div>
          ${statBar('総合戦闘力', totalScore, 84, 'blue')}${statBar('装甲耐久', (7080 + state.heavySlots.length * 120).toLocaleString(), 76, 'gold')}${statBar('機動性能', '82', 62, 'purple')}
          <div class="system-alert"><span>!</span><div>${state.damage.rightArm ? '<button class="text-button" data-action="maintenance">右腕が損傷中です。整備へ ›</button>' : '<b>全7部位を装着済み</b><small>下の装備パーツから交換できます。</small>'}</div></div>
        </article>
        <article class="panel loadout-panel"><div class="panel-title"><div><span class="section-label">SEVEN-PART LOADOUT</span><h3>装備パーツ</h3></div><button class="text-button" data-action="customize">交換する <span>›</span></button></div><div class="slot-list">${slotRows()}</div></article>
      </aside>
    </div>

    <div class="quick-actions"><button class="quick-card accent-blue" data-action="gacha"><span class="quick-icon">✧</span><div><small>RESOURCE DRAW</small><strong>素材抽選</strong><em>部位ごとの素材を補給</em></div><b>›</b></button><button class="quick-card accent-gold" data-action="manufacture"><span class="quick-icon">⌬</span><div><small>FABRICATION</small><strong>製造ライン</strong><em>${state.jobs.length}件のジョブが稼働中</em></div><b>›</b></button><button class="quick-card accent-purple" data-action="maintenance"><span class="quick-icon">⚒</span><div><small>MAINTENANCE DECK</small><strong>整備・強化</strong><em>損傷修理とLvアップ</em></div><b>›</b></button><button class="quick-card accent-red" data-action="battle"><span class="quick-icon">⊕</span><div><small>TRAINING ZONE</small><strong>模擬戦闘</strong><em>操作と武装をテスト</em></div><b>›</b></button></div>
  </section>`;
}

function renderCustomize() {
  const current = part(state.selectedSlot);
  const heavy = state.heavySlots.includes(current.slot);
  const base = BASE_PARTS.find(item => item.slot === current.slot);
  const next = heavy ? '標準型' : '重装型';
  const change = heavy ? -1 : 1;
  const compare = (label, value, delta, unit = '') =>
    `<div><span>${label}</span><b>${value}${unit}</b><strong>${+(value + delta * change).toFixed(1)}${unit}</strong></div>`;
  return `<section class="view customize-view" style="--screen-bg:url('${asset('backgrounds/hangar_background.webp')}')">
    <header class="fit-heading">
      <h1>パーツ交換</h1><span>変更は自動保存されます</span>
      <button class="ghost-button" data-action="hangar">格納庫へ</button>
      <button class="primary-button" data-action="launch">出撃準備 ▶</button>
    </header>
    <div class="fit-grid">
      <section class="panel fit-slots">
        <h3>① 部位を選ぶ</h3>
        ${PARTS.map(item => `<button class="fit-slot" data-action="select-slot" data-slot="${item.slot}" aria-pressed="${item.slot === current.slot}">
          <img src="${item.image}" alt=""><b>${item.label}</b>
          <small>${state.heavySlots.includes(item.slot) ? '重装型' : '標準型'}</small>
        </button>`).join('')}
      </section>
      <article class="panel fit-model">
        <h3>${current.label} <span>／ ${heavy ? '重装型' : '標準型'}を装着中</span></h3>
        ${mechMarkup('medium')}
      </article>
      <section class="panel fit-details">
        <h3>② ${current.label}を交換</h3>
        <div class="fit-choices">
          <div><img src="${current.image}" alt=""><b>${heavy ? '重装型' : '標準型'}</b></div>
          <span>→</span>
          <div><img src="./public/assembly/${current.slot}${heavy ? '' : '-heavy'}.webp" alt=""><b>${next}</b></div>
        </div>
        <div class="fit-stats">
          <div><span>性能</span><b>装着中</b><strong>交換後</strong></div>
          ${compare('攻撃補正', heavy ? 1 : 0, 1)}
          ${compare('耐久値', current.hp, 120)}
          ${compare('重量', parseFloat(current.weight), 0.6, ' t')}
          ${compare('戦闘スコア', current.score, 3)}
          ${current.slot==='engine' ? ['capacity','speed','regen'].map((key,i) =>
            `<div><span>${['BT容量','噴射 m/s','回復 /秒'][i]}</span><b>${engines[+heavy][key]}</b><strong>${engines[+!heavy][key]}</strong></div>`).join('') : ''}
        </div>
        <button class="primary-button wide" data-action="equip">${current.label}に${next}を装着</button>
        <button class="secondary-button wide" data-action="maintenance">この部位を整備・強化</button>
        <small>${base.name} ・ ${current.rarity} ・ ${current.ability}</small>
      </section>
    </div>
    <div class="color-strip panel"><div><span class="section-label">IDENTITY COLOR</span><strong>発光カラー</strong><small>選択中の部位の光を変更</small></div><div class="color-swatches"><button aria-label="青" class="swatch cyan-swatch ${state.selectedColor === '#52d8ff' ? 'active' : ''}" data-action="color" data-color="#52d8ff"></button><button aria-label="金" class="swatch gold-swatch ${state.selectedColor === '#ffb84d' ? 'active' : ''}" data-action="color" data-color="#ffb84d"></button><button aria-label="紫" class="swatch purple-swatch ${state.selectedColor === '#b783ff' ? 'active' : ''}" data-action="color" data-color="#b783ff"></button><button aria-label="赤" class="swatch red-swatch ${state.selectedColor === '#ff647c' ? 'active' : ''}" data-action="color" data-color="#ff647c"></button></div></div></section>`;
}

function renderGacha() {
  return `<section class="view gacha-view" style="--screen-bg:url('${asset('backgrounds/supply_depot.webp')}')"><div class="page-heading"><div><p class="eyebrow gold">RESOURCE SUPPLY / MATERIAL DRAW</p><h1>素材抽選 <span>//</span> SUPPLY DROP</h1><p class="subheading">完成パーツではなく、製造に必要な素材を補給します。</p></div><div class="draw-wallet"><span>使用可能コイン</span><strong>◉ ${state.coins.toLocaleString()}</strong></div></div><div class="gacha-layout"><article class="panel supply-hero"><div class="supply-orbit orbit-a"></div><div class="supply-orbit orbit-b"></div><div class="supply-crate"><img class="supply-crate-art" src="${asset('props/supply_crate.png')}" alt="補給コンテナ" /><span>H.Y.D.R.A<br/>SUPPLY</span></div><div class="supply-copy"><span class="section-label">STANDARD MATERIAL POOL / V.01</span><h2>部位別サプライ</h2><p>装備スロットに応じた素材を抽選。重複素材は数量に加算されます。</p><div class="cost-row"><span>1 DRAW</span><b>◉ 150</b><button class="primary-button" data-action="draw">抽選する <span>↗</span></button></div></div></article><aside class="panel pool-panel"><div class="panel-title"><div><span class="section-label">DROP TABLE</span><h3>排出レアリティ</h3></div><span class="muted">確率表示</span></div><div class="drop-table"><div><span class="rarity-dot rarity-ur"></span><b>UR</b><span>怪獣性特殊物質</span><em>1.0%</em></div><div><span class="rarity-dot rarity-ssr"></span><b>SSR</b><span>高密度結晶</span><em>4.0%</em></div><div><span class="rarity-dot rarity-sr"></span><b>SR</b><span>チタン装甲片</span><em>15.0%</em></div><div><span class="rarity-dot rarity-r"></span><b>R</b><span>強化ボルト</span><em>30.0%</em></div><div><span class="rarity-dot rarity-n"></span><b>N</b><span>鉄材・銅線</span><em>50.0%</em></div></div><p class="fine-print">※ 確率は試作版の仮設定です。正式版ではサーバー側のマスタを使用します。</p></aside></div><article class="panel material-results"><div class="panel-title"><div><span class="section-label">CURRENT STOCK</span><h3>保有素材</h3></div><button class="text-button" data-action="inventory">全て見る ›</button></div><div class="material-grid">${state.inventory.map((item) => `<div class="material-card"><span class="material-icon ${item.color}"><img src="${item.image}" alt="${item.name}" loading="lazy" /></span><div><small>${item.grade} / MATERIAL</small><strong>${item.name}</strong><em>${item.detail}</em></div><b>x${item.amount}</b></div>`).join('')}</div>${state.lastDrop ? `<div class="drop-result"><span>LAST DROP</span><strong>${state.lastDrop.icon} ${state.lastDrop.name}</strong><b>+${state.lastDrop.amount}</b><small>抽選結果はこのプロトタイプ内で保持されます</small></div>` : ''}</article></section>`;
}

function renderManufacture() {
  return `<section class="view manufacture-view" style="--screen-bg:url('${asset('backgrounds/fabrication_background.webp')}')"><div class="page-heading"><div><p class="eyebrow gold">FABRICATION / PRODUCTION DECK</p><h1>製造ライン <span>//</span> FABRICATION</h1><p class="subheading">発見済みレシピからパーツを製造します。完了時刻後に受領できます。</p></div><button class="primary-button" data-action="start-manufacture">＋ 製造を開始</button></div><div class="manufacture-layout"><article class="panel job-panel"><div class="panel-title"><div><span class="section-label">ACTIVE JOBS</span><h3>稼働中のジョブ</h3></div><span class="muted">${state.jobs.length} / 3 SLOTS</span></div>${state.jobs.map((job) => `<div class="job-card"><div class="job-icon"><img src="${asset('parts/head/aegis_crown.png')}" alt="${job.name}" /></div><div class="job-main"><div class="job-head"><div><span>${job.slot} / RECIPE-07</span><strong>${job.name}</strong></div><b class="job-state">${job.status}</b></div><div class="job-progress"><i style="width:${job.progress}%"></i></div><div class="job-foot"><span>進捗 ${job.progress}%</span><span>残り <b>${job.remaining}</b></span></div></div><button class="icon-button job-menu" data-action="notify">⋮</button></div>`).join('')}</article><aside class="panel recipes-panel"><div class="panel-title"><div><span class="section-label">DISCOVERED RECIPES</span><h3>発見済みレシピ</h3></div><span class="muted">3 RECIPES</span></div><div class="recipe-list"><div class="recipe-card"><span class="recipe-art blue"><img src="${asset('parts/chest/vanguard_plating_mk1.png')}" alt="Vanguard Plating" /></span><div><strong>Vanguard Plating</strong><small>胸部 / SSR / 03:00:00</small><em>チタン装甲片 ×12　強化ボルト ×40</em></div><button class="secondary-button" data-action="notify">詳細</button></div><div class="recipe-card"><span class="recipe-art purple"><img src="${asset('parts/right_arm/ion_fist_mk3.png')}" alt="Ion Fist Mk.III" /></span><div><strong>Ion Fist Mk.III</strong><small>右腕 / SR / 01:30:00</small><em>銅線 ×18　高密度結晶 ×2</em></div><button class="secondary-button" data-action="notify">詳細</button></div><div class="recipe-card locked"><span class="recipe-art locked-art"><img src="${asset('props/unknown_schematic.png')}" alt="Unknown schematic" /></span><div><strong>UNKNOWN SCHEMATIC</strong><small>未発見レシピ</small><em>ストーリー進行で解放</em></div><button class="secondary-button" disabled>LOCKED</button></div></div></aside></div><div class="info-banner"><span>i</span><div><strong>製造について</strong><p>素材は開始時に消費され、完成時刻はサーバー時刻を基準に判定します。試作版では画面を開き直してもジョブ表示が保持されます。</p></div></div></section>`;
}

function renderMaintenance() {
  const current = part(state.selectedSlot);
  const level = state.partLevels[state.selectedSlot] || 1;
  const isDamaged = Boolean(state.damage[state.selectedSlot]);
  const bolts = state.inventory.find((item) => item.name === '強化ボルト');
  const boltCount = bolts ? bolts.amount : 0;
  const upgradeCost = 10 + level * 2;
  return `<section class="view maintenance-view" style="--screen-bg:url('${asset('backgrounds/maintenance_deck.webp')}')"><div class="page-heading"><div><p class="eyebrow purple">MAINTENANCE / TUNING DECK</p><h1>整備・強化 <span>//</span> MAINTENANCE</h1><p class="subheading">戦闘後の損傷を修理し、素材を使ってパーツ性能を伸ばします。</p></div><button class="ghost-button" data-action="hangar">← 格納庫へ戻る</button></div><div class="maintenance-layout"><aside class="panel maintenance-slots"><div class="panel-title"><div><span class="section-label">MAINTENANCE TARGET</span><h3>対象パーツ</h3></div><span class="muted">${Object.keys(state.damage).length ? 'DAMAGE DETECTED' : 'ALL NOMINAL'}</span></div>${slotRows()}</aside><article class="panel tuning-panel"><div class="panel-top"><div><span class="section-label">TUNING PROFILE / ${current.code}</span><h2>${current.label} / ${current.name}</h2></div><span class="rarity-tag ${rarityClass(current.rarity)}">${current.rarity}</span></div><div class="tuning-visual"><div class="tuning-glyph ${isDamaged ? 'damaged' : ''}"><img src="${current.image}" alt="${current.name}" /></div><div><span class="section-label">CURRENT CONDITION</span><strong class="condition-${isDamaged ? 'damaged' : 'ready'}">${isDamaged ? 'FULLY DAMAGED' : 'READY / NOMINAL'}</strong><small>${isDamaged ? '右腕駆動系統を修理してください。' : '出撃可能な状態です。'}</small></div></div><div class="level-card"><div><span>PART LEVEL</span><strong>Lv.${level}<em>/20</em></strong></div><div class="level-track"><i style="width:${level * 5}%"></i></div><div class="level-delta"><span>次の強化</span><b>Lv.${Math.min(20, level + 1)}</b><span class="cost">強化ボルト ×${upgradeCost}　(保有 ${boltCount})</span></div></div><div class="tuning-stats">${statBar('耐久値', Math.round(current.hp * (1 + (level - 1) * .04)).toLocaleString(), Math.min(100, 56 + level * 2), 'gold')}${statBar('戦闘スコア', current.score + level * 2, Math.min(100, current.score + level * 2), 'blue')}${statBar('装備重量', current.weight, 48, 'purple')}</div><div class="tuning-actions"><button class="primary-button wide" data-action="upgrade" ${level >= 20 ? 'disabled' : ''}>${level >= 20 ? '最大レベルです' : `強化する（ボルト ×${upgradeCost}）`}</button><button class="secondary-button wide ${isDamaged ? 'repair-ready' : ''}" data-action="repair" ${isDamaged ? '' : 'disabled'}>${isDamaged ? '完全修理する（素材 ×20）' : '修理不要 / 状態は正常'}</button></div></article></div><div class="maintenance-note info-banner"><span>i</span><div><strong>整備ルール（試作）</strong><p>強化はLv.20まで。ストーリー戦闘で完全破損した部位は、素材を消費して即時修理します。模擬戦闘では恒久損傷は発生しません。</p></div></div></section>`;
}

function renderSortie() {
  const city=state.theatre!=='basin';
  return `<section class="view sortie-view"><div class="page-heading"><div><p class="eyebrow red">OPERATIONS / SORTIE CONTROL</p><h1>出撃準備 <span>//</span> SELECT MISSION</h1><p class="subheading">戦場を切り替えてから、模擬戦闘かストーリーを選びます。</p></div><button class="ghost-button" data-action="customize">装備を確認 <span>↗</span></button></div><div class="theatre-select">
    <button data-action="theatre" data-map="city" aria-pressed="${city}">市街地　湾岸第七区</button>
    <button data-action="theatre" data-map="basin" aria-pressed="${!city}">採掘場　ダスト盆地</button>
    </div><div class="sortie-layout"><article class="panel sortie-map" style="--screen-bg:url('${asset('backgrounds/dust_basin.webp')}')"><div class="map-noise"></div><div class="map-radar"></div><div class="map-copy"><span class="section-label">CURRENT THEATRE / REGION 07</span><h2>${city?'湾岸第七区':'DUST BASIN'}</h2><p>${city?'ビルで射線を切り、屋上から反撃。怪獣が迫ると建物は崩壊します。':'遮蔽物の少ない採掘跡地。空中戦と回避の練習に。'}</p><div class="map-stats"><span><b>01</b> HOSTILE</span><span><b>LOW</b> THREAT</span><span><b>60</b> SECONDS</span></div></div><div class="map-corner">SIMULATION<br/>AUTHORIZED</div></article><div class="mission-cards"><button class="mission-card selected" style="--mission-card-bg:url('${asset('missions/training.webp')}')" data-action="start-training" data-mode="training"><span class="mission-icon blue">⊕</span><div><small>RECOMMENDED / 01</small><strong>模擬戦闘</strong><p>敵をロックして旋回・上昇。赤い射線を避けて60秒以内に撃破！</p><em>損傷なし　勝利 +8 XP</em></div><b>›</b></button><button class="mission-card" style="--mission-card-bg:url('${asset('missions/story.webp')}')" data-action="start-training" data-mode="story"><span class="mission-icon gold">◈</span><div><small>STORY / CHAPTER 01</small><strong>${city?'侵入：湾岸迎撃':'侵入：平原迎撃'}</strong><p>鉱物捕食型の怪獣を討伐し、600コインと20 XPを獲得します。</p><em>推奨ランク 10　報酬あり</em></div><b>›</b></button><button class="mission-card locked" style="--mission-card-bg:url('${asset('missions/coop.webp')}')"><span class="mission-icon purple">♙</span><div><small>CO-OP / 4 PLAYERS</small><strong>協力討伐</strong><p>最大4人で同一の怪獣を討伐します。</p><em>Phase 8でオンライン接続</em></div><span class="lock-label">LOCKED</span></button><button class="mission-card locked" style="--mission-card-bg:url('${asset('missions/pvp.webp')}')"><span class="mission-icon red">⚔</span><div><small>PVP / 1V1・2V2</small><strong>対戦</strong><p>ランクマッチとフレンドマッチを準備中です。</p><em>Phase 9でオンライン接続</em></div><span class="lock-label">LOCKED</span></button></div></div><div class="sortie-check panel"><span class="check-icon">✓</span><div><strong>出撃前検査：PASS</strong><p>7部位装備済み / ${state.damage.rightArm ? '右腕損傷中' : '損傷なし'}</p></div><span class="check-code">LOADOUT SNAPSHOT / V.01</span></div></section>`;
}

function renderResult() {
  const won = state.result.won !== false;
  const summary = state.battle.maxHp ? `残りHP ${state.battle.hp} / ${state.battle.maxHp}　最大 ${state.battle.best} HIT` : '';
  const damageKeys = Object.keys(state.damage || {});
  const damageTitle = damageKeys.length ? 'RIGHT ARM / REPAIR REQUIRED' : 'ALL CLEAR';
  const damageDetail = damageKeys.length ? '整備・強化で完全修理してください。' : '修理不要';
  return `<section class="view result-view"><div class="result-header"><span class="eyebrow cyan">MISSION RESULT</span><h1>${won ? '任務完了 // VICTORY' : '任務失敗 // DEFEAT'}</h1><p>${won ? '敵の炉心を破壊しました。' : state.battle.hp ? '時間切れ' : '機体停止'}　${summary}</p></div><div class="result-layout"><article class="panel result-hero"><div class="result-emblem">${won ? '✓' : '×'}</div><div><span class="section-label">COMBAT SUMMARY</span><h2>${state.battle.mode === 'story' ? (state.battle.city?'侵入：湾岸迎撃':'侵入：平原迎撃') : '訓練区域 07 / 模擬戦闘'}</h2><p>${damageKeys.length ? '右腕が損傷しています。整備画面で修理できます。' : '修理が必要な部位はありません。'}</p></div><div class="result-score"><small>RATING</small><strong>${state.result.grade || 'S'}</strong></div></article><div class="result-rewards"><div class="panel reward-card"><span class="reward-icon gold">◉</span><div><small>COIN REWARD</small><strong>+${state.result.coins.toLocaleString()}</strong><em>任務達成報酬</em></div></div><div class="panel reward-card"><span class="reward-icon blue">✦</span><div><small>OPERATOR XP</small><strong>+${state.result.xp} XP</strong><em>次のランクまで ${Math.max(0, 100 - state.xp)} XP</em></div></div><div class="panel reward-card"><span class="reward-icon purple">◇</span><div><small>DAMAGE REPORT</small><strong>${damageTitle}</strong><em>${damageDetail}</em></div></div></div></div><div class="result-actions"><button class="primary-button" data-action="hangar">格納庫へ戻る <span>↗</span></button><button class="ghost-button" data-action="sortie">もう一度出撃</button><button class="secondary-button" data-action="maintenance">整備画面へ</button></div></section>`;
}

function renderInventory() {
  return `<section class="view inventory-view"><div class="page-heading"><div><p class="eyebrow cyan">STORAGE / INVENTORY</p><h1>保管庫 <span>//</span> INVENTORY</h1><p class="subheading">所有パーツと素材を一覧で確認します。</p></div><div class="filter-tabs"><button class="active">すべて</button><button>パーツ</button><button>素材</button></div></div><div class="inventory-summary"><div class="panel mini-stat"><span>所有パーツ</span><strong>18 <em>/ 100</em></strong><small>7個を装備中</small></div><div class="panel mini-stat"><span>保有素材</span><strong>189 <em>units</em></strong><small>4カテゴリ</small></div><div class="panel mini-stat"><span>レシピ</span><strong>03 <em>/ 24</em></strong><small>ストーリーで発見</small></div></div><article class="panel inventory-panel"><div class="panel-title"><div><span class="section-label">PART INSTANCES</span><h3>パーツ一覧</h3></div><button class="ghost-button small" data-action="customize">装備を管理</button></div><div class="inventory-grid">${PARTS.map((item, index) => `<div class="inventory-part"><div class="inventory-art ${rarityClass(item.rarity)}"><img src="${item.image}" alt="${item.name}" loading="lazy" /></div><div><span>${item.label} / ${item.rarity}</span><strong>${item.name}</strong><small>Lv.${index + 8}　耐久 ${item.hp}</small></div><b>装備中</b></div>`).join('')}</div></article></section>`;
}

function renderMissions() {
  return `<section class="view missions-view"><div class="page-heading"><div><p class="eyebrow gold">TACTICAL OBJECTIVES / DAILY</p><h1>ミッション <span>//</span> OBJECTIVES</h1><p class="subheading">小さな任務を積み重ねて、素材と経験値を獲得します。</p></div><div class="mission-reset"><span>更新まで</span><strong>08:42:16</strong></div></div><div class="mission-layout"><article class="panel daily-panel"><div class="panel-title"><div><span class="section-label">DAILY OPERATIONS</span><h3>本日の任務</h3></div><span class="mission-count">1 / 3 COMPLETE</span></div><div class="mission-item complete"><span class="mission-state">✓</span><div><strong>訓練区域で模擬戦を行う</strong><small>模擬戦闘を1回完了する</small><div class="mission-progress"><i style="width:100%"></i></div></div><b>+120 XP</b></div><div class="mission-item"><span class="mission-state">02</span><div><strong>素材を抽選する</strong><small>素材抽選を2回行う</small><div class="mission-progress"><i style="width:50%"></i></div></div><b>+80 XP</b></div><div class="mission-item"><span class="mission-state">03</span><div><strong>製造ラインを稼働させる</strong><small>パーツ製造を1件開始する</small><div class="mission-progress"><i style="width:0%"></i></div></div><b>+150 XP</b></div></article><aside class="panel streak-panel"><span class="section-label">OPERATOR STREAK</span><h3>連続稼働ボーナス</h3><div class="streak-days"><span class="done">M</span><span class="done">T</span><span class="today">W</span><span> T </span><span> F </span><span> S </span><span> S </span></div><div class="streak-reward"><span>次の報酬</span><strong>◉ 500 COIN</strong><small>あと4日で獲得</small></div></aside></div></section>`;
}

function renderCodex() {
  return `<section class="view codex-view"><div class="page-heading"><div><p class="eyebrow purple">INTELLIGENCE / CODEX</p><h1>戦術図鑑 <span>//</span> CODEX</h1><p class="subheading">観測・回収した対象のデータを閲覧します。</p></div><div class="codex-complete"><strong>12%</strong><span>全体解放率</span></div></div><div class="codex-tabs"><button class="active">怪獣データ</button><button>パーツデータ</button><button>素材データ</button></div><div class="codex-grid"><article class="panel codex-card discovered"><div class="codex-number">ENTRY 001</div><div class="codex-monster monster-blue"><img src="${asset('monsters/ore_eater_type01.png')}" alt="ORE-EATER TYPE-01" loading="lazy" /></div><div><span class="section-label">MINERAL CONSUMER</span><h3>ORE-EATER / TYPE-01</h3><p>鉱物を捕食し外殻へ転換する初期型。胸部にエネルギー反応。</p></div><footer><span>観測済み</span><b>解放 48%</b></footer></article><article class="panel codex-card discovered"><div class="codex-number">ENTRY 002</div><div class="codex-monster monster-red"><img src="${asset('monsters/thermal_predator_type02.png')}" alt="THERMAL PREDATOR TYPE-02" loading="lazy" /></div><div><span class="section-label">THERMAL PREDATOR</span><h3>未登録個体 / T-02</h3><p>熱源を追跡する高速型。脚部損傷が有効と推測。</p></div><footer><span>一部観測</span><b>解放 18%</b></footer></article><article class="panel codex-card locked-card"><div class="codex-number">ENTRY 003</div><div class="codex-monster locked-monster"><img src="${asset('monsters/unknown_signal.png')}" alt="UNKNOWN SIGNAL" loading="lazy" /></div><div><span class="section-label">CLASSIFIED</span><h3>UNKNOWN SIGNAL</h3><p>ストーリー第3章で観測可能になります。</p></div><footer><span>未発見</span><b>LOCKED</b></footer></article></div></section>`;
}

function renderMarket() {
  const listings = [
    { slot: '胸部', name: 'Vanguard Plating Mk.I', rarity: 'SSR', level: 6, price: 2400, seller: 'RAVEN-08', icon: '◆', color: 'gold', image: asset('parts/chest/vanguard_plating_mk1.png') },
    { slot: '右腕', name: 'Ion Fist Mk.III', rarity: 'SR', level: 4, price: 980, seller: 'MIZUKI-21', icon: '╱', color: 'purple', image: asset('parts/right_arm/ion_fist_mk3.png') },
    { slot: 'エンジン', name: 'Helios Reactor / B', rarity: 'SSR', level: 8, price: 3200, seller: 'ORBITAL-03', icon: '◉', color: 'gold', image: asset('parts/engine/helios_reactor_b.png') },
  ];
  return `<section class="view market-view"><div class="page-heading"><div><p class="eyebrow gold">EXCHANGE / MARKETPLACE</p><h1>取引所 <span>//</span> MARKET</h1><p class="subheading">コインでパーツを購入します。通貨の直接譲渡は行いません。</p></div><button class="primary-button" data-action="notify">自分のパーツを出品</button></div><div class="market-layout"><article class="panel market-list"><div class="panel-title"><div><span class="section-label">LIVE LISTINGS</span><h3>出品中のパーツ</h3></div><span class="muted">${listings.length} LISTINGS</span></div><div class="market-filters"><button class="active">おすすめ</button><button>胸部</button><button>腕部</button><button>エンジン</button></div>${listings.map((item) => `<div class="listing-row"><span class="listing-art ${item.color}"><img src="${item.image}" alt="${item.name}" loading="lazy" /></span><div class="listing-main"><span>${item.slot} / ${item.rarity} / Lv.${item.level}</span><strong>${item.name}</strong><small>出品者 ${item.seller}　・　検証済み個体</small></div><div class="listing-price"><b>◉ ${item.price.toLocaleString()}</b><button class="secondary-button" data-action="buy-listing" data-price="${item.price}">購入</button></div></div>`).join('')}</article><aside class="panel market-info"><span class="section-label">SAFE TRADE PROTOCOL</span><h3>安全な取引</h3><div class="trade-step"><b>01</b><span>出品時にパーツをロック</span></div><div class="trade-step"><b>02</b><span>購入時に所有権を原子的移転</span></div><div class="trade-step"><b>03</b><span>コインとパーツを同時確定</span></div><div class="info-banner compact"><span>i</span><p>これはローカル試作の出品一覧です。本番ではサーバー側の残高・所有権検証が必要です。</p></div></aside></div></section>`;
}

function renderRankings() {
  const ranking = [
    ['01', 'ORBITAL-03', 'AEGIS / BETA', 'RANK 28', '12,840'],
    ['02', 'RAVEN-08', 'VANGUARD', 'RANK 24', '11,460'],
    ['03', 'MIZUKI-21', 'STRIDER', 'RANK 21', '10,980'],
    ['04', '北田 雄紀', 'HYDRA-01 / AEGIS', 'RANK 12', '8,420'],
    ['05', 'NOVA-17', 'CINDER', 'RANK 11', '7,960'],
  ];
  return `<section class="view rankings-view"><div class="page-heading"><div><p class="eyebrow cyan">COMPETITIVE / LEADERBOARD</p><h1>ランキング <span>//</span> LEADERBOARD</h1><p class="subheading">PvP評価と戦闘力の集計画面です。現在は開発用データを表示しています。</p></div><div class="ranking-season"><span>SEASON 01</span><strong>12 DAYS LEFT</strong></div></div><div class="ranking-layout"><article class="panel ranking-panel"><div class="panel-title"><div><span class="section-label">PVP RATING / 1V1</span><h3>シーズンランキング</h3></div><span class="muted">JP / GLOBAL</span></div><div class="ranking-head"><span>順位</span><span>操縦者</span><span>機体</span><span>評価</span><span>戦闘力</span></div>${ranking.map((row) => `<div class="ranking-row ${row[1] === '北田 雄紀' ? 'self' : ''}"><b>${row[0]}</b><strong>${row[1]}</strong><span>${row[2]}</span><em>${row[3]}</em><i>${row[4]}</i></div>`).join('')}</article><aside class="panel personal-rank"><span class="section-label">YOUR POSITION</span><strong># 04</strong><span>北田 雄紀</span><div class="rank-metric"><small>RATING</small><b>1,284</b></div><div class="rank-metric"><small>WIN RATE</small><b>68.4%</b></div><button class="ghost-button wide" data-action="notify">対戦履歴を見る</button></aside></div></section>`;
}

function renderSocial() {
  return `<section class="view social-view"><div class="page-heading"><div><p class="eyebrow purple">SOCIAL / SQUAD NETWORK</p><h1>フレンド <span>//</span> SQUAD</h1><p class="subheading">フレンドを招待し、協力討伐の準備をします。</p></div><button class="primary-button" data-action="notify">＋ フレンドを追加</button></div><div class="social-layout"><article class="panel friends-panel"><div class="panel-title"><div><span class="section-label">FRIEND LIST</span><h3>オンラインフレンド</h3></div><span class="muted">2 / 8 ONLINE</span></div><div class="friend-row"><span class="friend-avatar cyan-avatar">R</span><div><strong>RAVEN-08</strong><small><i class="status-pulse"></i> 格納庫 / RANK 24</small></div><button class="secondary-button" data-action="invite">招待</button></div><div class="friend-row"><span class="friend-avatar gold-avatar">M</span><div><strong>MIZUKI-21</strong><small><i class="status-pulse"></i> 訓練区域 / RANK 21</small></div><button class="secondary-button" data-action="invite">招待</button></div><div class="friend-row offline"><span class="friend-avatar">N</span><div><strong>NOVA-17</strong><small>最終ログイン 2時間前</small></div><button class="secondary-button" disabled>OFFLINE</button></div></article><article class="panel squad-panel"><div class="panel-title"><div><span class="section-label">SQUAD CHANNEL</span><h3>通信ログ</h3></div><span class="muted">TEXT ONLY</span></div><div class="chat-log"><p><b>RAVEN-08</b> 今日は訓練からいこう。</p><p><b>北田 雄紀</b> 装備を確認しておく。</p><p class="system-message">協力討伐はPhase 8で接続予定です。</p></div><div class="chat-compose"><input id="chat-input" placeholder="メッセージを入力（ローカル）" /><button class="primary-button" data-action="send-chat">送信</button></div></article></div></section>`;
}

function renderAdmin() {
  return `<section class="view admin-view"><div class="page-heading"><div><p class="eyebrow red">OPERATIONS / ADMIN CONSOLE</p><h1>運用コンソール <span>//</span> DEV</h1><p class="subheading">正式版では管理者権限と監査ログで保護する画面です。</p></div><span class="admin-warning">LOCAL MOCK / NO SERVER</span></div><div class="admin-grid"><article class="panel admin-card"><span class="section-label">SERVICE HEALTH</span><strong class="health-good">ALL SYSTEMS MOCKED</strong><div class="health-row"><span>WEB CLIENT</span><b>ONLINE</b></div><div class="health-row"><span>API / DATABASE</span><b class="health-off">NOT CONNECTED</b></div><div class="health-row"><span>REALTIME ROOM</span><b class="health-off">NOT CONNECTED</b></div></article><article class="panel admin-card"><span class="section-label">MASTER DATA</span><strong>Content Controls</strong><div class="admin-action"><span>素材抽選確率</span><button class="secondary-button" data-action="notify">確認</button></div><div class="admin-action"><span>ストーリー任務</span><button class="secondary-button" data-action="notify">編集</button></div><div class="admin-action"><span>メンテナンス</span><button class="secondary-button" data-action="notify">開始</button></div></article><article class="panel admin-card audit-card"><span class="section-label">AUDIT LOG / LOCAL</span><strong>直近の操作</strong><p><b>02:41:18</b> UI prototype session started</p><p><b>02:39:04</b> local material draw simulated</p><p><b>02:36:52</b> hangar loadout inspected</p><small>本番では改ざん防止されたサーバー監査ログを利用します。</small></article></div></section>`;
}

function renderSettings() {
  const quality=state.quality || 'auto';
  return `<section class="view settings-view"><div class="page-heading"><div><p class="eyebrow cyan">SYSTEM / PREFERENCES</p><h1>設定 <span>//</span> SYSTEM</h1><p class="subheading">試作版の表示・操作に関する設定です。</p></div></div><div class="settings-layout"><article class="panel settings-panel"><div class="panel-title"><div><span class="section-label">DISPLAY</span><h3>画質設定</h3></div><span class="setting-value">${quality.toUpperCase()}</span></div><div class="setting-row"><div><strong>描画品質</strong><small>低性能端末ではMEDIUMを推奨</small></div><div class="segmented"> ${['auto','low','medium','high'].map(v=>`<button data-quality="${v}" class="${quality===v?'active':''}">${v.toUpperCase()}</button>`).join('')}</div></div><div class="setting-row"><div><strong>画面揺れ</strong><small>被弾時のカメラエフェクト</small></div><label class="toggle"><input type="checkbox" id="shake-setting" ${state.shake===false?"":"checked"}><span></span></label></div><div class="setting-row"><div><strong>画面フラッシュ</strong><small>警告エフェクトを抑制</small></div><label class="toggle"><input type="checkbox" id="flash-setting" ${state.dimFlash?"checked":""}><span></span></label></div></article><article class="panel settings-panel"><div class="panel-title"><div><span class="section-label">AUDIO & ACCOUNT</span><h3>サウンド・アカウント</h3></div></div><div class="setting-row"><div><strong>マスター音量</strong><small>SE・BGM共通</small></div><input class="range" type="range" id="master" value="${state.volume??45}"><b>${state.volume??45}%</b></div><div class="setting-row"><div><strong>認証状態</strong><small>開発用ローカルセッション</small></div><span class="online-pill">DEMO SESSION</span></div><div class="info-banner compact"><span>i</span><p>本プロトタイプでは認証・DB・通信は未接続です。正式版ではサーバー側で機体データを管理します。</p></div></article></div></section>`;
}

function prependAssetImage(parent, className, relativePath, alt = '') {
  if (!parent || parent.querySelector(`.${className}`)) return;
  const image = document.createElement('img');
  image.className = className;
  image.src = asset(relativePath);
  image.alt = alt;
  image.setAttribute('aria-hidden', 'true');
  parent.prepend(image);
}

function applyAssetBackdrops() {
  const view = page.querySelector('.view, .arena');
  if (!view) return;
  const viewBackdrops = {
    hangar: 'backgrounds/hangar_background.webp',
    customize: 'backgrounds/hangar_background.webp',
    gacha: 'backgrounds/supply_depot.webp',
    manufacture: 'backgrounds/fabrication_background.webp',
    maintenance: 'backgrounds/maintenance_deck.webp',
  };
  if (viewBackdrops[state.view]) prependAssetImage(view, 'screen-backdrop', viewBackdrops[state.view]);
  if (['sortie', 'battle'].includes(state.view)) {
    if(state.theatre==='basin') prependAssetImage(view.querySelector('.sortie-map'), 'panel-background', 'backgrounds/dust_basin.webp');
    else {
      const img=document.createElement('img');
      img.src=flightTextures.city;
      img.alt='';
      img.className='panel-background';
      view.querySelector('.sortie-map').prepend(img);
    }
    const missionAssets = ['missions/training.webp', 'missions/story.webp', 'missions/coop.webp', 'missions/pvp.webp'];
    view.querySelectorAll('.mission-card').forEach((card, index) => prependAssetImage(card, 'mission-background', missionAssets[index]));
  }
  if (state.view === 'combat') {
    view.style.setProperty('--field', 'url("' + new URL(asset('backgrounds/battle_plains.webp'), document.baseURI).href + '")');
    bindDuel();
    duelHud();
  }
}

function renderView() {
  if (flight) { flight.dispose(); flight = null; }
  if (page.dataset.screen !== state.view) {
    page.dataset.screen = state.view;
    page.scrollTop = 0;
    page.parentElement.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  syncJobs();
  persistState();
  const views = { hangar: renderHangar, customize: renderCustomize, gacha: renderGacha, manufacture: renderManufacture, maintenance: renderMaintenance, sortie: renderSortie, battle: renderSortie, combat: renderBattle, result: renderResult, inventory: renderInventory, missions: renderMissions, codex: renderCodex, market: renderMarket, rankings: renderRankings, social: renderSocial, admin: renderAdmin, settings: renderSettings };
  page.innerHTML = (views[state.view] || renderHangar)();
  applyAssetBackdrops();
  const activeView = ['sortie', 'battle', 'combat', 'result'].includes(state.view) ? 'battle' : state.view;
  document.querySelectorAll('.nav-item').forEach((item) => item.classList.toggle('active', item.dataset.view === activeView));
  $('#current-section').textContent = document.querySelector(`.nav-item[data-view="${activeView}"] span:nth-child(2)`)?.textContent || activeView;
  $('#coin-balance').textContent = state.coins.toLocaleString();
  $('#stone-balance').textContent = state.stones.toLocaleString();
  bindEvents();
}

function showToast(message, tone = 'cyan') {
  const toast = $('#toast');
  toast.innerHTML = `<span class="toast-mark">✓</span><div><strong>${message}</strong><small>H.Y.D.R.A / LOCAL PROTOTYPE</small></div>`;
  toast.className = `toast visible ${tone}`;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove('visible'), 2800);
}

function handleAction(action, element) {
  if (action === 'notify') return showToast('この機能は次の実装スプリントで接続します。', 'gold');
  if (['hangar', 'customize', 'gacha', 'manufacture', 'maintenance', 'sortie', 'battle', 'inventory', 'missions', 'codex', 'market', 'rankings', 'social', 'admin', 'settings'].includes(action)) {
    state.view = action;
    renderView();
    return;
  }
  if (action === 'launch') {
    state.view = 'sortie';
    renderView();
    showToast('任務種別を選択してください。', 'cyan');
    return;
  }
  if (action==='theatre') {
    state.theatre=element.dataset.map;
    renderView();
    return;
  }
  if (action === 'start-training') {
    enableAudio();
    const mode = element.dataset.mode || 'training';
    state.battle = newDuel(mode);
    state.view = 'combat';
    renderView();
    showToast(mode === 'story' ? '迎撃任務を開始しました。' : '訓練区域07へ出撃しました。', 'cyan');
    return;
  }
  if (action === 'select-slot') {
    if (state.view === 'hangar') state.view = 'customize';
    state.selectedSlot = element.dataset.slot;
    renderView();
    return;
  }
  if (action === 'color') {
    state.selectedColor = element.dataset.color;
    renderView();
    showToast('発光カラーを更新しました。');
    return;
  }
  if (action === 'equip') {
    const slot = state.selectedSlot;
    state.heavySlots = state.heavySlots.includes(slot)
      ? state.heavySlots.filter(id => id !== slot)
      : [...state.heavySlots, slot];
    PARTS = equippedParts();
    renderView();
    showToast(`${part(slot).label}に${state.heavySlots.includes(slot) ? '重装型' : '標準型'}を装着しました。`);
    return;
  }
  if (action === 'draw') {
    if (state.coins < 150) return showToast('コインが不足しています。', 'red');
    state.coins -= 150;
    const drop = state.inventory[Math.floor(Math.random() * state.inventory.length)];
    const amount = drop.grade === 'UR' ? 1 : drop.grade === 'SSR' ? 2 : drop.grade === 'SR' ? 5 : 12;
    drop.amount += amount;
    state.lastDrop = { ...drop, amount };
    renderView();
    showToast(`${drop.name} ×${amount} を獲得しました。`, 'gold');
    return;
  }
  if (action === 'start-manufacture') {
    if (state.jobs.length >= 3) return showToast('製造スロットが上限です。', 'red');
    state.jobs.push({ id: Date.now(), name: 'Vanguard Plating / C-13', slot: '胸部', progress: 0, remaining: '03:00:00', status: 'RUNNING', startedAt: Date.now(), durationMs: 3 * 60 * 60 * 1000 });
    renderView();
    showToast('製造ジョブを開始しました。', 'gold');
    return;
  }
  if (['attack','burst','guard','boost','pause','retreat'].includes(action)) return duelMove(action);
  if (action === 'upgrade') {
    const slot = state.selectedSlot;
    const level = state.partLevels[slot] || 1;
    const cost = 10 + level * 2;
    const bolts = state.inventory.find((item) => item.name === '強化ボルト');
    if (level >= 20) return showToast('このパーツは最大レベルです。', 'gold');
    if (!bolts || bolts.amount < cost) return showToast(`強化ボルトが不足しています（必要 ${cost}）。`, 'red');
    bolts.amount -= cost;
    state.partLevels[slot] = level + 1;
    renderView();
    showToast(`${part(slot).name} をLv.${level + 1}へ強化しました。`, 'cyan');
    return;
  }
  if (action === 'repair') {
    const slot = state.selectedSlot;
    const repairMaterial = state.inventory.find((item) => item.name === 'チタン装甲片');
    if (!state.damage[slot]) return showToast('このパーツに修理は必要ありません。', 'gold');
    if (!repairMaterial || repairMaterial.amount < 20) return showToast('修理素材が不足しています。', 'red');
    repairMaterial.amount -= 20;
    delete state.damage[slot];
    renderView();
    showToast(`${part(slot).name} を完全修理しました。`, 'cyan');
    return;
  }
  if (action === 'buy-listing') {
    const price = Number(element.dataset.price || 0);
    if (state.coins < price) return showToast('コインが不足しています。', 'red');
    state.coins -= price;
    renderView();
    showToast(`パーツを購入しました。コイン -${price.toLocaleString()}`, 'gold');
    return;
  }
  if (action === 'invite') {
    showToast('招待を送信しました。相手の承認を待っています。', 'cyan');
    return;
  }
  if (action === 'send-chat') {
    const input = $('#chat-input');
    if (!input || !input.value.trim()) return showToast('メッセージを入力してください。', 'gold');
    showToast('ローカル通信ログに送信しました。', 'cyan');
    input.value = '';
    return;
  }
}

function bindEvents() {
  document.querySelectorAll('[data-quality]').forEach(btn=>btn.onclick=()=>{state.quality=btn.dataset.quality==='auto'?null:btn.dataset.quality;renderView();});
  $('#master')?.addEventListener('input',e=>{state.volume=+e.target.value;e.target.nextElementSibling.textContent=state.volume+'%';persistState();});
  $('#shake-setting')?.addEventListener('change',e=>{state.shake=e.target.checked;persistState();});
  $('#flash-setting')?.addEventListener('change',e=>{state.dimFlash=e.target.checked;persistState();});
  document.querySelectorAll('[data-view]').forEach((element) => element.addEventListener('click', () => { state.view = element.dataset.view; renderView(); }));
  document.querySelectorAll('[data-action]').forEach((element) => element.addEventListener('click', () => handleAction(element.dataset.action, element)));
}

document.addEventListener('keydown', (event) => {
  if (state.view !== 'combat') return;
  const key = event.key.toLowerCase();
  const tools={t:'target',z:'cycle',m:'missile',v:'melee',j:'jump',x:'reload'};
  if(tools[key]){if(!event.repeat)specialAction(tools[key]);return;}
  if (key==='c' && !event.repeat) { toggleLock(true); return; }
  if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','r','f','q','shift'].includes(key)) {
    event.preventDefault();
    if (!state.battle.paused && !event.repeat) keys.add(key);
  }
  const shortcuts = { q: 'attack', e: 'burst', escape: 'pause', g: 'guard', ' ': 'boost' };
  const action = shortcuts[event.key.toLowerCase()];
  if (!action || event.repeat) return;
  event.preventDefault();
  handleAction(action, { dataset: { action } });
});

if (state.view === 'combat') state.battle = newDuel('training');
let previousTick = performance.now();
function frame(now) {
  let remaining = Math.min(0.5,(now-previousTick)/1000);
  previousTick = now;
  while (remaining>0 && state.view==='combat') {
    const step = Math.min(remaining,1/60);
    advanceDuel(step);
    remaining -= step;
  }
  if (flight && !state.battle.paused) drawField();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
renderView();
