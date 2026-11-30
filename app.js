/* 德扑测试 · 运行时
 * 两个测试共用一套流程：intro → question → result
 */
(function () {
  'use strict';

  var DATA = window.QUIZ;
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');

  var params = new URLSearchParams(window.location.search);
  var forced = window.__QUIZ_TEST__ || '';                 // 离线单文件时注入
  var paramT = params.get('t');
  var testId = forced || (paramT === 'level' || paramT === 'style' ? paramT : '');
  var test = testId ? DATA[testId] : null;

  var answers = [];
  var step = 0;
  var lastResult = null;

  function esc(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  function go(url) { window.location.href = url; }

  // ------------------------------------------------------------ 首页
  function renderHome() {
    test = null;
    testId = '';
    document.title = '德扑测试 · 段位测评 / 牌桌鱼种';
    app.innerHTML = [
      '<div class="eyebrow">8 道题 · 3 分钟</div>',
      '<h1>你在牌桌上<br><em>到底是什么人</em></h1>',
      '<p class="lead">两个测试，一套看水平，一套看风格。没有正确答案，只有你的第一反应。</p>',
      '<div class="cards">',
      '<button type="button" class="test-card" data-test="level">',
      '<div class="tc-top"><span>TEST 01</span><span>8 题 · 3 分钟</span></div>',
      '<h2>德扑段位测评</h2>',
      '<p>翻前范围、底池赔率、位置意识、资金管理，测出你在 6 个段位里的真实位置。</p>',
      '<div class="go">开始测段位 →</div>',
      '</button>',
      '<button type="button" class="test-card" data-test="style">',
      '<div class="tc-top"><span>TEST 02</span><span>8 题 · 30 秒</span></div>',
      '<h2>牌桌鱼种测试</h2>',
      '<p>三个字母，八种鱼。测完你会知道自己是虎鲸、鲨鱼，还是大肥鱼。</p>',
      '<div class="go">开始测鱼种 →</div>',
      '</button>',
      '</div>',
      '<footer class="foot"><p>结果仅供娱乐与策略学习参考，不构成任何建议。</p><p>请勿在对局中使用。</p></footer>'
    ].join('');

    var entries = app.querySelectorAll('[data-test]');
    for (var i = 0; i < entries.length; i++) {
      entries[i].addEventListener('click', function () {
        startTest(this.getAttribute('data-test'));
      });
    }
    if (!forced && window.history && history.replaceState) {
      history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo(0, 0);
  }

  function startTest(id) {
    if (!DATA || !DATA[id]) return;
    testId = id;
    test = DATA[id];
    answers = [];
    step = 0;
    if (!forced && window.history && history.replaceState) {
      history.replaceState(null, '', '?t=' + id);
    }
    renderIntro();
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------ 封面
  function renderIntro() {
    document.title = test.name + ' · 德扑测试';
    app.innerHTML = [
      '<div class="eyebrow">' + test.eyebrow + '</div>',
      '<h1>' + test.headline.map(function (line, i) {
        return i === 1 ? '<em>' + line + '</em>' : line;
      }).join('<br>') + '</h1>',
      '<p class="lead">' + test.intro + '</p>',
      '<div class="cards">',
      '<button type="button" class="test-card" id="start">',
      '<div class="tc-top"><span>' + test.questions.length + ' 道题</span><span>约 3 分钟</span></div>',
      '<h2>' + test.name + '</h2>',
      '<p>' + test.chips.join(' · ') + '</p>',
      '<div class="go">开始 →</div>',
      '</button>',
      '</div>',
      '<footer class="foot"><p>' + test.disclaimer + '</p></footer>'
    ].join('');

    document.getElementById('start').addEventListener('click', function () {
      step = 0;
      answers = [];
      renderQuestion();
    });
  }

  // ------------------------------------------------------------ 答题
  function renderQuestion() {
    var q = test.questions[step];
    var total = test.questions.length;
    var pct = Math.round((step / total) * 100);

    app.innerHTML = [
      '<div class="bar">',
      '<button type="button" class="back" id="back" aria-label="上一题">‹</button>',
      '<div class="progress"><i style="width:' + pct + '%"></i></div>',
      '<span class="counter">' + (step + 1) + ' / ' + total + '</span>',
      '</div>',
      '<div class="q-wrap">',
      '<div class="q-index">Q' + (step + 1) + '</div>',
      '<div class="q-text">' + esc(q.q) + '</div>',
      '<div class="options" id="options">',
      q.options.map(function (o, i) {
        return '<button type="button" class="option" data-i="' + i + '">' +
          '<b>' + 'ABCD'.charAt(i) + '</b><span>' + esc(o.t) + '</span></button>';
      }).join(''),
      '</div>',
      '</div>'
    ].join('');

    document.getElementById('back').addEventListener('click', function () {
      if (step === 0) { if (forced) { renderIntro(); } else { renderHome(); } return; }
      step -= 1;
      renderQuestion();
    });

    document.getElementById('options').addEventListener('click', function (event) {
      var btn = event.target.closest('.option');
      if (!btn) return;
      var choice = Number(btn.getAttribute('data-i'));
      answers[step] = choice;
      if (step + 1 < test.questions.length) {
        step += 1;
        renderQuestion();
      } else {
        finish();
      }
    });

    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------ 计分
  function computeLevel() {
    var score = 0;
    for (var i = 0; i < test.questions.length; i++) {
      var opt = test.questions[i].options[answers[i]];
      score += (opt && opt.s) || 0;
    }
    var band = test.bands[0];
    for (var j = 0; j < test.bands.length; j++) {
      if (score >= test.bands[j].min && score <= test.bands[j].max) { band = test.bands[j]; break; }
    }
    return { kind: 'level', item: band, score: score };
  }

  function computeStyle() {
    var a = 0, c = 0, d = 0;
    for (var i = 0; i < test.questions.length; i++) {
      var opt = test.questions[i].options[answers[i]] || {};
      a += opt.a || 0;
      c += opt.c || 0;
      d += opt.d || 0;
    }
    var code = (a >= 2 ? 'A' : 'R') + (c >= 2 ? 'C' : 'I') + (d >= 2 ? 'D' : 'F');
    return { kind: 'style', item: test.types[code], code: code, a: a, c: c, d: d };
  }

  function finish() {
    lastResult = testId === 'level' ? computeLevel() : computeStyle();
    renderResult();
  }

  // ------------------------------------------------------------ 结果
  function resultSections(item) {
    if (item.weak) {
      return [
        ['你的短板', item.weak],
        ['下一步练', item.next],
        ['代表牌', item.hand]
      ];
    }
    return [
      ['名场面', item.scene],
      ['适合位置', item.pos],
      ['一句忠告', item.advice]
    ];
  }

  function renderResult() {
    var item = lastResult.item;
    var sections = resultSections(item);

    app.innerHTML = [
      '<div class="eyebrow">结果</div>',
      '<div class="result">',
      '<div class="code">' + item.code + '</div>',
      '<div class="name">' + (item.emoji ? item.emoji + ' ' : '') + item.name + '</div>',
      '<div class="tagline">' + item.tagline + '</div>',
      '<div class="traits">' + item.traits.map(function (t) { return '<div>' + t + '</div>'; }).join('') + '</div>',
      sections.map(function (s) {
        return '<div class="sect"><b>' + s[0] + '</b>' + s[1] + '</div>';
      }).join(''),
      '</div>',
      '<div class="actions">',
      '<button type="button" class="btn primary" id="save">保存结果卡</button>',
      '<button type="button" class="btn ghost" id="again">再测一次</button>',
      '</div>',
      '<p class="share-hint">保存图片发到评论区，看看朋友是哪种</p>',
      '<footer class="foot"><p>' + test.disclaimer + '</p></footer>'
    ].join('');

    document.getElementById('save').addEventListener('click', saveCard);
    document.getElementById('again').addEventListener('click', function () {
      step = 0;
      answers = [];
      renderIntro();
      window.scrollTo(0, 0);
    });

    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------ 出图
  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var next = line + text.charAt(i);
      if (ctx.measureText(next).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = text.charAt(i);
        y += lineHeight;
      } else {
        line = next;
      }
    }
    if (line) ctx.fillText(line, x, y);
    return y;
  }

  function drawCard() {
    var item = lastResult.item;
    var canvas = document.createElement('canvas');
    canvas.width = 750;
    canvas.height = 1000;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#0f1512';
    ctx.fillRect(0, 0, 750, 1000);

    var glow = ctx.createRadialGradient(375, 0, 0, 375, 0, 520);
    glow.addColorStop(0, 'rgba(70,110,90,0.42)');
    glow.addColorStop(1, 'rgba(15,21,18,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 750, 620);

    ctx.strokeStyle = 'rgba(232,195,106,0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(44, 44, 662, 912);

    ctx.fillStyle = '#e8c36a';
    ctx.font = '600 22px "PingFang SC", sans-serif';
    ctx.fillText(item.code, 84, 128);

    ctx.fillStyle = '#f2efe6';
    ctx.font = '900 76px "PingFang SC", sans-serif';
    ctx.fillText(item.name, 84, 220);

    ctx.fillStyle = '#c3d2c8';
    ctx.font = '400 26px "PingFang SC", sans-serif';
    var y = wrapText(ctx, item.tagline, 84, 278, 560, 40);

    ctx.fillStyle = '#93a49a';
    ctx.font = '400 22px "PingFang SC", sans-serif';
    y += 34;
    for (var i = 0; i < item.traits.length; i++) {
      ctx.fillText('· ' + item.traits[i], 84, y);
      y += 40;
    }

    var sections = resultSections(item).slice(0, 2);
    y += 16;
    for (var j = 0; j < sections.length; j++) {
      ctx.fillStyle = '#e8c36a';
      ctx.font = '600 16px "PingFang SC", sans-serif';
      ctx.fillText(sections[j][0], 84, y);
      y += 30;
      ctx.fillStyle = '#a9bbb0';
      ctx.font = '400 22px "PingFang SC", sans-serif';
      y = wrapText(ctx, sections[j][1], 84, y, 560, 34) + 26;
    }

    ctx.fillStyle = '#6f8176';
    ctx.font = '400 18px "PingFang SC", sans-serif';
    ctx.fillText('德扑测试 · 仅供娱乐与策略学习', 84, 900);

    return canvas;
  }

  function saveCard() {
    var canvas;
    try { canvas = drawCard(); } catch (e) { toast('出图失败，请截图保存'); return; }

    if (canvas.toBlob) {
      canvas.toBlob(function (blob) {
        if (!blob) { fallbackDownload(canvas); return; }
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = '德扑测试-' + lastResult.item.name + '.png';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
        toast('已生成，长按或到相册查看');
      }, 'image/png');
    } else {
      fallbackDownload(canvas);
    }
  }

  function fallbackDownload(canvas) {
    try {
      var a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = '德扑测试-' + lastResult.item.name + '.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast('已生成，长按或到相册查看');
    } catch (e) {
      toast('出图失败，请直接截图');
    }
  }

  // ------------------------------------------------------------ 路由
  function boot() {
    if (!DATA || !app) return;

    if (forced && DATA[forced]) {
      startTest(forced);
      return;
    }

    if (testId && params.get('demo') === '1') {
      test = DATA[testId];
      answers = testId === 'level' ? [1, 1, 0, 0, 0, 0, 0, 0] : [0, 0, 0, 0, 0, 0, 0, 0];
      step = test.questions.length;
      finish();
      return;
    }

    if (testId) { startTest(testId); return; }

    renderHome();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
}());
