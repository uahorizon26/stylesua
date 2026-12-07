/*
 * Lampa UI Tuner v4 — кастомізація інтерфейсу + hero зверху, рядки постерів внизу
 * Підключення: Налаштування → Розширення → додати URL цього файлу
 */
(function () {
  'use strict';
  if (window.lampa_ui_tuner) return;
  window.lampa_ui_tuner = true;

  var STYLE_ID = 'uit-style';
  var timer = null, idx = -1, layer = 0, pool = [], fetched = false;

  function bool(name, def) {
    var v = Lampa.Storage.get('uit_' + name, def ? 'true' : 'false');
    return v === true || v === 'true';
  }
  function val(name, def) {
    return Lampa.Storage.get('uit_' + name, def);
  }

  var CORNERS = {
    'default': 'Як є',
    'tl': 'Лівий верх',
    'tr': 'Правий верх',
    'bl': 'Лівий низ',
    'br': 'Правий низ'
  };
  function cornerCss(sel, pos) {
    if (pos === 'default') return '';
    var h = pos.charAt(0) === 't' ? 'top:0.6em!important;bottom:auto!important;' : 'bottom:0.6em!important;top:auto!important;';
    var w = pos.charAt(1) === 'l' ? 'left:0.6em!important;right:auto!important;' : 'right:0.6em!important;left:auto!important;';
    return sel + '{' + h + w + '}';
  }

  // ---------- CSS hero ----------
  // Ідея: hero фіксований зверху, а блок з рядками постерів (.activity__body)
  // зсувається вниз і обрізається по верхній межі — тому нічого не накладається.
  function heroCss() {
    var mode = val('hero_mode', 'off');
    if (mode === 'off') return '';
    var h = parseInt(val('hero_height', '38'), 10);
    var gap = parseFloat(val('hero_gap', '0'));

    var css =
      '.uit-hero{position:fixed;z-index:0;pointer-events:none;overflow:hidden;}' +
      '.uit-hero__bg{position:absolute;top:0;left:0;right:0;bottom:0;background-size:cover;' +
      'background-position:center 20%;opacity:0;transition:opacity .8s;}' +
      '.uit-hero__bg.on{opacity:1;}' +
      '.uit-hero__shade{position:absolute;top:0;left:0;right:0;bottom:0;}' +
      '.uit-hero__text{position:absolute;left:2.5em;max-width:46%;}' +
      '.uit-hero__title{font-size:2.4em;font-weight:700;line-height:1.1;margin-bottom:.3em;}' +
      '.uit-hero__meta{font-size:1.1em;opacity:.75;margin-bottom:.5em;}' +
      '.uit-hero__desc{font-size:1.1em;line-height:1.4;opacity:.9;display:-webkit-box;' +
      '-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}' +
      (bool('hero_desc', true) ? '' : '.uit-hero__desc{display:none!important;}');

    var bodyBase = 'position:absolute!important;left:0!important;right:0!important;bottom:0!important;height:auto!important;';

    if (mode === 'frame') {
      var w  = parseInt(val('hero_width', '100'), 10);      // ширина рамки, % екрана
      var hx = parseFloat(val('hero_x', '0'));              // зсув вліво/вправо, em
      var hy = parseFloat(val('hero_y', '0'));              // зсув вгору/вниз, em
      var hr = parseFloat(val('hero_radius', '1.2'));       // закруглення, em
      // рамка: центр екрана + зсув; рядки постерів їдуть услід за нижнім краєм рамки
      css += '.uit-hero{left:calc(50vw + ' + hx + 'em);width:calc(' + w + 'vw - 4em);' +
             'margin-left:calc((' + w + 'vw - 4em) / -2);top:calc(5.5em + ' + hy + 'em);' +
             'height:' + h + 'vh;border-radius:' + hr + 'em;}' +
             '.uit-hero__shade{background:linear-gradient(to right,rgba(0,0,0,.8),rgba(0,0,0,.05) 65%),' +
             'linear-gradient(to top,rgba(0,0,0,.55),rgba(0,0,0,0) 50%);}' +
             '.uit-hero__text{bottom:1.6em;}' +
             'body.uit-frame .activity--active .activity__body{' + bodyBase +
             'top:calc(' + h + 'vh + ' + (hy + gap) + 'em)!important;}';
    } else {
      // на весь екран: фон на всю висоту, текст над рядком, рядок у нижній половині
      css += '.uit-hero{top:0;left:0;right:0;bottom:0;}' +
             '.uit-hero__shade{background:linear-gradient(to right,rgba(0,0,0,.75),rgba(0,0,0,.05) 60%),' +
             'linear-gradient(to top,#000 8%,rgba(0,0,0,.35) 50%,rgba(0,0,0,.45));}' +
             '.uit-hero__text{bottom:calc(52vh + 1em);}' +
             'body.uit-full .activity--active .activity__body{' + bodyBase +
             'top:calc(48vh - 5em + ' + gap + 'em)!important;}';
    }
    return css;
  }

  function apply() {
    var css = '';

    var size = parseInt(val('card_size', '100'), 10);
    if (size !== 100) css += '.items-line .card{font-size:' + size + '%!important;}';

    // кількість карток у ряд: ширина картки рахується від ширини екрана
    var cols = parseInt(val('cards_per_row', '0'), 10);
    if (cols) css += '.items-line .card{width:calc((100vw - 7vw) / ' + cols + ')!important;}';

    // підпис і рік у один рядок
    if (bool('title_one_line')) {
      css += '.items-line .card__title,.items-line .card__age{white-space:nowrap!important;' +
             'overflow:hidden!important;text-overflow:ellipsis!important;}';
    }

    var off = parseInt(val('offset_x', '0'), 10);
    if (off) css += '.items-line__body{margin-left:' + off + 'em!important;}';

    var rad = val('radius', 'default');
    if (rad !== 'default') css += '.card__view,.card__img{border-radius:' + rad + 'em!important;}';

    if (bool('hide_quality')) css += '.card__quality{display:none!important;}';
    if (bool('hide_vote'))    css += '.card__vote{display:none!important;}';
    if (bool('hide_type'))    css += '.card__type{display:none!important;}';
    if (bool('hide_age'))     css += '.card__age{display:none!important;}';
    if (bool('hide_title'))   css += '.card__title,.card__age{display:none!important;}';

    css += cornerCss('.card__quality', val('pos_quality', 'default'));
    css += cornerCss('.card__vote', val('pos_vote', 'default'));
    css += cornerCss('.card__type', val('pos_type', 'default'));

    css += heroCss();

    var el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = css;

    $('.uit-hero').remove();
    syncMode();
    restart();
    if (val('hero_mode', 'off') !== 'off') setTimeout(tick, 600);
  }

  // ---------- Hero ----------
  function isMain() {
    try {
      var a = Lampa.Activity.active();
      return !!(a && a.component === 'main');
    } catch (e) { return false; }
  }

  // клас на body вмикає зсув рядків лише на головній
  function syncMode() {
    var mode = val('hero_mode', 'off');
    var on = mode !== 'off' && isMain();
    $('body').toggleClass('uit-frame', on && mode === 'frame')
             .toggleClass('uit-full', on && mode === 'full');
    if (!on) $('.uit-hero').hide(); else $('.uit-hero').show();
    return on;
  }

  function getCardData(node) {
    return node.card_data || $(node).data('card_data') || $(node).data('item') || null;
  }

  function collect() {
    var out = [], seen = {};
    $('.activity--active .card').each(function () {
      var d = getCardData(this);
      if (d && d.backdrop_path && !seen[d.id]) {
        seen[d.id] = 1;
        out.push(d);
      }
    });
    return out.slice(0, 12);
  }

  function loadTrending() {
    if (fetched || !Lampa.TMDB) return;
    fetched = true;
    try {
      var u = Lampa.TMDB.api('trending/all/week?language=' + Lampa.Storage.get('language', 'uk'));
      $.getJSON(u, function (r) {
        pool = (r.results || []).filter(function (d) { return d.backdrop_path; }).slice(0, 12);
        if (pool.length) show(pool[0]);
      });
    } catch (e) {}
  }

  function ensureHero() {
    if (val('hero_mode', 'off') === 'off' || !isMain()) { $('.uit-hero').hide(); return null; }
    var host = $('.activity--active');
    if (!host.length) return null;
    var hero = $('.uit-hero');
    if (!hero.length || !$.contains(host[0], hero[0])) {
      hero.remove();
      hero = $('<div class="uit-hero"><div class="uit-hero__bg"></div><div class="uit-hero__bg"></div>' +
               '<div class="uit-hero__shade"></div><div class="uit-hero__text">' +
               '<div class="uit-hero__title"></div><div class="uit-hero__meta"></div>' +
               '<div class="uit-hero__desc"></div></div></div>');
      host.prepend(hero);
    }
    return hero;
  }

  function show(d) {
    if (!d) return;
    syncMode();
    var hero = ensureHero();
    if (!hero) return;
    var path = d.backdrop_path || d.poster_path;
    if (!path) return;

    var url = (Lampa.TMDB && Lampa.TMDB.image) ? Lampa.TMDB.image('t/p/w1280' + path)
                                              : 'https://image.tmdb.org/t/p/w1280' + path;
    var img = new Image();
    img.onload = function () {
      layer = 1 - layer;
      var bgs = hero.find('.uit-hero__bg');
      bgs.eq(layer).css('background-image', 'url(' + url + ')');
      bgs.removeClass('on').eq(layer).addClass('on');

      var year = (d.release_date || d.first_air_date || '').slice(0, 4);
      var vote = d.vote_average ? parseFloat(d.vote_average).toFixed(1) : '';
      hero.find('.uit-hero__title').text(d.title || d.name || '');
      hero.find('.uit-hero__meta').text([year, vote ? '★ ' + vote : ''].filter(Boolean).join('  ·  '));
      hero.find('.uit-hero__desc').text(d.overview || '');
    };
    img.src = url;
  }

  function tick() {
    if (val('hero_mode', 'off') === 'off') { syncMode(); return; }
    if (!syncMode()) return;

    var c = collect();
    if (c.length) pool = c;
    if (!pool.length) { loadTrending(); return; }

    idx = (idx + 1) % pool.length;
    show(pool[idx]);
  }

  function restart() {
    clearInterval(timer);
    timer = null;
    var s = parseInt(val('hero_interval', '5'), 10);
    if (val('hero_mode', 'off') === 'off' || !s) return;
    timer = setInterval(tick, s * 1000);
  }

  // ---------- Меню налаштувань ----------
  function addSettings() {
    Lampa.SettingsApi.addComponent({
      component: 'uit',
      name: 'Кастомізація інтерфейсу',
      icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/></svg>'
    });

    function add(name, type, def, title, descr, values) {
      var p = { name: 'uit_' + name, type: type, default: def };
      if (values) p.values = values;
      Lampa.SettingsApi.addParam({
        component: 'uit',
        param: p,
        field: { name: title, description: descr || '' },
        onChange: apply
      });
    }
    function head(title) {
      Lampa.SettingsApi.addParam({
        component: 'uit',
        param: { name: 'uit_h_' + title, type: 'title' },
        field: { name: title }
      });
    }

    head('Hero-постер');
    add('hero_mode', 'select', 'off', 'Режим hero', 'Hero зверху, рядки постерів — під ним', {
      'off': 'Вимкнено',
      'frame': 'Горизонтальна рамка',
      'full': 'На весь екран'
    });
    add('hero_interval', 'select', '5', 'Зміна hero', 'Як часто змінювати фільм', {
      '0': 'Не змінювати',
      '3': 'Кожні 3 сек',
      '5': 'Кожні 5 сек',
      '8': 'Кожні 8 сек'
    });
    add('hero_height', 'select', '38', 'Висота рамки', 'Лише для режиму «рамка»', {
      '20': '20%', '25': '25%', '28': '28%', '32': '32%', '35': '35%', '38': '38%',
      '42': '42%', '45': '45%', '50': '50%', '55': '55%'
    });
    add('hero_width', 'select', '100', 'Ширина рамки', 'Лише для режиму «рамка»', {
      '60': '60%', '70': '70%', '80': '80%', '90': '90%', '100': '100%'
    });
    add('hero_x', 'select', '0', 'Зсув рамки вліво / вправо', 'Лише для режиму «рамка»', {
      '-8': '← 8', '-6': '← 6', '-4': '← 4', '-2': '← 2', '0': 'По центру',
      '2': '→ 2', '4': '→ 4', '6': '→ 6', '8': '→ 8'
    });
    add('hero_y', 'select', '0', 'Зсув рамки вгору / вниз', 'Лише для режиму «рамка»', {
      '-4': '↑ 4', '-3': '↑ 3', '-2': '↑ 2', '-1': '↑ 1', '0': 'Без зсуву',
      '1': '↓ 1', '2': '↓ 2', '3': '↓ 3', '5': '↓ 5'
    });
    add('hero_radius', 'select', '1.2', 'Закруглення рамки', 'Лише для режиму «рамка»', {
      '0': 'Без', '0.6': 'Мале', '1.2': 'Середнє', '2': 'Велике', '3': 'Дуже велике'
    });
    add('hero_gap', 'select', '0', 'Відступ рядків від hero', 'Підлаштуйте, якщо рядки вище/нижче, ніж треба', {
      '-3': '-3', '-2': '-2', '-1': '-1', '0': '0', '1': '+1', '2': '+2', '3': '+3', '5': '+5'
    });
    add('hero_desc', 'trigger', true, 'Показувати опис фільму');

    head('Картки');
    add('cards_per_row', 'select', '0', 'Карток у ряд', 'Більше карток — менші постери і підписи в один рядок', {
      '0': 'Як є', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8'
    });
    add('title_one_line', 'trigger', false, 'Назва й рік в один рядок', 'Довгі назви обрізаються з «…»');
    add('card_size', 'select', '100', 'Розмір тексту/карток', '', {
      '70': '70%', '80': '80%', '90': '90%', '100': '100%', '110': '110%', '125': '125%', '150': '150%'
    });
    add('offset_x', 'select', '0', 'Зсув рядків по горизонталі', 'Вліво / вправо', {
      '-3': '← 3', '-2': '← 2', '-1': '← 1', '0': 'Без зсуву', '1': '→ 1', '2': '→ 2', '3': '→ 3', '5': '→ 5'
    });
    add('radius', 'select', 'default', 'Закруглення постерів', '', {
      'default': 'Як є', '0': 'Без', '0.5': 'Мале', '1': 'Середнє', '1.5': 'Велике'
    });

    head('Мітки');
    add('hide_quality', 'trigger', false, 'Вимкнути мітки якості', '4K, HD тощо');
    add('hide_vote', 'trigger', false, 'Вимкнути рейтинг');
    add('hide_type', 'trigger', false, 'Вимкнути тип (фільм/серіал)');
    add('hide_title', 'trigger', false, 'Вимкнути підписи під постером');
    add('pos_quality', 'select', 'default', 'Позиція мітки якості', '', CORNERS);
    add('pos_vote', 'select', 'default', 'Позиція рейтингу', '', CORNERS);
    add('pos_type', 'select', 'default', 'Позиція типу', '', CORNERS);
  }

  // ---------- Старт ----------
  function init() {
    addSettings();
    apply();

    $(document).on('hover:focus', '.card', function () {
      if (val('hero_mode', 'off') === 'off' || !isMain()) return;
      var d = getCardData(this);
      if (d && d.backdrop_path) {
        show(d);
        restart();
      }
    });

    Lampa.Listener.follow('activity', function (e) {
      syncMode();
      setTimeout(syncMode, 300);
      if (e.type === 'start' || e.type === 'archive') setTimeout(tick, 1500);
    });
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
