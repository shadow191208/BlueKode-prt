(function () {
  // Determine site root dynamically from this script's URL so all links work on
  // GitHub Pages subpaths (/BlueKode-prt/), custom domains (/), and local file://.
  function detectSiteRoot() {
    var scriptEl = document.currentScript;
    if (!scriptEl) {
      var scripts = document.getElementsByTagName('script');
      for (var i = scripts.length - 1; i >= 0; i--) {
        if (scripts[i].src && scripts[i].src.indexOf('prototype.js') !== -1) {
          scriptEl = scripts[i];
          break;
        }
      }
    }
    if (scriptEl && scriptEl.src) {
      try {
        return new URL('../', scriptEl.src).href;
      } catch (e) {}
    }
    return './';
  }

  var SITE_ROOT = detectSiteRoot();

  function routeUrl(route) {
    var clean = (route || '/').replace(/^\/+/, '').replace(/\/+$/, '');
    var rel = clean ? clean + '/index.html' : 'index.html';
    try {
      return new URL(rel, SITE_ROOT).href;
    } catch (e) {
      return rel;
    }
  }

  function currentRoute() {
    var href = window.location.href.split('#')[0].split('?')[0];
    var rel = href;
    if (SITE_ROOT && href.indexOf(SITE_ROOT) === 0) {
      rel = href.slice(SITE_ROOT.length);
    } else {
      rel = window.location.pathname.replace(/^\/+/, '');
    }
    rel = rel.replace(/(?:^|\/)index\.html$/i, '').replace(/^\/+|\/+$/g, '');
    return rel ? '/' + rel : '/';
  }

  function showToast(msg) {
    var existing = document.getElementById('proto-toast');
    if (existing) existing.remove();
    var el = document.createElement('div');
    el.id = 'proto-toast';
    el.textContent = msg;
    el.style.cssText = [
      'position:fixed', 'left:50%', 'bottom:24px', 'transform:translateX(-50%)',
      'z-index:10000', 'max-width:92vw', 'padding:10px 16px', 'border-radius:10px',
      'background:#0f172a', 'color:#f8fafc', 'font:500 13px/1.45 "Be Vietnam Pro",system-ui,sans-serif',
      'box-shadow:0 12px 32px rgba(15,23,42,.28)', 'border:1px solid rgba(255,255,255,.14)'
    ].join(';');
    document.body.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.remove(); }, 3400);
  }

  // Intercept non-GET forms so pure static HTML deployment works smoothly without 405 errors
  document.addEventListener('submit', function (e) {
    var form = e.target;
    if (!form || form.tagName !== 'FORM') return;
    var method = (form.getAttribute('method') || 'get').toLowerCase();
    if (method === 'get') return;
    e.preventDefault();

    var action = form.getAttribute('data-static-action') || form.getAttribute('action') || '';

    if (action.indexOf('/admin/login') !== -1) {
      window.location.href = routeUrl('/admin');
      return;
    }
    if (action.indexOf('/login') !== -1) {
      var emailInput = form.querySelector('input[name="email"]');
      var emailVal = emailInput ? (emailInput.value || '').trim().toLowerCase() : '';
      if (emailVal.indexOf('talent@') !== -1) {
        window.location.href = routeUrl('/buyer/upgrade-required');
      } else if (emailVal.indexOf('recruiter@') !== -1 || emailVal.indexOf('hr@') !== -1) {
        window.location.href = routeUrl('/buyer/overview');
      } else if (emailVal.indexOf('admin@') !== -1 || emailVal.indexOf('ops@') !== -1) {
        window.location.href = routeUrl('/admin');
      } else {
        window.location.href = routeUrl('/me/vault');
      }
      return;
    }
    if (action.indexOf('/register') !== -1) {
      var roleSel = form.querySelector('select[name="role"]');
      var roleVal = roleSel ? roleSel.value : 'candidate';
      window.location.href = routeUrl(roleVal === 'recruiter' ? '/buyer/overview' : '/me/vault');
      return;
    }
    if (action.indexOf('/logout') !== -1) {
      window.location.href = routeUrl('/');
      return;
    }
    var unlockMatch = action.match(/\/buyer\/unlock\/(\d+)/);
    if (unlockMatch) {
      var cid = unlockMatch[1];
      if (cid === '6' || cid === '7') {
        window.location.href = routeUrl('/buyer/unlocked/' + cid);
        return;
      }
    }

    showToast('Bản web tĩnh (HTML/CSS/JS) — thao tác ghi dữ liệu chỉ là mô phỏng giao diện.');
  }, true);

  // Client-side GET query filtering on /contests/index.html
  function applyStaticContestFilters() {
    if (currentRoute() !== '/contests') return;
    var cards = document.querySelectorAll('.comp-list .comp-card');
    if (!cards.length) return;

    var params = new URLSearchParams(window.location.search || '');
    var q = (params.get('q') || '').trim();
    var status = (params.get('status') || '').trim().toLowerCase();
    var field = (params.get('field') || '').trim();

    var qInput = document.getElementById('q');
    if (qInput && q) qInput.value = q;

    if (!q && !status && !field) return;

    var qLower = q.toLowerCase();
    var visibleCount = 0;

    cards.forEach(function (card) {
      var cStatus = (card.dataset.status || '').toLowerCase();
      var cField = (card.dataset.field || '').trim();
      var haystack = [
        card.dataset.title || '',
        card.dataset.org || '',
        card.dataset.field || '',
        card.dataset.desc || ''
      ].join(' ').toLowerCase();

      var ok = true;
      if (status && cStatus !== status) ok = false;
      if (field && cField !== field) ok = false;
      if (qLower && haystack.indexOf(qLower) === -1) ok = false;

      card.style.display = ok ? '' : 'none';
      if (ok) visibleCount++;
    });

    // Update result counter
    var countEl = document.querySelector('.feed-meta-bar strong');
    if (countEl) countEl.textContent = String(visibleCount);

    // Sync active checkbox highlights in sidebar
    var filterLinks = document.querySelectorAll('.filter-panel a.filter-option');
    filterLinks.forEach(function (a) {
      var href = a.getAttribute('href') || '';
      var linkQuery = href.indexOf('?') !== -1 ? href.slice(href.indexOf('?') + 1) : '';
      var lp = new URLSearchParams(linkQuery);
      var lStatus = lp.get('status') || '';
      var lField = lp.get('field') || '';
      var isGroupStatus = a.closest('.filter-group') && a.closest('.filter-group').textContent.indexOf('Trạng thái') !== -1;

      var isActive = false;
      if (isGroupStatus) {
        isActive = status ? (lStatus === status) : !lStatus;
      } else {
        isActive = field ? (lField === field) : !lField;
      }
      a.classList.toggle('active', isActive);
      var cb = a.querySelector('.filter-checkbox');
      if (cb) cb.classList.toggle('checked', isActive);
    });
  }

  // Floating Prototype Switcher
  function mountSwitcher() {
    if (document.getElementById('proto-switcher')) return;
    var wrap = document.createElement('div');
    wrap.id = 'proto-switcher';
    wrap.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:9999;font-family:"Be Vietnam Pro",system-ui,sans-serif;';

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Prototype ▾';
    btn.setAttribute('aria-label', 'Mở danh sách trang Prototype');
    btn.style.cssText = [
      'padding:8px 14px', 'border-radius:999px', 'border:1px solid rgba(99,102,241,.35)',
      'background:linear-gradient(135deg,#2563eb,#4f46e5)', 'color:#fff',
      'font:600 12px/1 "Be Vietnam Pro",system-ui,sans-serif', 'cursor:pointer',
      'box-shadow:0 8px 24px rgba(37,99,235,.32)'
    ].join(';');

    var panel = document.createElement('div');
    panel.style.cssText = [
      'display:none', 'position:absolute', 'right:0', 'bottom:42px', 'width:268px',
      'max-height:70vh', 'overflow:auto', 'padding:10px', 'border-radius:14px',
      'background:#ffffff', 'color:#0f172a', 'border:1px solid #e2e8f0',
      'box-shadow:0 18px 40px rgba(15,23,42,.22)'
    ].join(';');

    if (document.documentElement.classList.contains('dark')) {
      panel.style.background = '#0f172a';
      panel.style.color = '#f1f5f9';
      panel.style.borderColor = '#334155';
    }

    var groups = [
      ['Khách / Công khai', [
        ['Trang chủ', '/'],
        ['Danh sách cuộc thi', '/contests'],
        ['Chi tiết cuộc thi #1', '/contests/1'],
        ['Hồ sơ công khai sv1', '/u/6'],
        ['Đăng nhập', '/login'],
        ['Đăng ký', '/register'],
        ['Cổng Admin Login', '/admin/login']
      ]],
      ['Sinh viên (sv1)', [
        ['Bảng điều khiển', '/dashboard'],
        ['Kho thành tích', '/me/vault'],
        ['Tổng hợp CV', '/me/cv'],
        ['Gợi ý việc làm', '/me/jobs'],
        ['DN đã mở khóa', '/me/unlocks']
      ]],
      ['Doanh nghiệp (Pro)', [
        ['Tổng quan B2B', '/buyer/overview'],
        ['Tìm nhân tài', '/buyer/search'],
        ['Hồ sơ đã mở khóa', '/buyer/unlocked'],
        ['Chi tiết ứng viên sv1', '/buyer/candidates/6'],
        ['Shortlist', '/buyer/shortlist'],
        ['So sánh ứng viên', '/buyer/compare'],
        ['Phỏng vấn', '/buyer/interviews'],
        ['Tin tuyển dụng', '/buyer/jobs'],
        ['Gói & Thanh toán', '/billing'],
        ['Màn hình Paywall', '/buyer/upgrade-required']
      ]],
      ['Admin · Hustlyspace', [
        ['Bảng điều khiển Admin', '/admin'],
        ['Quản lý cuộc thi', '/admin/contests'],
        ['Chi tiết cuộc thi #1', '/admin/contests/1']
      ]]
    ];

    var path = currentRoute();
    groups.forEach(function (g) {
      var title = document.createElement('div');
      title.textContent = g[0];
      title.style.cssText = 'font:700 10px/1.2 "Be Vietnam Pro",system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;opacity:.65;margin:8px 6px 4px;';
      panel.appendChild(title);
      g[1].forEach(function (item) {
        var a = document.createElement('a');
        a.href = routeUrl(item[1]);
        a.textContent = item[0];
        var active = path === item[1];
        a.style.cssText = [
          'display:block', 'padding:6px 8px', 'border-radius:8px', 'font-size:12.5px',
          'text-decoration:none', 'color:inherit',
          active ? 'background:rgba(37,99,235,.14);color:#2563eb;font-weight:600;' : ''
        ].join(';');
        panel.appendChild(a);
      });
    });

    btn.addEventListener('click', function () {
      var isDark = document.documentElement.classList.contains('dark');
      panel.style.background = isDark ? '#0f172a' : '#ffffff';
      panel.style.color = isDark ? '#f1f5f9' : '#0f172a';
      panel.style.borderColor = isDark ? '#334155' : '#e2e8f0';
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });

    document.addEventListener('click', function (ev) {
      if (!wrap.contains(ev.target)) panel.style.display = 'none';
    });

    wrap.appendChild(panel);
    wrap.appendChild(btn);
    document.body.appendChild(wrap);
  }

  function init() {
    applyStaticContestFilters();
    mountSwitcher();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
