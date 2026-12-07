/*
 * Lampa UI Tuner v2 — кастомізація інтерфейсу вживу + hero з автозміною
 * Підключення: Налаштування → Розширення → додати URL цього файлу
 */
(function () {
  'use strict';
  if (window.lampa_ui_tuner) return;
  window.lampa_ui_tuner = true;

  var STYLE_ID = 'uit-style';
  var timer = null, idx = -1, layer = 0, pool = [], fetched = false;

  // ---------- читання значень ----------
  function bool(name, def) {
    var v = Lampa.Storage.get('uit_' + name, def ? 'true' : 'false');
    return v === true || v === 'true';
  }
  function val(name, def) {
    return Lampa.Storage.get('uit_' + name, def);
  }

  // ---------- позиції міток ----------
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
  function heroCss() {
    var mode = val('hero_mode', 'off');
    if (mode === 'off') return '';
    var h = parseInt(val('hero_height', '38'), 10);

    var css =
      '.uit-hero{position:fixed;z-index:0;pointer-events:none;overflow:hidden;}' +
      '.uit-hero__bg{position:absolute;top:0;left:0;right:0;bottom:0;background-size:cover;' +
      'background-position:center 20%;opacity:0;transition:opacity .8s;}' +
      '.uit-hero__bg.on{opacity:1;}' +
      '.uit-hero__shade{position:absolute;top:0;left:0;right:0;bottom:0;}' +
      '.uit-hero__text{position:absolute;left:2.5em;max-width:46%;transition:opacity .4s;}' +
      '.uit-hero__title{font-size:2.4em;font-weight:700;line-height:1.1;margin-bottom:.3em;}' +
      '.uit-hero__meta{font-size:1.1em;opacity:.75;margin-bottom:.5em;}' +
      '.uit-hero__desc{font-size:1.1em;line-height:1.4;opacity:.9;display:-webkit-box;' +
      '-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;}' +
      (bool('hero_desc', true) ? '' : '.uit-hero__desc{display:none!important;}');

    if (mode === 'frame') {
      // горизонтальна рамка у верхній частині під шапкою
      css += '.uit-hero{left:2em;right:2em;top:5.5em;height:' + h + 'vh;border-radius:1.2em;}' +
             '.uit-hero__shade{background:linear-gradient(to right,rgba(0,0,0,.8),rgba(0,0,0,.05) 65%),' +
             'linear-gradient(to top,rgba(0,0,0,.55),rgba(0,0,0,0) 50%);}' +
             '.uit-hero__text{bottom:1.6em;}';
    } else {
      // на весь екран: фон за всім інтерфейсом, текст над першим рядком
      css += '.uit-hero{top:0;left:0;right:0;bottom:0;}' +
             '.uit-hero__shade{background:linear-gradient(to right,rgba(0,0,0,.75),rgba(0,0,0,.05) 60%),' +
             'linear-gradient(to top,#000 12%,rgba(0,0,0,.25) 65%,rgba(0,0,0,.45));}' +
             '.uit-hero__text{bottom:50vh;}';
    }
    return css;
  }

  // ---------- застосування CSS ----------
  function apply() {
    var css = '';

    var size = parseInt(val('card_size', '100'), 10);
    if (size !== 100) css += '.items-line .card{font-size:' + size + '%!important;}';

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

    // перебудувати hero під новий режим
    $('.uit-hero').remove();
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

  function getCardData(node) {
    // Назва поля залежить від версії Lampa — пробуємо кілька варіантів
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
    if (val('hero_mode', 'off') === 'off') { $('.uit-hero').remove(); return null; }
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
    if (val('hero_mode', 'off') === 'off') return;
    if (!isMain()) { $('.uit-hero').hide(); return; }
    $('.uit-hero').show();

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
    add('hero_mode', 'select', 'off', 'Режим hero', 'Фон і опис фільму на головній', {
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
      '28': 'Низька', '38': 'Середня', '45': 'Висока'
    });
    add('hero_desc', 'trigger', true, 'Показувати опис фільму');

    head('Картки');
    add('card_size', 'select', '100', 'Розмір карток', '', {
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

    // фокус на картці → показати її в hero і перезапустити таймер
    $(document).on('hover:focus', '.card', function () {
      if (val('hero_mode', 'off') === 'off' || !isMain()) return;
      var d = getCardData(this);
      if (d && d.backdrop_path) {
        show(d);
        restart();
      }
    });

    Lampa.Listener.follow('activity', function (e) {
      if (e.type === 'start' || e.type === 'archive') setTimeout(tick, 1500);
    });
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
