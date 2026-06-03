(function () {
  'use strict';

  /* ==================================================
    定数（★カスタマイズ: 数値を変更する場所）
  ================================================== */
  var SP_BREAKPOINT      = 1024;   // SP/PC のブレークポイント (px)
  var SCROLL_THRESHOLD   = 10;     // ヘッダーシャドウを付与するスクロール閾値 (px)
  var CAROUSEL_INTERVAL  = 3500;   // MV カルーセル自動切り替え間隔 (ms)
  var PRODUCTION_INTERVAL = 4000;  // Productionスライダー自動切り替え間隔 (ms)

  /* ==================================================
    要素取得
  ================================================== */
  var header    = document.getElementById('site-header');
  var hamburger = document.getElementById('hamburger');
  var drawer    = document.getElementById('drawer');
  var overlay   = document.getElementById('drawer-overlay');
  var mv        = document.querySelector('.mv');
  var pageBg    = document.querySelector('.page-bg');

  /* --------------------------------------------------
    --vw の動的更新
    上限なし: 画面幅に合わせて等倍スケーリング
    JS 未実行時のフォールバックは CSS の `--vw: 100vw`
  -------------------------------------------------- */
  function updateVw() {
    document.documentElement.style.setProperty('--vw', window.innerWidth + 'px');
  }

  /* --------------------------------------------------
    固定背景: MV セクションの下端から表示開始
    clip-path を MV bottom の viewport 座標に合わせて更新
    scroll=0 → bg は MV 下端(668px相当)以下のみ表示
    scroll≥MVheight → bg は全画面に表示
  -------------------------------------------------- */
  function updatePageBgClip() {
    if (!pageBg) return;
    var clipTop = 0;
    if (mv) {
      clipTop = Math.max(0, Math.ceil(mv.getBoundingClientRect().bottom));
    }
    pageBg.style.clipPath = 'inset(' + clipTop + 'px 0 0 0)';
  }

  /* --------------------------------------------------
    ヘッダー: スクロール状態の切り替え
  -------------------------------------------------- */
  function updateHeaderScroll() {
    if (!header) return;
    if (window.scrollY > SCROLL_THRESHOLD) {
      header.classList.add('is-scrolled');
    } else {
      header.classList.remove('is-scrolled');
    }
  }

  /* --------------------------------------------------
    ドロワー: 開く
  -------------------------------------------------- */
  function openDrawer() {
    if (!drawer || !hamburger || !header) return;
    drawer.classList.add('is-open');
    drawer.setAttribute('aria-hidden', 'false');
    hamburger.setAttribute('aria-expanded', 'true');
    hamburger.setAttribute('aria-label', 'メニューを閉じる');
    header.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  /* --------------------------------------------------
    ドロワー: 閉じる
  -------------------------------------------------- */
  function closeDrawer() {
    if (!drawer || !hamburger || !header) return;
    drawer.classList.remove('is-open');
    drawer.setAttribute('aria-hidden', 'true');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'メニューを開く');
    header.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* --------------------------------------------------
    MV カルーセル（自動切り替え）
    3枚を center / left / right にローテーション
    diff=(i - currentIndex + n) % n:
      0 → center（大・手前）
      1 → right（小・奥右）
      2 → left（小・奥左）
  -------------------------------------------------- */
  var carouselItems = document.querySelectorAll('.mv__carousel-item');
  var carouselIndex = 0;

  function updateCarousel() {
    var n = carouselItems.length;
    if (n === 0) return;

    for (var i = 0; i < n; i++) {
      var item = carouselItems[i];
      item.classList.remove(
        'mv__carousel-item--center',
        'mv__carousel-item--left',
        'mv__carousel-item--right'
      );
      var diff = (i - carouselIndex + n) % n;
      if (diff === 0) {
        item.classList.add('mv__carousel-item--center');
        item.setAttribute('aria-hidden', 'false');
      } else if (diff === 1) {
        item.classList.add('mv__carousel-item--right');
        item.setAttribute('aria-hidden', 'true');
      } else {
        item.classList.add('mv__carousel-item--left');
        item.setAttribute('aria-hidden', 'true');
      }
    }
  }

  function startCarousel() {
    if (carouselItems.length < 2) return;
    updateCarousel();
    setInterval(function () {
      carouselIndex = (carouselIndex + 1) % carouselItems.length;
      updateCarousel();
    }, CAROUSEL_INTERVAL);
  }

  /* ==================================================
    イベント登録 & 初期化
  ================================================== */

  // --vw 初期設定 & リサイズ時更新
  updateVw();
  window.addEventListener('resize', function () {
    updateVw();
    updatePageBgClip();
    // SP ↔ PC 切り替え時にスライドオフセットを再計算
    setProductionSlide(currentSlide);
  }, { passive: true });

  // スクロール時: ヘッダー状態 + 固定背景クリップを同時更新（rAF スロットリング）
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(function () {
        updateHeaderScroll();
        updatePageBgClip();
        ticking = false;
      });
      ticking = true;
    }
  }, { passive: true });
  updateHeaderScroll();
  updatePageBgClip();   // 初期クリップ設定

  // ハンバーガーボタン
  if (hamburger) {
    hamburger.addEventListener('click', function () {
      if (drawer && drawer.classList.contains('is-open')) {
        closeDrawer();
      } else {
        openDrawer();
      }
    });
  }

  // ドロワー内リンクをクリックしたら閉じる
  if (drawer) {
    var drawerLinks = drawer.querySelectorAll('a');
    for (var i = 0; i < drawerLinks.length; i++) {
      drawerLinks[i].addEventListener('click', closeDrawer);
    }
  }

  // オーバーレイクリックで閉じる
  if (overlay) {
    overlay.addEventListener('click', closeDrawer);
  }

  // Escape キーでドロワーを閉じる
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeDrawer();
    }
  });

  // MV カルーセル起動
  startCarousel();

  /* --------------------------------------------------
    Productionスライダー（手動ドット + 自動切り替え）
    各スライドの offset 値は Figma PC px 単位:
      slide 0: 0px
      slide 1: -(737 + 64) = -801px
      slide 2: -(737 + 64 + 737 + 64) = -1602px
    CSS が var(--vw) / var(--base-pc) でスケーリングするため
    PC・SP ともに同一の値で正しく動作する
  -------------------------------------------------- */
  var productionTrack    = document.getElementById('production-track');
  var productionDots     = document.querySelectorAll('.production__dot');
  /*
    PC オフセット（Figma PC px 単位 / base-pc=1366 でスケーリング）:
      viewport(1172) - slide(737) / 2 = 217.5px 中央寄せ
      slide0=0-217.5=217.5 / slide1=801-217.5=-583.5 / slide2=1602-217.5=-1384.5
    SP オフセット（Figma SP px 単位 / base-sp=390 でスケーリング）:
      viewport=318px / slide-w=294px / 中央寄せ=(318-294)/2=12px
      slide0=12 / slide1=12-318=-306 / slide2=12-636=-624
  */
  var PC_SLIDE_OFFSETS   = [217.5, -583.5, -1384.5];
  var SP_SLIDE_OFFSETS   = [12, -306, -624];
  var currentSlide       = 0;
  var productionTimer    = null;

  function getProductionOffsets() {
    return window.innerWidth <= SP_BREAKPOINT ? SP_SLIDE_OFFSETS : PC_SLIDE_OFFSETS;
  }

  function setProductionSlide(index) {
    if (!productionTrack) return;
    currentSlide = index;
    productionTrack.style.setProperty('--slide-offset', getProductionOffsets()[index]);
    for (var j = 0; j < productionDots.length; j++) {
      var isActive = j === index;
      productionDots[j].classList.toggle('production__dot--active', isActive);
      productionDots[j].setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
  }

  function advanceProductionSlide() {
    setProductionSlide((currentSlide + 1) % slideOffsets.length);
  }

  function startProductionTimer() {
    productionTimer = setInterval(advanceProductionSlide, PRODUCTION_INTERVAL);
  }

  function resetProductionTimer() {
    clearInterval(productionTimer);
    startProductionTimer();
  }

  for (var k = 0; k < productionDots.length; k++) {
    (function (idx) {
      productionDots[idx].addEventListener('click', function () {
        setProductionSlide(idx);
        resetProductionTimer();   // 手動操作でタイマーリセット
      });
    })(k);
  }

  // 自動切り替え起動
  if (productionTrack && productionDots.length > 0) {
    setProductionSlide(0);   // 初期状態を明示的にセット
    startProductionTimer();
  }

  /* --------------------------------------------------
    Worksカルーセル（手動ドット + 自動切り替え）
    PC: スライド幅(516) + gap(30) = 546px ステップ / base-pc スケール
    SP: スライド幅(294) + gap(24) = 318px ステップ / base-sp スケール
        中央寄せ=(318-294)/2=12px
  -------------------------------------------------- */
  var worksTrack          = document.getElementById('works-track');
  var worksDots           = document.querySelectorAll('.works__dot');
  var PC_WORKS_OFFSETS    = [0, -546, -1092, -946];
  var SP_WORKS_OFFSETS    = [12, -306, -624, -942];

  function getWorksOffsets() {
    return window.innerWidth <= SP_BREAKPOINT ? SP_WORKS_OFFSETS : PC_WORKS_OFFSETS;
  }
  var currentWorksSlide = 0;
  var worksTimer = null;

  function setWorksSlide(index) {
    if (!worksTrack) return;
    currentWorksSlide = index;
    worksTrack.style.setProperty('--works-offset', getWorksOffsets()[index]);
    for (var j = 0; j < worksDots.length; j++) {
      var isActive = j === index;
      worksDots[j].classList.toggle('works__dot--active', isActive);
      worksDots[j].setAttribute('aria-selected', isActive ? 'true' : 'false');
    }
  }

  function advanceWorksSlide() {
    setWorksSlide((currentWorksSlide + 1) % worksOffsets.length);
  }

  function startWorksTimer() {
    worksTimer = setInterval(advanceWorksSlide, PRODUCTION_INTERVAL);
  }

  function resetWorksTimer() {
    clearInterval(worksTimer);
    startWorksTimer();
  }

  for (var m = 0; m < worksDots.length; m++) {
    (function (idx) {
      worksDots[idx].addEventListener('click', function () {
        setWorksSlide(idx);
        resetWorksTimer();   // 手動操作でタイマーリセット
      });
    })(m);
  }

  if (worksTrack && worksDots.length > 0) {
    setWorksSlide(0);
    startWorksTimer();
  }

})();
