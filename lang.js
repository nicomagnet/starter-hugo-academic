/* Shared language + dark mode system for Portfolio_V2 */
(function(){
  // Dark mode
  var DARK_KEY = 'portfolio-dark';
  var darkPref = localStorage.getItem(DARK_KEY);
  if (darkPref === 'true') {
    document.documentElement.setAttribute('data-theme', 'dark');
  }

  // Language
  var LANG_KEY = 'portfolio-lang';
  var current = localStorage.getItem(LANG_KEY) || document.documentElement.getAttribute('data-default-lang') || 'en';

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang);
    current = lang;
    localStorage.setItem(LANG_KEY, lang);

    var all = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < all.length; i++) {
      if (all[i].getAttribute('data-lang') === lang) {
        all[i].classList.add('active');
      } else {
        all[i].classList.remove('active');
      }
    }

    // Sync browser tab title with the active language <title data-lang="...">
    var activeTitle = document.querySelector('head title[data-lang="' + lang + '"]');
    if (activeTitle && activeTitle.textContent) {
      document.title = activeTitle.textContent;
    }

    var selects = document.querySelectorAll('#lang-switch');
    for (var j = 0; j < selects.length; j++) {
      selects[j].value = lang;
    }
  }

  document.addEventListener('change', function(e) {
    if (e.target && e.target.id === 'lang-switch') {
      applyLang(e.target.value);
    }
  });

  // Dark mode toggle
  document.addEventListener('click', function(e) {
    var btn = e.target && (e.target.id === 'dark-toggle' ? e.target : e.target.closest && e.target.closest('#dark-toggle'));
    if (btn) {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      if (isDark) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem(DARK_KEY, 'false');
      } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem(DARK_KEY, 'true');
      }
      btn.textContent = isDark ? '🌙' : '☀️';
    }
  });

  function updateDarkBtn() {
    var btn = document.getElementById('dark-toggle');
    if (btn) {
      var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      btn.textContent = isDark ? '☀️' : '🌙';
    }
  }

  function highlightActiveNav() {
    var path = window.location.pathname || '';
    var file = path.split('/').pop() || 'index.html';
    if (path.indexOf('/blog/') !== -1) {
      file = 'blog.html';
    }
    var links = document.querySelectorAll('.page-nav a[href]');
    for (var i = 0; i < links.length; i++) {
      var href = links[i].getAttribute('href').replace(/^\.\.\//, '');
      if (href === file) {
        links[i].classList.add('active-page');
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function() {
    applyLang(current);
    updateDarkBtn();
    highlightActiveNav();
  });

  if (document.readyState !== 'loading') {
    applyLang(current);
    updateDarkBtn();
    highlightActiveNav();
  }
})();
