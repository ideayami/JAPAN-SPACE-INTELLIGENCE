import './style.css';
import {
  COMPANY_CATEGORIES, ROCKET_CATEGORIES, SATELLITE_CATEGORIES, PROJECT_CATEGORIES,
  FACILITY_CATEGORIES, DATASET_CATEGORIES, TECHNOLOGY_CATEGORIES, MARKET_CATEGORIES,
  FUNDING_CATEGORIES, NEWS_SOURCES, REGION_NOTES, type CategoryItem,
} from './categories';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app が見つかりません');

const CONFIRMED = '確認日：2026-12-20／確認状態：公式情報で確認';

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
function link(url: string, text: string): HTMLAnchorElement {
  const a = el('a', 'chip', text);
  a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}

app.innerHTML = `
  <header class="site-header">
    <div class="site-header-inner">
      <a class="site-logo" href="#/">JAPAN SPACE INTELLIGENCE</a>
      <nav class="site-nav" aria-label="メインナビゲーション">
        <a href="#/">トップ</a>
        <a href="#/companies">宇宙関連企業</a>
        <a href="#/rockets">ロケット・打ち上げ</a>
        <a href="#/satellites">人工衛星</a>
        <a href="#/projects">宇宙開発プロジェクト</a>
        <a href="#/facilities">宇宙関連施設・地域別</a>
        <a href="#/datasets">衛星データカタログ</a>
        <a href="#/technology">宇宙技術</a>
        <a href="#/market">市場分析</a>
        <a href="#/funding">資金・支援制度</a>
        <a href="#/news">宇宙ニュース・イベント</a>
        <a href="#/data">実データ検索</a>
        <a href="#/bookmarks">ブックマーク</a>
        <a href="#/ai">AI宇宙相談</a>
        <a href="#/sources">データソース</a>
        <a href="#/about">運用方針</a>
      </nav>
    </div>
  </header>
  <main id="page-root" class="site-main"></main>
  <footer class="site-footer">
    <p>JAPAN SPACE INTELLIGENCE — 全国宇宙産業・衛星・宇宙開発インテリジェンスプラットフォーム</p>
    <p>開発・運用は完全無料です。公開情報のみを扱い、出典・公開日・更新日・利用条件・確認状態を表示します。</p>
  </footer>`;
const rootElement = app.querySelector<HTMLElement>('#page-root');
if (!rootElement) throw new Error('#page-root が見つかりません');
const root: HTMLElement = rootElement;

function notice(): HTMLElement {
  return el('p', 'lead', '日本の宇宙産業・ロケット・人工衛星・宇宙開発プロジェクト・衛星データを、公開情報に基づいて整理します。機密・非公開情報は収集せず、輸出管理・安全保障に配慮し、軍事・防衛関連は公式に公開された範囲のみを扱います。架空の企業・衛星・ロケット・打ち上げ情報を生成せず、未確定の打ち上げ予定を確定情報として表示しません。実測値・公表値・推計値・予測値を区別します。');
}

function categoryCards(items: CategoryItem[]): HTMLElement {
  const grid = el('div', 'card-grid');
  for (const item of items) {
    const card = el('article', 'card');
    card.append(el('h3', '', item.name), el('p', '', item.summary),
      el('p', 'meta', `出典：${item.sourceName}／${CONFIRMED}`), link(item.sourceUrl, '公式ページを開く'));
    grid.append(card);
  }
  return grid;
}

function categoryPage(title: string, lead: string, items: CategoryItem[], placeholder: string): void {
  const page = el('section', '');
  page.append(el('h1', '', title), notice(), el('p', '', lead));
  const search = el('input', 'input');
  search.type = 'search'; search.placeholder = placeholder; search.setAttribute('aria-label', `${title}を検索`);
  const holder = el('div', '');
  const draw = () => {
    const q = search.value.trim();
    const filtered = q ? items.filter((i) => `${i.name}${i.summary}${i.sourceName}`.includes(q)) : items;
    holder.replaceChildren(filtered.length ? categoryCards(filtered) : el('p', '', '該当するカテゴリがありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, holder);
  root.replaceChildren(page);
}

// ---- 実データ ----
interface ManifestDataset { id: string; name: string; count: number; source: string; license: string; files: string[] }
interface Manifest { totalCount: number; datasets: ManifestDataset[]; fetchedAt: string; notes?: string[] }

const cache = new Map<string, Promise<unknown>>();
function loadJson<T>(name: string): Promise<T> {
  let p = cache.get(name) as Promise<T> | undefined;
  if (!p) {
    p = fetch(`data/${name}`).then((r) => { if (!r.ok) throw new Error(name); return r.json() as Promise<T>; });
    cache.set(name, p);
  }
  return p;
}
function fmt(value: unknown): string {
  if (value === null || value === undefined || value === '') return 'データなし';
  return typeof value === 'number' ? value.toLocaleString('ja-JP') : String(value);
}

function dataTable(headers: string[], rows: string[][]): HTMLElement {
  const wrap = el('div', 'table-wrap');
  const table = el('table', 'data-table');
  const thead = el('thead', ''); const htr = el('tr', '');
  for (const h of headers) htr.append(el('th', '', h));
  thead.append(htr);
  const tbody = el('tbody', '');
  for (const row of rows) {
    const tr = el('tr', '');
    for (const cell of row) { const td = el('td', ''); td.textContent = cell; tr.append(td); }
    tbody.append(tr);
  }
  table.append(thead, tbody); wrap.append(table);
  return wrap;
}

function datasetSection(ds: ManifestDataset, fetchedAt: string): HTMLElement {
  const section = el('section', '');
  section.id = `dataset-${ds.id}`;
  section.append(el('h2', '', `${ds.name}（${ds.count.toLocaleString('ja-JP')}件）`),
    el('p', 'meta', `出典：${ds.source}／目録取得日：${fetchedAt}（各データセットの取得日は注記・目録注記参照）／利用条件：${ds.license}`));
  const body = el('div', '', '読み込み中…');
  section.append(body);
  Promise.all(ds.files.map((f) => loadJson<{ meta?: Record<string, unknown>; rows: unknown[] }>(f)))
    .then((parts) => {
      const rows = parts.flatMap((p) => p.rows);
      const note = parts[0]?.meta?.note;
      const search = el('input', 'input');
      search.type = 'search'; search.placeholder = 'キーワードで検索'; search.setAttribute('aria-label', `${ds.name}を検索`);
      const holder = el('div', '');
      let pageNo = 0;
      const pagerRow = el('div', 'row');
      const label = el('span', 'meta', '');
      const prev = el('button', 'button secondary', '前へ'); prev.type = 'button';
      const next = el('button', 'button secondary', '次へ'); next.type = 'button';
      const csvBtn = el('button', 'button secondary', '絞り込み結果をCSVで保存'); csvBtn.type = 'button';
      pagerRow.append(prev, label, next, csvBtn);
      const rowText = (r: unknown): string[] => {
        if (Array.isArray(r)) return r.map((v) => fmt(v));
        if (r && typeof r === 'object') return Object.values(r as Record<string, unknown>).map((v) => fmt(v));
        return [fmt(r)];
      };
      const headers = (): string[] => {
        const first = rows[0];
        if (Array.isArray(first)) return first.map((_, i) => `項目${i + 1}`);
        if (first && typeof first === 'object') return Object.keys(first as Record<string, unknown>);
        return ['値'];
      };
      const draw = () => {
        const q = search.value.trim().toLowerCase();
        const filtered = q ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q)) : rows;
        const pages = Math.max(1, Math.ceil(filtered.length / 50));
        pageNo = Math.min(pageNo, pages - 1);
        label.textContent = `${filtered.length.toLocaleString('ja-JP')}件中 ${filtered.length === 0 ? 0 : pageNo * 50 + 1}〜${Math.min(filtered.length, (pageNo + 1) * 50)}件（${pageNo + 1}/${pages}ページ）`;
        prev.disabled = pageNo === 0; next.disabled = pageNo >= pages - 1;
        const pageRows = filtered.slice(pageNo * 50, pageNo * 50 + 50);
        holder.replaceChildren(pageRows.length
          ? dataTable(headers(), pageRows.map(rowText))
          : el('p', '', '該当するデータがありません。'));
      };
      csvBtn.addEventListener('click', () => {
        const q = search.value.trim().toLowerCase();
        const filtered = q ? rows.filter((r) => JSON.stringify(r).toLowerCase().includes(q)) : rows;
        const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
        const lines = [[`# ${ds.name}`, `# 出典：${ds.source}`, `# 目録取得日：${fetchedAt}`, `# 利用条件：${ds.license}`].map(esc).join(','),
          headers().map(esc).join(','), ...filtered.map((r) => rowText(r).map(esc).join(','))];
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `${ds.id}.csv`; a.click();
        URL.revokeObjectURL(a.href);
      });
      search.addEventListener('input', () => { pageNo = 0; draw(); });
      prev.addEventListener('click', () => { pageNo -= 1; draw(); });
      next.addEventListener('click', () => { pageNo += 1; draw(); });
      body.replaceChildren(
        ...(note ? [el('p', 'meta', `注記：${String(note)}`)] : []),
        search, pagerRow, holder);
      draw();
    })
    .catch(() => { body.replaceChildren(el('p', '', '実データの読み込みに失敗しました（未取得）。出典の公式ページで確認してください。')); });
  return section;
}


function analysisSection(): HTMLElement {
  const section = el('section', '');
  section.append(el('h2', '', '日本登録物体の集計分析（公表値の集計）'),
    el('p', 'meta', 'CelesTrak SATCAT公表値の集計です。軌道上の物体と落下済みを含み、現在位置や運用状態の確定情報ではありません。'));
  const body = el('div', '', '読み込み中…');
  section.append(body);
  Promise.all([
    loadJson<{ rows: { aggregation: string; key: string; subKey: string | null; count: number }[] }>('celestrak-japan-summary.json'),
    loadJson<{ rows: { ownerCode: string; total: number; payload: number; rocketBody: number; debris: number; onOrbit: number; decayed: number }[] }>('celestrak-owner-summary.json'),
    loadJson<{ rows: { objectType: string; opsStatusCode: string | null; decayDate: string | null; apogeeKm: number | null }[] }>('celestrak-japan-objects-01.json'),
    loadJson<{ rows: { objectType: string; opsStatusCode: string | null; decayDate: string | null; apogeeKm: number | null }[] }>('celestrak-japan-objects-02.json'),
    loadJson<{ rows: { objectType: string; opsStatusCode: string | null; decayDate: string | null; apogeeKm: number | null }[] }>('celestrak-japan-objects-03.json'),
  ]).then(([summary, owners, obj1, obj2, obj3]) => {
    const objects = [...obj1.rows, ...obj2.rows, ...obj3.rows];
    const bandOf = (a: number | null): string => a === null ? 'データなし'
      : a < 500 ? '500km未満' : a < 2000 ? '500〜2,000km未満' : a < 20000 ? '2,000〜20,000km未満'
      : a < 40000 ? '20,000〜40,000km未満' : '40,000km以上';
    const bandOrder = ['500km未満', '500〜2,000km未満', '2,000〜20,000km未満', '20,000〜40,000km未満', '40,000km以上', 'データなし'];
    const bands = new Map<string, number>(bandOrder.map((b) => [b, 0]));
    const ops = new Map<string, number>();
    const typeState = new Map<string, { onOrbit: number; decayed: number }>();
    for (const o of objects) {
      bands.set(bandOf(o.apogeeKm), (bands.get(bandOf(o.apogeeKm)) ?? 0) + 1);
      const code = o.opsStatusCode ?? 'データなし';
      ops.set(code, (ops.get(code) ?? 0) + 1);
      const t = typeState.get(o.objectType) ?? { onOrbit: 0, decayed: 0 };
      if (o.decayDate) t.decayed += 1; else t.onOrbit += 1;
      typeState.set(o.objectType, t);
    }
    const jpn = owners.rows.find((r) => r.ownerCode === 'JPN');
    const byType = summary.rows.filter((r) => r.aggregation === '物体種別別');
    const bySite = summary.rows.filter((r) => r.aggregation === '打上げ場所コード別');
    const decades = new Map<string, number>();
    for (const r of summary.rows.filter((x) => x.aggregation === '打上げ年×物体種別')) {
      const y = Number(r.key);
      if (!Number.isFinite(y)) continue;
      const d = `${Math.floor(y / 10) * 10}年代`;
      decades.set(d, (decades.get(d) ?? 0) + r.count);
    }
    const typeLabel: Record<string, string> = { PAY: 'ペイロード（衛星等）', 'R/B': 'ロケットボディ', DEB: 'デブリ' };
    body.replaceChildren(
      ...(jpn ? [el('p', '', `日本（OWNER=JPN）登録物体：合計${jpn.total.toLocaleString('ja-JP')}件（軌道上${jpn.onOrbit.toLocaleString('ja-JP')}件／落下済み${jpn.decayed.toLocaleString('ja-JP')}件）`)] : []),
      el('h3', '', '物体種別別'), dataTable(['種別', '件数'], byType.map((r) => [typeLabel[r.key] ?? r.key, r.count.toLocaleString('ja-JP')])),
      el('h3', '', '打上げ年代別（打上げ年から集計）'), dataTable(['年代', '件数'], [...decades.entries()].sort().map(([k, v]) => [k, v.toLocaleString('ja-JP')])),
      el('h3', '', '打上げ場所コード別'), dataTable(['場所コード', '件数'], bySite.map((r) => [r.key, r.count.toLocaleString('ja-JP')])),
      el('h3', '', '物体種別×軌道上・落下済み（落下日の有無による集計）'),
      dataTable(['種別', '軌道上（落下日なし）', '落下済み（落下日あり）'],
        [...typeState.entries()].sort().map(([k, v]) => [typeLabel[k] ?? k, v.onOrbit.toLocaleString('ja-JP'), v.decayed.toLocaleString('ja-JP')])),
      el('h3', '', '遠地点高度帯別（カタログ掲載値の集計、現在高度ではありません）'),
      dataTable(['遠地点高度帯', '件数'], bandOrder.map((b) => [b, (bands.get(b) ?? 0).toLocaleString('ja-JP')])),
      el('h3', '', '運用状態コード別（CelesTrakのコード表記そのまま）'),
      dataTable(['運用状態コード', '件数'], [...ops.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, v.toLocaleString('ja-JP')])));
  }).catch(() => { body.replaceChildren(el('p', '', '集計分析の読み込みに失敗しました（未取得）。')); });
  return section;
}

function crossSearchSection(manifest: Manifest): HTMLElement {
  const section = el('section', '');
  section.append(el('h2', '', '実データ横断検索'),
    el('p', 'meta', '収録済み全データセットを横断してキーワード検索します（2文字以上で検索開始、表示は先頭100件まで）。出典・利用条件は各データセットの見出しに表示します。'));
  const search = el('input', 'input');
  search.type = 'search'; search.placeholder = '例：H3、JAXA、リモートセンシング、OHSUMI';
  search.setAttribute('aria-label', '実データを横断検索');
  const holder = el('div', '');
  let token = 0;
  search.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    token += 1;
    const my = token;
    if (q.length < 2) { holder.replaceChildren(); return; }
    holder.replaceChildren(el('p', '', '検索中…'));
    Promise.all(manifest.datasets.map(async (ds) => {
      const parts = await Promise.all(ds.files.map((f) => loadJson<{ rows: unknown[] }>(f)));
      const rows = parts.flatMap((p) => p.rows)
        .filter((r) => JSON.stringify(r).toLowerCase().includes(q));
      return { ds, rows };
    })).then((results) => {
      if (my !== token) return;
      const total = results.reduce((s, r) => s + r.rows.length, 0);
      if (total === 0) { holder.replaceChildren(el('p', '', '該当するデータがありません。')); return; }
      const summary = results.filter((r) => r.rows.length > 0)
        .map((r) => `${r.ds.name}：${r.rows.length.toLocaleString('ja-JP')}件`).join('／');
      const shown: string[][] = [];
      for (const { ds, rows } of results) {
        for (const row of rows) {
          if (shown.length >= 100) break;
          const values = row && typeof row === 'object'
            ? Object.values(row as Record<string, unknown>).map((v) => fmt(v)).join(' / ')
            : fmt(row);
          shown.push([ds.name, values.length > 240 ? `${values.slice(0, 240)}…` : values]);
        }
        if (shown.length >= 100) break;
      }
      const csvBtn = el('button', 'button secondary', '横断検索結果をCSVで保存'); csvBtn.type = 'button';
      csvBtn.addEventListener('click', () => {
        const esc = (v: string) => `"${v.replaceAll('"', '""')}"`;
        const lines = [['データセット', '出典', '利用条件', '内容'].map(esc).join(',')];
        for (const { ds, rows } of results) {
          for (const row of rows) {
            const values = row && typeof row === 'object'
              ? Object.entries(row as Record<string, unknown>).map(([k, v]) => `${k}=${fmt(v)}`).join(' / ')
              : fmt(row);
            lines.push([ds.name, ds.source, ds.license, values].map(esc).join(','));
          }
        }
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = 'cross-search.csv'; a.click();
        URL.revokeObjectURL(a.href);
      });
      holder.replaceChildren(
        el('p', 'meta', `横断検索結果：合計${total.toLocaleString('ja-JP')}件（${summary}）${total > 100 ? '／表示は先頭100件、CSVは全件' : ''}`),
        csvBtn,
        dataTable(['データセット', '内容（要約）'], shown));
    }).catch(() => {
      if (my === token) holder.replaceChildren(el('p', '', '横断検索の読み込みに失敗しました（未取得）。'));
    });
  });
  section.append(search, holder);
  return section;
}

function dataPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', '実データ検索'), notice(),
    el('p', '', '利用条件を確認できた公式・公開データのみを収録しています。静的スナップショットを定期再取得で更新します（目録取得日は下記、各データセットの取得日は目録注記参照）。欠損は「データなし」と表示し、0と区別します。'));
  const body = el('div', '', '読み込み中…');
  page.append(body);
  loadJson<Manifest>('data-manifest.json').then((manifest) => {
    const toc = el('nav', 'row');
    toc.setAttribute('aria-label', 'データセット目次');
    for (const ds of manifest.datasets) {
      const a = el('a', 'chip', `${ds.name}（${ds.count.toLocaleString('ja-JP')}件）`);
      a.href = `#/data`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById(`dataset-${ds.id}`)?.scrollIntoView({ behavior: 'smooth' });
      });
      toc.append(a);
    }
    body.replaceChildren(
      el('p', 'meta', `収録合計：${manifest.totalCount.toLocaleString('ja-JP')}件／取得日：${manifest.fetchedAt}`),
      ...(manifest.notes ?? []).map((n) => el('p', 'meta', `注記：${n}`)),
      el('h2', '', 'データセット目次'), toc,
      crossSearchSection(manifest),
      analysisSection(),
      ...manifest.datasets.map((ds) => datasetSection(ds, manifest.fetchedAt)));
  }).catch(() => { body.replaceChildren(el('p', '', '実データ目録の読み込みに失敗しました（未取得）。')); });
  root.replaceChildren(page);
}

function regionsPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', '宇宙関連施設・地域別（47都道府県）'), notice(),
    el('p', '', '都道府県ごとに、公式情報で確認できた宇宙関連施設・機関・産業集積の内容を表示します。確認できていない県はその旨を明記し、公式の確認先を案内します。'));
  const search = el('input', 'input');
  search.type = 'search'; search.placeholder = '都道府県名で検索'; search.setAttribute('aria-label', '都道府県を検索');
  const holder = el('div', '');
  const draw = () => {
    const q = search.value.trim();
    const filtered = q ? REGION_NOTES.filter((r) => `${r.prefecture}${r.summary}`.includes(q)) : REGION_NOTES;
    const grid = el('div', 'card-grid');
    for (const r of filtered) {
      const card = el('article', 'card');
      card.append(el('h3', '', r.prefecture), el('p', '', r.summary),
        el('p', 'meta', `出典：${r.sourceName}／${CONFIRMED}`), link(r.sourceUrl, '公式ページを開く'));
      grid.append(card);
    }
    holder.replaceChildren(filtered.length ? grid : el('p', '', '該当する都道府県がありません。'));
  };
  search.addEventListener('input', draw);
  draw();
  page.append(search, holder, el('h2', '', '施設の分類'), categoryCards(FACILITY_CATEGORIES));
  root.replaceChildren(page);
}

function topPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'JAPAN SPACE INTELLIGENCE'), notice());
  const stats = el('div', 'card-grid');
  const body = el('div', '', '読み込み中…');
  page.append(body);
  loadJson<Manifest>('data-manifest.json').then((manifest) => {
    const total = el('article', 'card stat-card');
    total.append(el('p', 'stat-value', manifest.totalCount.toLocaleString('ja-JP')), el('p', 'stat-label', '収録実データ件数'));
    stats.append(total);
    for (const ds of manifest.datasets) {
      const card = el('article', 'card stat-card');
      card.append(el('p', 'stat-value', ds.count.toLocaleString('ja-JP')), el('p', 'stat-label', ds.name));
      stats.append(card);
    }
    body.replaceChildren(stats,
      el('p', 'meta', `実データ取得日：${manifest.fetchedAt}。出典・利用条件は実データ検索ページに表示します。`));
  }).catch(() => { body.replaceChildren(el('p', '', '実データ目録の読み込みに失敗しました（未取得）。')); });
  const features: [string, string, string][] = [
    ['宇宙関連企業検索', 'ロケット・衛星・通信・測位・地球観測など15分野で企業・技術を整理します。', '#/companies'],
    ['ロケット・打ち上げ', '日本のロケットと射場、打ち上げ情報の公式確認先を整理します。未確定予定は確定表示しません。', '#/rockets'],
    ['人工衛星', '地球観測・通信・測位・気象・科学など分類別に衛星情報を整理します。', '#/satellites'],
    ['宇宙開発プロジェクト', '国の事業、JAXA、民間、大学、国際共同プロジェクトを整理します。', '#/projects'],
    ['衛星データカタログ', '公開衛星データの所在・提供主体・利用条件・取得方法を整理します。', '#/datasets'],
    ['AI宇宙相談', '質問を整理し、出典付きで確認するためのチェックリストと指示文を作ります。', '#/ai'],
  ];
  const grid = el('div', 'card-grid');
  for (const [title, text, href] of features) {
    const card = el('article', 'card');
    const a = el('a', 'chip', '開く'); a.href = href;
    card.append(el('h3', '', title), el('p', '', text), a);
    grid.append(card);
  }
  page.append(el('h2', '', '主な機能'), grid);
  root.replaceChildren(page);
}

const BOOKMARK_KEY = 'japan-space-intelligence-bookmarks';
function loadBookmarks(): { title: string; url: string; memo: string }[] {
  try { return JSON.parse(localStorage.getItem(BOOKMARK_KEY) ?? '[]') as { title: string; url: string; memo: string }[]; }
  catch { return []; }
}
function bookmarksPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'ブックマーク'), notice(),
    el('p', '', 'ブックマークとメモはこのブラウザ内にのみ保存されます。サーバーには送信されません。'));
  const form = el('form', 'form');
  const title = el('input', 'input'); title.required = true; title.placeholder = 'タイトル';
  const url = el('input', 'input'); url.type = 'url'; url.required = true; url.placeholder = 'https://…';
  const memo = el('input', 'input'); memo.placeholder = 'メモ（任意）';
  const submit = el('button', 'button', '追加'); submit.type = 'submit';
  form.append(title, url, memo, submit);
  const list = el('div', '');
  const draw = () => {
    const items = loadBookmarks();
    list.replaceChildren(...(items.length ? items.map((item, i) => {
      const row = el('div', 'row task-row');
      const a = el('a', '', item.title); a.href = item.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
      const del = el('button', 'button secondary', '削除'); del.type = 'button';
      del.addEventListener('click', () => {
        const nextItems = loadBookmarks(); nextItems.splice(i, 1);
        localStorage.setItem(BOOKMARK_KEY, JSON.stringify(nextItems)); draw();
      });
      row.append(a, el('span', 'meta', item.memo), del);
      return row;
    }) : [el('p', '', 'ブックマークはまだありません。')]));
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const items = loadBookmarks();
    items.push({ title: title.value.trim(), url: url.value.trim(), memo: memo.value.trim() });
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(items));
    form.reset(); draw();
  });
  draw();
  page.append(form, list);
  root.replaceChildren(page);
}

function aiPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'AI宇宙相談'), notice(),
    el('p', '', 'この画面は対話型AIではありません。質問を整理するチェックリストと、ブラウザ版AIに貼る指示文を作成します。AIの生成情報を公式発表や確定した事実として扱わず、回答には出典・公開日・情報の確実性を確認してください。輸出管理・安全保障に関わる判断は公式情報と専門家に確認してください。'));
  const checks = [
    '知りたい分野（企業・ロケット・衛星・プロジェクト・衛星データ・資金制度）を決めた',
    '対象の地域・時期・用途を整理した',
    '公式情報（JAXA・内閣府・経済産業省等）で確認する前提にした',
    '実測・公表・推計・予測を区別して聞くことにした',
    '未確定の打ち上げ予定を確定として扱わないことにした',
  ];
  const list = el('div', '');
  for (const c of checks) {
    const label = el('label', 'row');
    const box = el('input', ''); box.type = 'checkbox';
    label.append(box, el('span', '', c));
    list.append(label);
  }
  const question = el('textarea', 'input'); question.rows = 4; question.placeholder = '質問を入力（例：地球観測衛星を開発している日本の企業と、衛星データの利用条件を知りたい）';
  const output = el('pre', 'doc-body', '');
  const make = el('button', 'button', '指示文を作成'); make.type = 'button';
  make.addEventListener('click', () => {
    output.textContent = `あなたは宇宙産業情報の調査補助です。次の質問に、公的機関・公式発表の公開情報に基づいて答えてください。\n- 出典名・公式URL・公開日・確認状態を各項目に付ける\n- 実測値・公表値・推計値・予測値を区別する\n- 架空の企業・衛星・ロケット・打ち上げ情報を作らない\n- 未確定の打ち上げ予定を確定情報として書かない\n- 機密・非公開情報、輸出管理・安全保障上の規制対象情報には触れない\n- 確認できない項目は「未確認」と理由を明記する\n\n質問：${question.value.trim() || '（未入力）'}`;
  });
  page.append(el('h2', '', '相談前チェックリスト'), list, el('h2', '', '質問と指示文'), question, make, output);
  root.replaceChildren(page);
}

function sourcesPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', 'データソース'), notice(),
    el('p', '', '無料で利用可能な公式公開情報を優先します。各データソースについて、利用条件・商用利用可否・再配布可否を確認し、条件が不明なデータは取り込まず公式リンクで案内します。'));
  const body = el('div', '', '読み込み中…');
  page.append(body);
  loadJson<Manifest>('data-manifest.json').then((manifest) => {
    body.replaceChildren(
      el('h2', '', '収録済み実データ'),
      dataTable(['データセット', '件数', '出典', '利用条件'],
        manifest.datasets.map((ds) => [ds.name, ds.count.toLocaleString('ja-JP'), ds.source, ds.license])),
      ...(manifest.notes ?? []).map((n) => el('p', 'meta', `注記：${n}`)));
  }).catch(() => { body.replaceChildren(el('p', '', '実データ目録の読み込みに失敗しました（未取得）。')); });
  page.append(el('h2', '', '宇宙ニュース・公式情報源'), categoryCards(NEWS_SOURCES));
  root.replaceChildren(page);
}

function aboutPage(): void {
  const page = el('section', '');
  page.append(el('h1', '', '運用方針'), notice());
  const items: [string, string][] = [
    ['完全無料', '有料API・従量課金・自動アップグレード・自動チャージ・クレジットカード登録必須サービスは採用しません。無料枠を超えた場合は処理を停止し、回復を待ちます。'],
    ['公開情報のみ', '機密情報・非公開情報を収集しません。輸出管理・安全保障上の規制に配慮し、軍事・防衛関連情報は公式に公開された範囲に限定します。'],
    ['正確性', '架空の企業・衛星・ロケット・打ち上げ情報を生成しません。未確定の打ち上げ予定を確定情報として表示せず、実測値・公表値・推計値・予測値を区別します。確認できない項目は理由付きで未確認と明記します。'],
    ['出典と利用条件', 'すべての情報に出典・公開日・更新日・利用条件・確認状態を表示します。無断スクレイピングは行わず、利用条件を確認できたデータのみ取り込みます。衛星画像や軌道データは提供元の利用条件に従います。'],
    ['AIの扱い', 'AIの生成情報を公式発表や確定した事実として扱いません。AI相談はチェックリストと指示文作成の補助に限定します。'],
    ['個人情報', '個人情報は必要最小限とし、ブックマーク等はブラウザ内にのみ保存します。'],
    ['訂正', '誤情報が確認された場合は速やかに修正します。最新の正確な情報は各公式ページで確認してください。'],
    ['未実装', 'AI分析・デジタルツイン・事業機会分析・産業予測などの高度化機能は未実装です。基礎データの品質確保後に段階的に追加します。'],
  ];
  const grid = el('div', 'card-grid');
  for (const [title, text] of items) {
    const card = el('article', 'card');
    card.append(el('h3', '', title), el('p', '', text));
    grid.append(card);
  }
  page.append(grid);
  root.replaceChildren(page);
}

function route(): void {
  const hash = location.hash || '#/';
  switch (hash) {
    case '#/companies': categoryPage('宇宙関連企業検索', '宇宙関連企業を15分野で整理します。企業情報は公式発表・公開情報を基本とし、出典・更新日を表示します。', COMPANY_CATEGORIES, '分野名で検索'); break;
    case '#/rockets': categoryPage('ロケット・打ち上げ情報', '日本のロケット・射場・打ち上げ情報の公式確認先を整理します。予定・延期・中止・成功・失敗の状態は公式発表で確認し、未確定予定を確定表示しません。', ROCKET_CATEGORIES, 'ロケット・射場で検索'); break;
    case '#/satellites': categoryPage('人工衛星データベース', '人工衛星を分類別に整理します。運用状態・軌道情報は公開情報の範囲で扱います。', SATELLITE_CATEGORIES, '衛星分類で検索'); break;
    case '#/projects': categoryPage('宇宙開発プロジェクト', '国の事業、JAXA、民間企業、大学、国際共同の宇宙開発プロジェクトを整理します。', PROJECT_CATEGORIES, 'プロジェクトで検索'); break;
    case '#/facilities': regionsPage(); break;
    case '#/datasets': categoryPage('衛星データカタログ', '公開衛星データの所在・提供主体・利用条件・取得方法を整理します。データそのものの転載ではなく、利用条件を確認して提供元へ案内します。', DATASET_CATEGORIES, 'データ種別で検索'); break;
    case '#/technology': categoryPage('宇宙技術データベース', '宇宙技術を15分野で整理します。論文・特許の詳細は技術専門の連携先と重複管理しません。', TECHNOLOGY_CATEGORIES, '技術分野で検索'); break;
    case '#/market': categoryPage('宇宙産業市場分析', '市場規模・企業数・雇用・投資などを整理します。実測値・公表値・推計値・予測値を明確に区別します。', MARKET_CATEGORIES, '市場項目で検索'); break;
    case '#/funding': categoryPage('資金・支援制度', '補助金・助成金・研究開発支援・公募などの公式情報を整理します。募集期間・条件は公式公募要領で確認してください。', FUNDING_CATEGORIES, '制度で検索'); break;
    case '#/news': categoryPage('宇宙ニュース・イベント', '宇宙関連の公式情報源を整理します。ニュースの出典・公開日・元記事リンクを必ず確認してください。', NEWS_SOURCES, '情報源で検索'); break;
    case '#/data': dataPage(); break;
    case '#/bookmarks': bookmarksPage(); break;
    case '#/ai': aiPage(); break;
    case '#/sources': sourcesPage(); break;
    case '#/about': aboutPage(); break;
    default: topPage();
  }
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
route();
