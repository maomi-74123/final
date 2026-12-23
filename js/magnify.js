/* ============================================================
   標題放大鏡效果
   滑鼠靠近 class="magnify" 的文字時，離游標越近的字放得越大，
   往兩側逐漸變回原本大小。
   只在有滑鼠的大螢幕啟用；手機、平板觸控，或系統設定「減少動態效果」時不會啟用。
   ============================================================ */
(function () {
  // ✏️ 可以調整的數值
  const MAX_SCALE = 1.7; // 游標正上方那個字最多放大幾倍
  const RADIUS = 1.6;    // 影響範圍（以「幾個字寬」計），越大波及的字越多
  const EASE = 0.18;     // 跟隨速度（0~1），越小越慢、越有彈性

  const canHover = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 768px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.magnify').forEach(setup);

  function setup(el) {
    const text = el.textContent.trim();

    // 把每個字包成 <span>；螢幕閱讀器仍然讀整句
    el.setAttribute('aria-label', text);
    el.textContent = '';
    const chars = Array.from(text).map(function (ch) {
      const span = document.createElement('span');
      span.className = 'magnify-char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch;
      el.appendChild(span);
      return { span: span, x: 0, y: 0, w: 0, scale: 1, target: 1 };
    });

    let fontSize = 0;
    let mouse = null;
    let running = false;

    // 記錄每個字「沒放大時」的位置，之後都用這個位置算距離，畫面才不會抖
    function measure() {
      chars.forEach(function (c) {
        c.span.style.transform = '';
        c.span.style.marginInline = '';
      });
      const box = el.getBoundingClientRect();
      fontSize = parseFloat(getComputedStyle(el).fontSize);
      chars.forEach(function (c) {
        const r = c.span.getBoundingClientRect();
        c.x = r.left - box.left + r.width / 2;
        c.y = r.top - box.top + r.height / 2;
        c.w = r.width;
        c.scale = 1;
      });
    }

    function enabled() {
      return canHover.matches && !reducedMotion.matches;
    }

    function updateTargets() {
      const box = el.getBoundingClientRect();
      const radius = fontSize * RADIUS;
      chars.forEach(function (c) {
        if (!mouse) {
          c.target = 1;
          return;
        }
        const dx = mouse.x - (box.left + c.x);
        const dy = mouse.y - (box.top + c.y);
        const d = Math.sqrt(dx * dx + dy * dy);
        // 高斯曲線：中間最大，往外平滑遞減
        c.target = 1 + (MAX_SCALE - 1) * Math.exp(-(d * d) / (radius * radius));
      });
    }

    function frame() {
      updateTargets();
      let moving = false;
      chars.forEach(function (c) {
        c.scale += (c.target - c.scale) * EASE;
        if (Math.abs(c.target - c.scale) < 0.001) c.scale = c.target;
        else moving = true;
        // 放大用 transform（不影響上下排版），左右用 margin 推開旁邊的字
        c.span.style.transform = 'scale(' + c.scale.toFixed(3) + ')';
        c.span.style.marginInline = ((c.scale - 1) * c.w / 2).toFixed(1) + 'px';
      });
      running = moving;
      if (running) requestAnimationFrame(frame);
    }

    function kick() {
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }

    function onMove(e) {
      mouse = { x: e.clientX, y: e.clientY };
      kick();
    }

    function onLeave() {
      mouse = null;
      kick();
    }

    function apply() {
      el.classList.toggle('is-magnify', enabled());
      mouse = null;
      measure();
    }

    document.addEventListener('mousemove', function (e) {
      if (enabled()) onMove(e);
    });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('scroll', function () {
      if (mouse) kick(); // 捲動時文字移動，重新計算距離
    }, { passive: true });
    window.addEventListener('resize', apply);
    canHover.addEventListener('change', apply);
    reducedMotion.addEventListener('change', apply);

    apply();
    // 台灣圓體載入後字寬會變，重新量一次
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(apply);
  }
})();
