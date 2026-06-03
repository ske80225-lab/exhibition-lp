# CLAUDE.md — LP開発指針（リキッドデザイン・保守重視）

> このファイルは社内コーダーが迷わず作業できるよう、設計思想・計算ルール・コーディング規約をまとめたものです。
> 他プロジェクトへの転用を想定した汎用テンプレートです。プロジェクト固有の数値は「★カスタマイズ箇所」として明記しています。

---

## 1. 基本コマンド

このプロジェクトはビルドツールを使わない **静的HTML/CSS/JS** 構成です。

```bash
# ローカルプレビュー（Node.js が入っていれば）
npx serve .
# または
python3 -m http.server 8080

# ファイル構成確認
ls -la

# デプロイ（FTPアップロード or サーバーへのscp）
# ★カスタマイズ: デプロイ先のサーバー情報を記載する
# scp -r . user@example.com:/var/www/html/project/
```

> **注意**: `file://` プロトコルで直接開くとフォント・画像パスがずれる場合があります。
> 必ずローカルサーバー経由で確認してください。

---

## 2. ファイル構成

```
/
├── index.html          # メインHTML
├── css/
│   └── style.css       # 全スタイル（単一ファイル管理）
├── js/
│   └── main.js         # 全スクリプト（単一ファイル管理）
├── img/                # 画像素材
└── CLAUDE.md           # 本ドキュメント
```

> 規模が小さいLPは CSS・JS を各1ファイルにまとめて管理します。
> セクションが増えたら `style.css` 内のセクションコメントで区切ります（ファイル分割はしない）。

---

## 3. リキッドデザインの計算規則

### 3-1. 基準値の設定

```css
:root {
  /* ★カスタマイズ: Figmaデザインの基準幅に合わせて変更する */
  --base-pc: 1366;   /* PC デザイン幅 (px) */
  --base-sp: 390;    /* SP デザイン幅 (px) */

  /*
    --vw: JS が window.innerWidth を --vw-max でクランプして設定する (px単位)
    フォールバック（JS未実行時）: 100vw
  */
  --vw: 100vw;
}
```

| 変数 | 意味 | ★変更タイミング |
|------|------|----------------|
| `--base-pc` | FigmaのPCアートボード幅 | デザイン幅変更時 |
| `--base-sp` | FigmaのSPアートボード幅 | デザイン幅変更時 |
| `--vw` | JSが動的に更新するビューポート幅 | 触らない（JS管理） |

### 3-2. スケーリング計算式

**基本形**（Figmaのpx値をそのまま変数に入れる）:

```css
/* PC レイアウト */
.element {
  --pc-width: 268;   /* Figma PC: 幅 268px */
  --pc-height: 68;   /* Figma PC: 高さ 68px */

  width:  calc(var(--pc-width)  * var(--vw) / var(--base-pc));
  height: calc(var(--pc-height) * var(--vw) / var(--base-pc));
}

/* SP レイアウト（@media内） */
@media (max-width: 1024px) {
  .element {
    --sp-width: 200;   /* Figma SP: 幅 200px */

    width: calc(var(--sp-width) * 100vw / var(--base-sp));
  }
}
```

**読み方**: `Figmaのpx値 × 現在のvw ÷ デザイン基準幅` = 比例した実寸

### 3-3. 上限キャップ（超大画面対応）

```javascript
// js/main.js で管理
var VW_MAX = 1920;   // ★カスタマイズ: スケーリングを止める最大幅

function updateVw() {
  var vw = Math.min(window.innerWidth, VW_MAX);
  document.documentElement.style.setProperty('--vw', vw + 'px');
  // 上限超えたら body を中央寄せ
  if (window.innerWidth > VW_MAX) {
    document.body.classList.add('is-capped');
  } else {
    document.body.classList.remove('is-capped');
  }
}
```

```css
/* 上限超過時の中央寄せ */
body.is-capped {
  display: flex;
  flex-direction: column;
  align-items: center;
}
```

### 3-4. px固定にしてよいもの

以下は **スケーリングせず px 固定** にします:

- `border: 1px solid` などボーダー線
- `border-radius` の極小値（4px以下）
- `outline`（フォーカスリング）
- アイコンの最小サイズ（可読性が壊れるもの）

### 3-5. `clamp()` を使う場合

文字サイズなど、急激な変化を避けたい場合は `clamp()` を使います:

```css
/* 書式: clamp(最小値, 理想値, 最大値) */
/* 理想値は「Figmaのpx ÷ 基準幅 × 100vw」で求める */

/* 例: PC 20px / SP 14px のフォントサイズ */
font-size: clamp(
  14px,                              /* SP最小 */
  calc(20 * 100vw / var(--base-pc)), /* 理想(比例) */
  20px                               /* PC最大 */
);
```

> `clamp()` はFigmaの中間状態が保証されない場合に使います。
> 通常は `--pc-XXX` 変数 + `calc()` で統一し、`clamp()` は例外扱いとします。

---

## 4. CSS変数（デザイントークン）

`:root` に全トークンを集約し、**変数を書き換えるだけで全体が変わる**設計にします。

```css
:root {
  /* ===== カラーパレット ===== */
  /* ★カスタマイズ: プロジェクトのブランドカラーに変更する */
  --color-primary:   #dcfe00;   /* メインブランドカラー */
  --color-secondary: #40801d;   /* サブカラー */
  --color-black:     #1a1a1a;   /* テキスト黒 */
  --color-white:     #ffffff;   /* 白 */
  --color-bg-gray:   #f3f2f0;   /* 背景グレー */
  --color-footer:    #424242;   /* フッター背景 */
  --color-overlay:   #083b04;   /* 画像オーバーレイ */

  /* ===== フォント ===== */
  /* ★カスタマイズ: 使用フォントに変更する */
  --font-ja: 'Noto Sans JP', sans-serif;
  --font-en: 'Montserrat', sans-serif;

  /* ===== シャドウ ===== */
  --shadow-card: 0 0 20px 0 rgba(3, 64, 3, 0.4);
  --shadow-hero: 0 0 20px 0 #034003;
}
```

> **ルール**: 色・フォント・シャドウを直書きしない。必ず変数経由で参照する。
> 変数名は `--{カテゴリ}-{役割}` の形式を守る。

---

## 5. コーディング規約（保守性重視）

### 5-1. クラス命名（BEM ベース）

```
Block__Element--Modifier
```

| パターン | 例 | 用途 |
|---------|-----|------|
| Block | `.site-header` | 独立したUIコンポーネント |
| Block__Element | `.header-logo__img` | Block内の構成要素 |
| Block--Modifier | `.header--dark` | 見た目のバリエーション |
| JS状態 | `.is-open`, `.is-scrolled` | JavaScriptが付与する状態クラス |

```html
<!-- 良い例: クラス名から構造が読める -->
<header class="site-header is-fv">
  <div class="header-inner">
    <a class="header-logo">
      <img class="header-logo__img header-logo__img--white">
    </a>
    <nav class="header-nav">
      <a class="header-nav__link">テキスト</a>
    </nav>
  </div>
</header>

<!-- 悪い例: 役割が不明なクラス名 -->
<header class="hd active">
  <div class="inner">
    <a class="logo"><img class="img1 white"></a>
  </div>
</header>
```

### 5-2. CSSセクション区切り

`style.css` は以下の構造で管理します:

```css
/* ============================================================
  0. リセット & ベース
============================================================ */

/* ============================================================
  1. CSS変数（デザイントークン）
============================================================ */

/* ============================================================
  2. ヘッダー
  Figma参照 (PC / 1366px):
    height: 100px / ロゴ: 96×57px / CTA: 268×68px
  Figma参照 (SP / 390px):
    height: 60px / ロゴ: 64×38px
============================================================ */

/* ============================================================
  3. メインビジュアル（MV）
============================================================ */

/* 以降、セクション順に記述 */
```

> **ルール**: 各セクションの冒頭に **Figmaの参照値（PC/SP両方）** をコメントで記載する。
> 後から数値を見てFigmaを開かずに意図が分かる状態を維持する。

### 5-3. セクション内の変数定義パターン

```css
/* セクション固有の数値は要素直下に定義する */
.site-header {
  --pc-h: 100;   /* Figma PC: ヘッダー高さ */
  --sp-h: 60;    /* Figma SP: ヘッダー高さ */

  height: calc(var(--pc-h) * var(--vw) / var(--base-pc));
}
```

> セクションスコープの変数はその要素に定義する（`:root` に書かない）。
> `:root` はプロジェクト全体で使い回すトークンのみ置く。

### 5-4. HTMLセマンティクス

```html
<!-- セマンティックなタグを使う -->
<header>   <!-- サイトヘッダー -->
<nav>      <!-- ナビゲーション -->
<main>     <!-- メインコンテンツ -->
<section>  <!-- 独立したセクション -->
<article>  <!-- 独立した記事・コンテンツ -->
<footer>   <!-- フッター -->
<h1>〜<h6> <!-- 見出し（順序を守る） -->
<ul><li>   <!-- リスト -->
<button>   <!-- クリック操作 -->
<a>        <!-- リンク遷移 -->
```

- `div` は意味を持たないラッパーとしてのみ使用する
- ネストは **最大4〜5階層** を目安にする
- `aria-label` / `aria-hidden` / `aria-expanded` を適切に付与する

---

## 6. JavaScript 規約

### 6-1. 基本方針

- **Vanilla JS**（ライブラリなし）で記述する
- `(function() { 'use strict'; })()` でIIFEラップする
- ES5互換（`var` / `function` 宣言）を原則とする（IE対応が不要なら `const/let` 可）

### 6-2. 定数の管理

```javascript
/* --------------------------------------------------
  定数（★カスタマイズ: 数値を変更する場所）
-------------------------------------------------- */
var SP_BREAKPOINT    = 1024;   // SP/PCのブレークポイント (px)
var VW_MAX           = 1920;   // スケーリング上限 (px)
var SCROLL_THRESHOLD = 10;     // ヘッダー変化の閾値 (px)
var SLIDE_SPEED      = 0.5;    // スライド速度 (px/frame)
```

> 数値を直書きせず、ファイル冒頭の定数ブロックに集約する。

### 6-3. DOM取得とnullガード

```javascript
var header = document.getElementById('site-header');

// nullガードを必ず書く
function updateHeaderState() {
  if (!header) return;
  // 処理...
}
```

### 6-4. イベントリスナー

```javascript
// スクロール・リサイズは passive: true を指定
window.addEventListener('scroll', handler, { passive: true });
window.addEventListener('resize', handler, { passive: true });

// rAFでスロットリング（スクロールイベント内の重い処理）
var ticking = false;
window.addEventListener('scroll', function () {
  if (!ticking) {
    window.requestAnimationFrame(function () {
      heavyProcess();
      ticking = false;
    });
    ticking = true;
  }
}, { passive: true });
```

---

## 7. アクセシビリティ規約

### 7-1. 必須対応

```html
<!-- フォーカス可能なインタラクション要素には aria-label -->
<button aria-label="メニューを開く" aria-expanded="false">

<!-- 非表示の装飾要素 -->
<img aria-hidden="true">
<svg aria-hidden="true">

<!-- ナビゲーションには landmark -->
<nav aria-label="グローバルナビゲーション">

<!-- 画像には alt（装飾以外） -->
<img src="logo.svg" alt="会社名">
```

### 7-2. キーボード操作

- `Escape` キーでモーダル・ドロワーを閉じる
- フォーカストラップが必要なモーダルには実装する
- `:focus-visible` でフォーカスリングを表示する

---

## 8. コメントルール

### 8-1. CSSコメント

```css
/* ============================================================
  大セクション区切り（両端 60文字のイコール）
============================================================ */

/* -- 小セクション区切り -- */

/* インラインコメント: Figmaの参照値や計算の意図を日本語で書く */
--pc-pad-l: 24;   /* Figma PC: ロゴの left 値をそのまま左パディングに利用 */
```

### 8-2. JSコメント

```javascript
/* ==================================================
  大セクション（両端 50文字のイコール）
================================================== */

/* --------------------------------------------------
  小セクション（両端 50文字のハイフン）
-------------------------------------------------- */

// 1行コメント: 処理の意図を日本語で書く
// SP は CSS で常に白背景なので PC のみ判定
```

### 8-3. HTMLコメント

```html
<!-- ========================================
  セクション名（大文字）
======================================== -->

<!-- セクション終了タグ -->
</div><!-- /.header-inner -->
```

> **ルール**: セクション終了タグには `<!-- /.クラス名 -->` を付ける（深いネストの閉じタグが判別しやすくなる）。

---

## 9. ブレークポイント

```css
/* ★カスタマイズ: ブレークポイントをプロジェクトに合わせて変更する */

/* SP（1024px以下） */
@media (max-width: 1024px) { }

/* SP小（480px以下、必要な場合のみ） */
@media (max-width: 480px) { }
```

> デフォルトスタイル = PC。`@media (max-width: ...)` でSP上書きするモバイルファーストの逆（PCファースト）を採用しています。
> LPはPCデザインが先に存在することが多いため、この方向で統一します。

---

## 10. 画像・アセット規約

```html
<!-- width/height属性でレイアウトシフト(CLS)を防ぐ -->
<img src="img/logo.svg" alt="会社名" width="96" height="58">

<!-- 大きな画像にはloading="lazy" -->
<img src="img/hero.jpg" alt="" loading="lazy">

<!-- 装飾画像は aria-hidden -->
<img src="img/deco.svg" alt="" aria-hidden="true">
```

- 画像形式: 写真 → `.jpg` / イラスト・ロゴ → `.svg` / 透過PNG必要な場合 → `.png`
- アイコンは可能な限り **SVGインライン** または `<img>` で `aria-hidden="true"`
- OGP画像: `ogp.jpg`（1200×630px 推奨）

---

## 11. チェックリスト（コーディング完了時）

- [ ] Figmaの全セクションと照合（PC・SP両方）
- [ ] 1920px超のブラウザで中央寄せ確認
- [ ] 320px幅でレイアウト崩れがないか確認
- [ ] キーボード操作（Tab・Escape）の動作確認
- [ ] 画像の `alt` 属性が全て設定されているか確認
- [ ] `aria-label` / `aria-expanded` が正しく動作するか確認
- [ ] `npx serve .` でローカル確認（`file://` NG）
- [ ] CSS変数（`:root`）の色・フォントがデザインと一致するか確認

---

## 12. ★カスタマイズ箇所まとめ（テンプレート転用時）

新規プロジェクトへ転用する際に変更が必要な箇所一覧:

| 項目 | 場所 | 変更内容 |
|------|------|---------|
| PC基準幅 | `css/style.css` `:root` `--base-pc` | FigmaのPCアートボード幅 |
| SP基準幅 | `css/style.css` `:root` `--base-sp` | FigmaのSPアートボード幅 |
| スケーリング上限 | `js/main.js` `VW_MAX` | 通常1920px |
| ブレークポイント | `js/main.js` `SP_BREAKPOINT` | 通常1024px |
| カラーパレット | `css/style.css` `:root` `--color-*` | ブランドカラー |
| フォント | `index.html` Google Fonts URL + `css/style.css` `--font-*` | 使用フォント |
| OGPタグ | `index.html` `<head>` | タイトル・description・ogp.jpg |
