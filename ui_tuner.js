/*
 * Lampa UI Tuner — кастомізація інтерфейсу вживу
 * Підключення: Налаштування → Розширення → додати URL цього файлу
 */
(function () {
  'use strict';
  if (window.lampa_ui_tuner) return;
  window.lampa_ui_tuner = true;

  var STYLE_ID = 'uit-style';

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

  // ---------- застосування CSS ----------
  function apply() {
    var css = '';

    // Розмір карток (картки в em, тому масштабуємо font-size)
    var size = parseInt(val('card_size', '100'), 10);
    if (size !== 100) css += '.items-line .card{font-size:' + size + '%!important;}';

    // Зсув рядків вліво/вправо
    var off = parseInt(val('offset_x', '0'), 10);
    if (off) css += '.items-line__body{margin-left:' + off + 'em!important;}';

    // Закруглення
    var rad = val('radius', 'default');
    if (rad !== 'default') css += '.card__view,.card__img{border-radius:' + rad + 'em!important;}';

    // Приховування елементів
    if (bool('hide_quality')) css += '.card__quality{display:none!important;}';
    if (bool('hide_vote'))    css += '.card__vote{display:none!important;}';
    if (bool('hide_type'))    css += '.card__type{display:none!important;}';
    if (bool('hide_age'))     css += '.card__age{display:none!important;}';
    if (bool('hide_title'))   css += '.card__title,.card__age{display:none!important;}';

    // Переміщення міток
    css += cornerCss('.card__quality', val('pos_quality', 'default'));
    css += cornerCss('.card__vote', val('pos_vote', 'default'));
    css += cornerCss('.card__type', val('pos_type', 'default'));

    // Hero-блок
    if (bool('hero')) {
      var h = parseInt(val('hero_height', '45'), 10);
      css += '.uit-hero{position:fixed;left:0;right:0;top:0;height:' + h + 'vh;z-index:0;pointer-events:none;' +
             'background-size:cover;background-position:center top;transition:background-image .3s;}' +
             '.uit-hero:after{content:"";position:absolute;inset:0;' +
             'background:linear-gradient(to top,#000 5%,rgba(0,0,0,.4) 60%,rgba(0,0,0,.7));}' +
             '.uit-hero__text{position:absolute;left:4em;bottom:2em;max-width:50%;z-index:1;}' +
             '.uit-hero__title{font-size:2.6em;font-weight:700;margin-bottom:.4em;}' +
             '.uit-hero__desc{font-size:1.1em;line-height:1.4;opacity:.85;display:-webkit-box;' +
             '-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;}' +
             (bool('hero_desc') ? '' : '.uit-hero__desc{display:none!important;}') +
             // місце під hero зверху сторінки
             '.activity--active .items-line:first-child{margin-top:' + Math.round(h * 0.55) + 'vh;}';
    } else {
      $('.uit-hero').remove();
    }

    var el = document.getElementById(STYLE_ID);
    if (!el) {
      el = document.createElement('style');
      el.id = STYLE_ID;
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  // ---------- Hero: оновлення при фокусі на картці ----------
  function getCardData(node) {
    // Назва поля залежить від версії Lampa — пробуємо кілька варіантів
    return node.card_data || $(node).data('card_data') || $(node).data('item') || null;
  }

  function updateHero(data) {
    if (!bool('hero') || !data) return;
    var host = $('.activity--active .activity__body');
    if (!host.length) host = $('body');

    var hero = $('.uit-hero');
    if (!hero.length) {
      hero = $('<div class="uit-hero"><div class="uit-hero__text">' +
               '<div class="uit-hero__title"></div><div class="uit-hero__desc"></div></div></div>');
      host.prepend(hero);
    }
    var path = data.backdrop_path || data.poster_path;
    if (path) {
      var url = Lampa.TMDB ? Lampa.TMDB.image('t/p/w1280' + path) : 'https://image.tmdb.org/t/p/w1280' + path;
      hero.css('background-image', 'url(' + url + ')');
    }
    hero.find('.uit-hero__title').text(data.title || data.name || '');
    hero.find('.uit-hero__desc').text(data.overview || '');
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

    head('Hero-постер (експериментально)');
    add('hero', 'trigger', false, 'Hero-постер на головній', 'Фон і опис для вибраної картки');
    add('hero_desc', 'trigger', true, 'Показувати опис фільму');
    add('hero_height', 'select', '45', 'Висота hero', '', {
      '30': '30%', '40': '40%', '45': '45%', '55': '55%', '65': '65%'
    });
  }

  // ---------- Старт ----------
  function init() {
    addSettings();
    apply();

    // фокус на картці → оновити hero
    $(document).on('hover:focus', '.card', function () {
      updateHero(getCardData(this));
    });

    // при переході між сторінками hero прибираємо, якщо вимкнено
    Lampa.Listener.follow('activity', function (e) {
      if (e.type === 'start' || e.type === 'archive') apply();
    });
  }

  if (window.appready) init();
  else Lampa.Listener.follow('app', function (e) { if (e.type === 'ready') init(); });
})();
