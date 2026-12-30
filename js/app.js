/* ==========================================================================
   Wedding Planner 2027 — Main Application Controller
   6 Tabs + 8 Phase Sub-tabs + Full CRUD + Modals + Print/Backup
   ========================================================================== */

(function () {
  const Data = window.WeddingData;
  const Store = window.WeddingStore;
  const Alerts = window.WeddingAlerts;
  const Charts = window.WeddingCharts;
  const Media = window.WeddingMedia;

  const ui = {
    activeTab: 'dashboard',
    openPhases: new Set(['p1']),
    activeVenueSub: 'contract', // 'contract' | 'vendors' | 'venues-list'
    tasksView: 'accordion', // 'accordion' | 'roadmap'
    taskSort: 'custom', // 'custom' | 'dueDate'
    taskFilter: { owner: 'all', status: 'all', search: '' },
    photoFilter: { category: 'all', source: 'all', search: '' },
    lightbox: { items: [], index: 0 },
    showCharts: false,
    alertFilter: 'all', // 'all' | 'critical' | 'warning' | 'info'
    showAllAlerts: false,
    guestFilter: { side: 'all', event: 'all', rsvp: 'all', onlyDup: false, search: '' }
  };

  let draggedTaskId = null;

  function getOrderedPhases(state) {
    const order = Array.isArray(state.phaseOrder) && state.phaseOrder.length
      ? state.phaseOrder
      : Data.PHASES.map((p) => p.id);
    const map = new Map(Data.PHASES.map((p) => [p.id, p]));
    const result = [];
    order.forEach((id) => {
      if (map.has(id)) {
        result.push(map.get(id));
        map.delete(id);
      }
    });
    map.forEach((p) => result.push(p));
    return result;
  }

  function getPhotoCategory(catId) {
    return (Data.PHOTO_CATEGORIES || []).find((c) => c.id === catId) || { id: 'khac', label: 'Khác', pill: 'pill-neutral' };
  }

  function getTaskPhotos(state, taskId) {
    if (!taskId || !Array.isArray(state.photos)) return [];
    return state.photos.filter((p) => p.taskId === taskId);
  }

  function stripFileExt(name) {
    return String(name || 'Ảnh').replace(/\.[^.]+$/, '').trim() || 'Ảnh';
  }

  function formatDateTimeVN(isoStr) {
    if (!isoStr) return '—';
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('vi-VN');
  }

  function isUploadableFile(file) {
    if (!file) return false;
    if (file.type && (file.type.startsWith('image/') || file.type === 'application/pdf')) return true;
    return /\.(jpe?g|png|webp|gif|heic|heif|bmp|svg|pdf)$/i.test(String(file.name || ''));
  }

  function isPhotoItemImage(item) {
    if (!item) return false;
    if (Media && typeof Media.isImageMime === 'function') {
      return Media.isImageMime(item.mimeType, item.fileName || item.title);
    }
    return true;
  }

  function formatFileSize(kb) {
    const n = Number(kb) || 0;
    if (!n) return '';
    if (n >= 1024) return `${(n / 1024).toFixed(1)} MB`;
    return `${n} KB`;
  }

  function renderTaskPhotoStrip(taskId, photos) {
    if (!photos || photos.length === 0) return '';
    let imgIdx = 0;
    return `
      <div class="task-photo-strip no-print">
        ${photos.map((ph) => {
          const isImg = isPhotoItemImage(ph);
          const thumb = Media ? Media.getThumbUrl(ph) : '';
          const viewUrl = Media ? Media.getViewUrl(ph) : '';
          if (isImg && thumb) {
            const curIdx = imgIdx;
            imgIdx += 1;
            return `
              <button type="button" class="task-thumb-btn" data-lightbox-task="${esc(taskId)}" data-lightbox-idx="${curIdx}" title="${esc(ph.title || 'Xem ảnh')}">
                <img class="task-thumb loaded" src="${esc(thumb)}" referrerpolicy="no-referrer" loading="lazy" alt="${esc(ph.title || '')}" />
              </button>
            `;
          }
          return `
            <a class="task-thumb-btn file-badge-tile" href="${esc(viewUrl || '#')}" target="_blank" rel="noopener" title="${esc(ph.title || 'Mở file trên Drive')}">📄</a>
          `;
        }).join('')}
      </div>
    `;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDateVN(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = dateStr.split('-');
    if (!y || !m || !d) return dateStr;
    return `${d}/${m}/${y}`;
  }

  function formatMoney(n) {
    return Alerts.formatMoney(n);
  }

  function toast(msg, type = 'success') {
    const box = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function statusPill(status) {
    if (status === 'done') return '<span class="pill pill-success">✓ Đã xong</span>';
    if (status === 'doing') return '<span class="pill pill-gold">Đang làm</span>';
    return '<span class="pill pill-neutral">Chưa làm</span>';
  }

  function vendorStatusLabel(s) {
    const map = {
      'chua-tim': ['Chưa tìm', 'pill-neutral'],
      'dang-khao-sat': ['Đang khảo sát', 'pill-warning'],
      'da-chot': ['Đã chốt (chưa cọc)', 'pill-info'],
      'da-coc': ['Đã đặt cọc', 'pill-gold'],
      'hoan-tat': ['Đã thanh toán đủ', 'pill-success']
    };
    const [lbl, cls] = map[s] || ['Chưa rõ', 'pill-neutral'];
    return `<span class="pill ${cls}">${lbl}</span>`;
  }

  function navigateTo(tab, extra = {}) {
    ui.activeTab = tab === 'timeline' ? 'phases' : tab;
    if (extra.phase) {
      ui.openPhases.add(extra.phase);
      ui.tasksView = 'accordion';
    }
    if (extra.venueSub) ui.activeVenueSub = extra.venueSub;
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ========================================================================
  // HEADER & COUNTDOWNS
  // ========================================================================
  function renderHeader() {
    const state = Store.getState();
    const s = state.settings;
    document.getElementById('couple-subtitle').textContent =
      `${s.brideName} & ${s.groomName} · Dạm ngõ & Đám hỏi · Vu Quy Sân Lúa · Nhà Thờ & Thiên Ân Palace`;

    const milestones = [
      { cls: 'urgent', tag: 'Mốc 1 · Ưu tiên gấp', title: s.milestone1Label, date: s.milestone1Date },
      { cls: 'bride', tag: 'Mốc 2 · Nhà gái', title: s.milestone2Label, date: s.milestone2Date },
      { cls: 'groom', tag: 'Mốc 3 · Nhà thờ & Nhà hàng', title: s.milestone3Label, date: s.milestone3Date }
    ];

    document.getElementById('countdown-grid').innerHTML = milestones.map((m) => {
      const days = Alerts.daysUntil(m.date);
      let countHtml = '';
      if (days === null) {
        countHtml = `<div class="cd-days">—</div><div class="cd-unit">chưa đặt</div>`;
      } else if (days > 0) {
        countHtml = `<div class="cd-days">${days}</div><div class="cd-unit">ngày nữa</div>`;
      } else if (days === 0) {
        countHtml = `<div class="cd-days">Hôm nay</div><div class="cd-unit">chúc mừng!</div>`;
      } else {
        countHtml = `<div class="cd-days">+${Math.abs(days)}</div><div class="cd-unit">ngày đã qua</div>`;
      }
      return `
        <div class="cd-card ${m.cls}">
          <div>
            <div class="cd-tag">${esc(m.tag)}</div>
            <div class="cd-title">${esc(m.title)}</div>
            <div class="cd-date">Ngày: <strong>${formatDateVN(m.date)}</strong></div>
          </div>
          <div class="cd-counter">${countHtml}</div>
        </div>
      `;
    }).join('');
    document.getElementById('countdown-grid').classList.toggle('hidden', ui.activeTab !== 'dashboard');

    // Footer timestamp
    const last = state.updatedAt ? new Date(state.updatedAt).toLocaleString('vi-VN') : '';
    document.getElementById('footer-last-saved').textContent = last ? `Lần lưu gần nhất: ${last}` : '';

    // Storage warning
    document.getElementById('storage-warning').classList.toggle('hidden', Store.isStorageAvailable());
  }

  function renderNavBadges(alerts) {
    const state = Store.getState();
    const critWarnCount = alerts.filter((a) => a.severity === 'critical' || a.severity === 'warning').length;
    const badgeAlerts = document.getElementById('badge-alerts');
    badgeAlerts.textContent = critWarnCount;
    badgeAlerts.className = 'tab-badge ' + (alerts.some((a) => a.severity === 'critical') ? 'danger' : critWarnCount > 0 ? 'warn' : '');

    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    document.getElementById('badge-tasks').textContent = `${doneTasks}/${state.tasks.length}`;
    document.getElementById('badge-guests').textContent = state.guests.length;

    const cDone = state.contractChecklist.filter((c) => c.checked).length;
    const badgeC = document.getElementById('badge-contract');
    badgeC.textContent = `${cDone}/${state.contractChecklist.length}`;
    badgeC.className = 'tab-badge ' + (cDone === state.contractChecklist.length ? '' : 'warn');

    const badgePhotos = document.getElementById('badge-photos');
    if (badgePhotos) badgePhotos.textContent = Array.isArray(state.photos) ? state.photos.length : 0;

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === ui.activeTab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${ui.activeTab}`);
    });
  }

  // ========================================================================
  // TAB 1: DASHBOARD (Clean & Focused)
  // ========================================================================
  function renderDashboard(alerts) {
    const state = Store.getState();
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const critWarnAlerts = alerts.filter((a) => a.severity === 'critical' || a.severity === 'warning');
    const head12 = Alerts.calcGuestHeadcount(state.guests, '12/09');
    const tables12 = Math.ceil(head12 / (Number(state.settings.guestsPerTable) || 10));

    const totalEst = state.budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
    const totalPaid = state.budget.reduce((s, b) => s + (Number(b.paid) || 0), 0);

    const upcomingTasks = state.tasks
      .filter((t) => t.status !== 'done')
      .slice()
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'))
      .slice(0, 5);

    const displayedAlerts = ui.showAllAlerts ? critWarnAlerts : critWarnAlerts.slice(0, 3);
    const hiddenAlertsCount = Math.max(0, critWarnAlerts.length - displayedAlerts.length);

    document.getElementById('panel-dashboard').innerHTML = `
      <div class="summary-strip">
        <div class="summary-item">
          <div class="summary-lbl">Tiến độ</div>
          <div class="summary-val success">${pct}%</div>
          <div class="summary-sub">${doneTasks}/${totalTasks} việc xong</div>
        </div>
        <div class="summary-item">
          <div class="summary-lbl">Khách mời</div>
          <div class="summary-val">${state.guests.length}</div>
          <div class="summary-sub">~${tables12} bàn (12/09)</div>
        </div>
        <div class="summary-item">
          <div class="summary-lbl">Ngân sách dự kiến</div>
          <div class="summary-val" style="font-size:18px;">${formatMoney(totalEst)}</div>
          <div class="summary-sub">Đã chi: ${formatMoney(totalPaid)}</div>
        </div>
        <div class="summary-item">
          <div class="summary-lbl">Lưu ý cần xử lý</div>
          <div class="summary-val ${critWarnAlerts.length > 0 ? 'danger' : 'success'}">${critWarnAlerts.length}</div>
          <div class="summary-sub">${alerts.filter((a) => a.severity === 'critical').length} khẩn cấp</div>
        </div>
      </div>

      <div class="card mb-16">
        <div class="card-header">
          <div>
            <h2>Việc cần làm sắp tới</h2>
            <div class="card-header-sub">5 đầu việc đến hạn gần nhất — tick để đánh dấu hoàn thành</div>
          </div>
          <button class="btn btn-outline btn-sm no-print" id="btn-jump-tasks">Xem tất cả →</button>
        </div>
        <div class="task-list">
          ${upcomingTasks.length === 0 ? `
            <div class="empty-state"><strong>Tuyệt vời!</strong>Tất cả đầu việc đã hoàn thành.</div>
          ` : upcomingTasks.map((t) => {
            const days = Alerts.daysUntil(t.dueDate);
            const overdue = days !== null && days < 0;
            const phase = Data.PHASES.find((p) => p.id === t.phaseId);
            const taskPhotos = getTaskPhotos(state, t.id);
            return `
              <div class="task-row ${overdue ? 'overdue' : ''}">
                <input type="checkbox" class="task-check" data-task-toggle="${t.id}" />
                <div>
                  <div class="task-title">${esc(t.title)}</div>
                  <div class="task-meta">
                    <span>Hạn: <strong>${formatDateVN(t.dueDate)}</strong></span>
                    ${overdue ? `<span class="pill pill-critical">Quá hạn ${Math.abs(days)} ngày</span>` :
                      (days !== null && days <= 14 ? `<span class="pill pill-warning">Còn ${days} ngày</span>` : '')}
                    ${t.critical ? '<span class="pill pill-critical">Bắt buộc</span>' : ''}
                    <span class="pill ${t.owner === 'Cô dâu' || t.owner === 'Nhà gái' ? 'pill-bride' : t.owner === 'Chú rể' || t.owner === 'Nhà trai' ? 'pill-groom' : 'pill-gold'}">${esc(t.owner)}</span>
                    ${phase ? `<span class="pill pill-neutral">${esc(phase.shortTitle)}</span>` : ''}
                    ${taskPhotos.length > 0 ? `<span class="pill pill-info">📷 ${taskPhotos.length} ảnh</span>` : ''}
                  </div>
                  ${renderTaskPhotoStrip(t.id, taskPhotos)}
                </div>
                <div class="task-actions no-print">
                  <button class="btn btn-outline btn-xs" data-task-upload="${t.id}" title="Đính kèm ảnh">+ Ảnh</button>
                  <button class="btn btn-outline btn-xs" data-task-edit="${t.id}">Sửa</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${critWarnAlerts.length > 0 ? `
        <div class="card mb-16">
          <div class="card-header">
            <div>
              <h2>Lưu ý cần xem (${critWarnAlerts.length})</h2>
              <div class="card-header-sub">Các nhắc nhở quan trọng tự động phát hiện</div>
            </div>
          </div>
          <div class="card-pad">
            <div class="alerts-list">
              ${displayedAlerts.map((a) => `
                <div class="alert-item ${a.severity}">
                  <div>
                    <div class="alert-meta">
                      <span class="pill pill-${a.severity}">${a.severity === 'critical' ? 'Khẩn cấp' : 'Lưu ý'}</span>
                      <span class="pill pill-neutral">${esc(a.category)}</span>
                    </div>
                    <div class="alert-title">${esc(a.title)}</div>
                    <div class="alert-desc">${esc(a.desc)}</div>
                  </div>
                  <button class="btn btn-outline btn-xs"
                    data-alert-jump-tab="${a.targetTab}"
                    data-alert-jump-phase="${a.targetPhase || ''}"
                    data-alert-jump-sub="${a.targetSub || ''}">${esc(a.actionLabel)} →</button>
                </div>
              `).join('')}
            </div>
            ${critWarnAlerts.length > 3 ? `
              <div style="text-align:center;margin-top:12px;">
                <button class="btn btn-outline btn-sm" id="btn-toggle-alerts">
                  ${ui.showAllAlerts ? 'Thu gọn' : `Xem thêm ${hiddenAlertsCount} lưu ý khác`}
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      ` : ''}

      <button type="button" class="charts-toggle-btn no-print" id="btn-toggle-charts">
        <span>${ui.showCharts ? '▲ Thu gọn hành trình & biểu đồ' : '▼ Xem hành trình & biểu đồ chi tiết'}</span>
      </button>

      ${ui.showCharts ? `
        <div class="mt-16">
          ${Charts.renderJourneyTimeline(state)}
          <div class="charts-grid mt-16">
            ${Charts.renderProgressDonut(state)}
            ${Charts.renderMonthlyBarChart(state)}
            ${Charts.renderBudgetAndGuestCard(state)}
          </div>
        </div>
      ` : ''}
    `;
  }

  // ========================================================================
  // TAB 2: UNIFIED TASKS (Accordion by Phase + Monthly Roadmap)
  // ========================================================================
  function renderPhases() {
    const state = Store.getState();
    const f = ui.taskFilter;
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const orderedPhases = getOrderedPhases(state);

    const months = ['12/26', '01/27', '02/27 ★', '03/27', '04/27', '05/27', '06/27', '07/27', '08/27', '09/27 ★', '10/27'];
    const milestoneIdx = [2, 9];

    const hasActiveFilter = f.owner !== 'all' || f.status !== 'all' || f.search.trim().length > 0;
    const canReorder = ui.taskSort === 'custom' && !hasActiveFilter;

    let bodyHtml = '';
    if (ui.tasksView === 'roadmap') {
      bodyHtml = `
        <div class="card">
          <div class="roadmap-wrap">
            <div class="roadmap-grid">
              <div class="roadmap-header">
                <div style="font-weight:700;font-size:12px;color:var(--muted);padding:6px 4px;">Giai đoạn (nhấn để mở)</div>
                ${months.map((m, i) => `<div class="roadmap-month ${milestoneIdx.includes(i) ? 'milestone' : ''}">${m}</div>`).join('')}
              </div>
              ${orderedPhases.map((p) => {
                const pTasks = state.tasks.filter((t) => t.phaseId === p.id);
                const pDone = pTasks.filter((t) => t.status === 'done').length;
                const pct = pTasks.length ? Math.round((pDone / pTasks.length) * 100) : 0;
                return `
                  <div class="roadmap-row">
                    <div class="roadmap-label" data-jump-phase="${p.id}">
                      <span class="phase-ico" style="background:${p.color};">${Charts.getIcon(p.icon, 14)}</span>
                      <span>${esc(p.shortTitle)} <span style="color:var(--muted);font-weight:400;">(${pct}%)</span></span>
                    </div>
                    ${months.map((_, i) => {
                      const active = i >= p.startMonth && i <= p.endMonth;
                      const isStart = i === p.startMonth;
                      const isEnd = i === p.endMonth;
                      return `<div class="roadmap-cell">${active ? `<div class="roadmap-bar" style="background:${p.color};border-radius:${isStart ? '999px' : '0'} ${isEnd ? '999px' : '0'} ${isEnd ? '999px' : '0'} ${isStart ? '999px' : '0'};">${isStart ? `${pDone}/${pTasks.length}` : ''}</div>` : ''}</div>`;
                    }).join('')}
                  </div>
                `;
              }).join('')}
            </div>
            <div style="margin-top:12px;font-size:12px;color:var(--muted);">★ <strong>02/27</strong>: Dạm ngõ &amp; Đám hỏi (13/02/2027) · ★ <strong>09/27</strong>: Vu Quy Sân Lúa (04/09) &amp; Nhà thờ + Thiên Ân (12/09)</div>
          </div>
        </div>
      `;
    } else {
      const cardsHtml = orderedPhases.map((p, phaseIdx) => {
        const allPhaseTasks = state.tasks
          .filter((t) => t.phaseId === p.id)
          .sort((a, b) => {
            if (ui.taskSort === 'dueDate') {
              return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
            }
            const ao = typeof a.order === 'number' && Number.isFinite(a.order) ? a.order : Infinity;
            const bo = typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : Infinity;
            if (ao !== bo) return ao - bo;
            return String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999'));
          });
        const pDone = allPhaseTasks.filter((t) => t.status === 'done').length;
        const pPct = allPhaseTasks.length ? Math.round((pDone / allPhaseTasks.length) * 100) : 0;

        let filtered = allPhaseTasks;
        if (f.owner !== 'all') filtered = filtered.filter((t) => t.owner === f.owner);
        if (f.status === 'open') filtered = filtered.filter((t) => t.status !== 'done');
        else if (f.status === 'critical') filtered = filtered.filter((t) => t.critical);
        else if (f.status === 'done') filtered = filtered.filter((t) => t.status === 'done');
        if (f.search.trim()) {
          const q = f.search.trim().toLowerCase();
          filtered = filtered.filter((t) => t.title.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q));
        }

        if (hasActiveFilter && filtered.length === 0) return '';

        const isOpen = hasActiveFilter ? filtered.length > 0 : ui.openPhases.has(p.id);

        const rosHtml = p.id === 'p7' ? `
          <details class="ros-details">
            <summary>Xem kịch bản chạy giờ 3 Ngày Lễ</summary>
            <div class="ros-grid mt-12">
              ${Data.RUN_OF_SHOW.map((day) => `
                <div class="ros-card ${day.theme}">
                  <div class="ros-head">
                    <h4>${esc(day.title)}</h4>
                    <span>${esc(day.subtitle)}</span>
                  </div>
                  <div class="ros-list">
                    ${day.items.map((it) => `
                      <div class="ros-item">
                        <div class="ros-time">${esc(it.time)}</div>
                        <div>${esc(it.text)}</div>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </details>
        ` : '';

        return `
          <div class="accordion-phase ${isOpen ? 'open' : ''}">
            <div class="accordion-head" role="button" tabindex="0" data-accordion-toggle="${p.id}">
              <div class="accordion-head-left">
                <span class="mini-ico" style="background:${p.color};">${Charts.getIcon(p.icon, 14)}</span>
                <div>
                  <div class="accordion-title">${esc(p.shortTitle)}</div>
                  <div class="accordion-time">${esc(p.timeframe)}</div>
                </div>
              </div>
              <div class="accordion-head-right">
                <div class="reorder-btns no-print">
                  <button type="button" class="btn-icon-xs" data-phase-move="${p.id}" data-dir="-1" title="Đưa giai đoạn lên" ${phaseIdx === 0 ? 'disabled' : ''}>↑</button>
                  <button type="button" class="btn-icon-xs" data-phase-move="${p.id}" data-dir="1" title="Đưa giai đoạn xuống" ${phaseIdx === orderedPhases.length - 1 ? 'disabled' : ''}>↓</button>
                </div>
                <div class="accordion-prog-wrap">
                  <div class="progress-track"><div class="progress-fill ${pPct === 100 ? 'success' : ''}" style="width:${pPct}%;${pPct < 100 ? `background:${p.color}` : ''}"></div></div>
                </div>
                <span class="accordion-count">${pDone}/${allPhaseTasks.length}</span>
                <span class="accordion-chevron">▾</span>
              </div>
            </div>
            ${isOpen ? `
              <div class="accordion-body">
                <div class="accordion-tip-row">
                  <div class="accordion-tip"><strong>Lưu ý:</strong> ${esc(p.tip)}</div>
                  <button class="btn btn-outline btn-xs no-print" data-add-task-phase="${p.id}">+ Thêm việc</button>
                </div>
                <div class="task-list">
                  ${filtered.length === 0 ? `<div class="empty-state" style="padding:16px;">Chưa có công việc nào ở giai đoạn này.</div>` :
                  filtered.map((t, tIdx) => {
                    const days = Alerts.daysUntil(t.dueDate);
                    const overdue = t.status !== 'done' && days !== null && days < 0;
                    const taskPhotos = getTaskPhotos(state, t.id);
                    return `
                      <div class="task-row ${canReorder ? 'draggable-row' : ''} ${t.status === 'done' ? 'done' : ''} ${overdue ? 'overdue' : ''}" ${canReorder ? `draggable="true" data-task-drag-id="${t.id}" data-phase-id="${p.id}"` : ''}>
                        <div class="task-lead">
                          ${canReorder ? `<span class="drag-handle no-print" title="Kéo thả để đổi thứ tự">⋮⋮</span>` : ''}
                          <input type="checkbox" class="task-check" data-task-toggle="${t.id}" ${t.status === 'done' ? 'checked' : ''} />
                        </div>
                        <div>
                          <div class="task-title">${esc(t.title)}</div>
                          <div class="task-meta">
                            <span>${formatDateVN(t.dueDate)}</span>
                            ${overdue ? `<span class="pill pill-critical">Quá hạn ${Math.abs(days)}d</span>` :
                              (t.status !== 'done' && days !== null && days <= 14 ? `<span class="pill pill-warning">Còn ${days}d</span>` : '')}
                            ${t.critical ? '<span class="pill pill-critical">Bắt buộc</span>' : ''}
                            <span class="pill ${t.owner === 'Cô dâu' || t.owner === 'Nhà gái' ? 'pill-bride' : t.owner === 'Chú rể' || t.owner === 'Nhà trai' ? 'pill-groom' : 'pill-gold'}">${esc(t.owner)}</span>
                            ${taskPhotos.length > 0 ? `<span class="pill pill-info">📷 ${taskPhotos.length} ảnh</span>` : ''}
                          </div>
                          ${t.note ? `<div class="task-note">${esc(t.note)}</div>` : ''}
                          ${renderTaskPhotoStrip(t.id, taskPhotos)}
                        </div>
                        <div class="task-actions no-print">
                          ${canReorder ? `
                            <div class="reorder-btns">
                              <button type="button" class="btn-icon-xs" data-task-move="${t.id}" data-dir="-1" title="Đưa lên" ${tIdx === 0 ? 'disabled' : ''}>↑</button>
                              <button type="button" class="btn-icon-xs" data-task-move="${t.id}" data-dir="1" title="Đưa xuống" ${tIdx === filtered.length - 1 ? 'disabled' : ''}>↓</button>
                            </div>
                          ` : ''}
                          <button class="btn btn-outline btn-xs" data-task-upload="${t.id}" title="Đính kèm ảnh">+ Ảnh</button>
                          <button class="btn btn-outline btn-xs" data-task-edit="${t.id}">Sửa</button>
                          <button class="btn btn-ghost btn-xs" data-task-del="${t.id}" title="Xóa">×</button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
                ${rosHtml}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');

      bodyHtml = cardsHtml
        ? `<div class="accordion-list">${cardsHtml}</div>`
        : `<div class="card"><div class="empty-state"><strong>Không tìm thấy công việc phù hợp.</strong>Hãy thử xóa bộ lọc hoặc từ khóa tìm kiếm.</div></div>`;
    }

    document.getElementById('panel-phases').innerHTML = `
      <div class="card mb-16">
        <div class="card-header">
          <div>
            <h2>Danh sách Công việc</h2>
            <div class="card-header-sub">Hoàn thành ${doneTasks}/${totalTasks} đầu việc · ${canReorder ? 'Kéo thả ⋮⋮ hoặc dùng nút ↑/↓ để sắp xếp thứ tự' : 'Bấm từng giai đoạn để mở chi tiết'}</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;" class="no-print">
            <div class="segmented">
              <button class="${ui.tasksView === 'accordion' ? 'active' : ''}" data-tasks-view="accordion">Theo giai đoạn</button>
              <button class="${ui.tasksView === 'roadmap' ? 'active' : ''}" data-tasks-view="roadmap">Trục tháng</button>
            </div>
            <button class="btn btn-gold btn-sm" id="btn-add-task-main">+ Thêm việc</button>
          </div>
        </div>
        ${ui.tasksView === 'accordion' ? `
          <div class="card-pad" style="padding-top:12px;padding-bottom:12px;">
            <div class="toolbar no-print" style="margin-bottom:0;">
              <input type="search" class="input search-input" id="task-search" placeholder="Tìm công việc..." value="${esc(f.search)}" />
              <div class="phase-filter-pills">
                <button class="btn btn-xs ${f.status === 'all' ? 'btn-primary' : 'btn-outline'}" data-task-filter="all">Tất cả</button>
                <button class="btn btn-xs ${f.status === 'open' ? 'btn-primary' : 'btn-outline'}" data-task-filter="open">Chưa xong</button>
                <button class="btn btn-xs ${f.status === 'critical' ? 'btn-bride' : 'btn-outline'}" data-task-filter="critical">Bắt buộc</button>
                <button class="btn btn-xs ${f.status === 'done' ? 'btn-primary' : 'btn-outline'}" data-task-filter="done">Đã xong</button>
              </div>
              <select class="select" id="task-owner">
                <option value="all">Mọi người phụ trách</option>
                ${Data.OWNERS.map((o) => `<option value="${o}" ${f.owner === o ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
              <select class="select" id="task-sort" title="Kiểu sắp xếp công việc">
                <option value="custom" ${ui.taskSort === 'custom' ? 'selected' : ''}>Thứ tự tùy chỉnh (kéo thả)</option>
                <option value="dueDate" ${ui.taskSort === 'dueDate' ? 'selected' : ''}>Sắp xếp theo hạn chót</option>
              </select>
            </div>
          </div>
        ` : ''}
      </div>
      ${bodyHtml}
    `;
  }

  // ========================================================================
  // TAB 4: GUESTS & TABLE SEATING
  // ========================================================================
  function renderGuests() {
    const state = Store.getState();
    const s = state.settings;
    const guests = state.guests;
    const { dupMap, groups: dupGroups } = Alerts.detectDuplicateGuests(guests);
    const f = ui.guestFilter;

    const brideCount = guests.filter((g) => g.side === 'Cô dâu').length;
    const groomCount = guests.filter((g) => g.side === 'Chú rể').length;
    const head04 = Alerts.calcGuestHeadcount(guests, '04/09');
    const head12 = Alerts.calcGuestHeadcount(guests, '12/09');
    const perTable = Number(s.guestsPerTable) || 10;
    const tables04 = Math.ceil(head04 / perTable);
    const tables12 = Math.ceil(head12 / perTable);
    const backup12 = Math.max(1, Math.ceil(tables12 * 0.1));

    let list = guests.slice();
    if (f.side !== 'all') list = list.filter((g) => g.side === f.side);
    if (f.event !== 'all') {
      list = list.filter((g) => f.event === '04/09' ? (g.events === '4/9 Nhà gái' || g.events === 'Cả 2') : (g.events === '12/9 Thiên Ân' || g.events === 'Cả 2'));
    }
    if (f.rsvp !== 'all') list = list.filter((g) => g.rsvp === f.rsvp);
    if (f.onlyDup) list = list.filter((g) => Boolean(dupMap[g.id]));
    if (f.search.trim()) {
      const q = f.search.trim().toLowerCase();
      list = list.filter((g) => g.name.toLowerCase().includes(q) || (g.group || '').toLowerCase().includes(q) || (g.note || '').toLowerCase().includes(q));
    }

    document.getElementById('panel-guests').innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Tổng khách trong list</div>
          <div class="kpi-value">${guests.length}</div>
          <div class="kpi-sub">Cô dâu: ${brideCount} · Chú rể: ${groomCount}</div>
        </div>
        <div class="kpi-card bride">
          <div class="kpi-label">Dự tiệc 04/09 (Sân lúa)</div>
          <div class="kpi-value">${head04} <span style="font-size:14px;color:var(--muted)">chỗ</span></div>
          <div class="kpi-sub">~${tables04} bàn (${perTable} người/bàn) · Dự trù: ${s.plannedTablesNhaGai}</div>
        </div>
        <div class="kpi-card groom">
          <div class="kpi-label">Dự tiệc 12/09 (Thiên Ân)</div>
          <div class="kpi-value">${head12} <span style="font-size:14px;color:var(--muted)">chỗ</span></div>
          <div class="kpi-sub">~${tables12} bàn + ${backup12} dự phòng · Dự trù: ${s.plannedTablesThienAn}</div>
        </div>
        <div class="kpi-card danger">
          <div class="kpi-label">Nhóm trùng tên</div>
          <div class="kpi-value">${dupGroups.length}</div>
          <div class="kpi-sub">${dupGroups.filter((g) => g.sameSide).length} cùng bên · ${dupGroups.filter((g) => g.crossSide).length} khác bên</div>
        </div>
      </div>

      ${dupGroups.length > 0 ? `
        <div class="phase-tip mb-16">
          <strong>Lưu ý kiểm tra trùng tên (tự động phát hiện):</strong>
          ${dupGroups.map((g) => `<span class="pill ${g.sameSide ? 'pill-critical' : 'pill-warning'}" style="margin:2px 4px 2px 0;">${esc(g.list.map((x) => x.name).join(' / '))} (${esc(g.groupsText)})</span>`).join('')}
        </div>
      ` : ''}

      <div class="card">
        <div class="card-header">
          <div>
            <h2>Danh sách Khách mời &amp; Xếp bàn</h2>
            <div class="card-header-sub">Đã import sẵn 74 khách từ danh_sach_khach_moi.html · Đang lọc: ${list.length} khách</div>
          </div>
          <button class="btn btn-gold btn-sm no-print" id="btn-add-guest">+ Thêm khách mời</button>
        </div>
        <div class="card-pad" style="padding-bottom:8px;">
          <div class="toolbar no-print">
            <input type="search" class="input search-input" id="g-search" placeholder="Tìm tên khách, nhóm..." value="${esc(f.search)}" />
            <select class="select" id="g-side">
              <option value="all">Cả 2 bên</option>
              <option value="Cô dâu" ${f.side === 'Cô dâu' ? 'selected' : ''}>Cô dâu</option>
              <option value="Chú rể" ${f.side === 'Chú rể' ? 'selected' : ''}>Chú rể</option>
            </select>
            <select class="select" id="g-event">
              <option value="all">Tất cả tiệc</option>
              <option value="04/09" ${f.event === '04/09' ? 'selected' : ''}>Dự tiệc 04/09</option>
              <option value="12/09" ${f.event === '12/09' ? 'selected' : ''}>Dự tiệc 12/09</option>
            </select>
            <select class="select" id="g-rsvp">
              <option value="all">Mọi RSVP</option>
              <option value="Chưa mời" ${f.rsvp === 'Chưa mời' ? 'selected' : ''}>Chưa mời</option>
              <option value="Đã mời" ${f.rsvp === 'Đã mời' ? 'selected' : ''}>Đã mời</option>
              <option value="Xác nhận đi" ${f.rsvp === 'Xác nhận đi' ? 'selected' : ''}>Xác nhận đi</option>
              <option value="Không đi" ${f.rsvp === 'Không đi' ? 'selected' : ''}>Không đi</option>
            </select>
            <label class="form-check"><input type="checkbox" id="g-dup" ${f.onlyDup ? 'checked' : ''} /> Chỉ khách trùng tên</label>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th class="text-center" style="width:42px">#</th>
                <th>Tên khách mời</th>
                <th>Bên / Nhóm</th>
                <th>Dự tiệc</th>
                <th>RSVP</th>
                <th class="text-center">+1</th>
                <th class="text-center">Số bàn</th>
                <th class="text-center">Chay</th>
                <th class="text-right no-print">Sửa</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((g, idx) => {
                const dup = dupMap[g.id];
                return `
                  <tr>
                    <td class="text-center" style="color:var(--muted);">${idx + 1}</td>
                    <td>
                      <strong>${esc(g.name)}</strong>
                      ${dup ? `<span class="pill ${dup.sameSide ? 'pill-critical' : 'pill-warning'}" style="margin-left:6px;">${esc(dup.label)}</span>` : ''}
                      ${g.note ? `<div style="font-size:11.5px;color:var(--muted);">${esc(g.note)}</div>` : ''}
                    </td>
                    <td class="nowrap">
                      <span class="pill ${g.side === 'Cô dâu' ? 'pill-bride' : 'pill-groom'}">${esc(g.side)}</span>
                      <span style="font-size:12px;color:var(--muted);margin-left:4px;">${esc(g.group)}</span>
                    </td>
                    <td class="nowrap">
                      <select class="select" style="padding:3px 6px;font-size:12px;" data-guest-inline="${g.id}" data-field="events">
                        <option value="4/9 Nhà gái" ${g.events === '4/9 Nhà gái' ? 'selected' : ''}>4/9 Nhà gái</option>
                        <option value="12/9 Thiên Ân" ${g.events === '12/9 Thiên Ân' ? 'selected' : ''}>12/9 Thiên Ân</option>
                        <option value="Cả 2" ${g.events === 'Cả 2' ? 'selected' : ''}>Cả 2</option>
                      </select>
                    </td>
                    <td class="nowrap">
                      <select class="select" style="padding:3px 6px;font-size:12px;" data-guest-inline="${g.id}" data-field="rsvp">
                        <option value="Chưa mời" ${g.rsvp === 'Chưa mời' ? 'selected' : ''}>Chưa mời</option>
                        <option value="Đã mời" ${g.rsvp === 'Đã mời' ? 'selected' : ''}>Đã mời</option>
                        <option value="Xác nhận đi" ${g.rsvp === 'Xác nhận đi' ? 'selected' : ''}>Xác nhận đi</option>
                        <option value="Không đi" ${g.rsvp === 'Không đi' ? 'selected' : ''}>Không đi</option>
                      </select>
                    </td>
                    <td class="text-center">${Number(g.plusOne) || 0}</td>
                    <td class="text-center">
                      <input type="text" class="input table-num-input" value="${esc(g.table || '')}" placeholder="—" data-guest-table="${g.id}" />
                    </td>
                    <td class="text-center">
                      <input type="checkbox" ${g.vegetarian ? 'checked' : ''} data-guest-veg="${g.id}" />
                    </td>
                    <td class="text-right nowrap no-print">
                      <button class="btn btn-outline btn-xs" data-guest-edit="${g.id}">Sửa</button>
                      <button class="btn btn-danger-outline btn-xs" data-guest-del="${g.id}">Xóa</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // TAB 5: BUDGET & DEPOSITS
  // ========================================================================
  function renderBudget() {
    const state = Store.getState();
    const target = Number(state.settings.targetBudget) || 0;
    const totalEst = state.budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
    const totalAct = state.budget.reduce((s, b) => s + (Number(b.actual) || 0), 0);
    const totalPaid = state.budget.reduce((s, b) => s + (Number(b.paid) || 0), 0);
    const totalEffective = state.budget.reduce((s, b) => s + ((Number(b.actual) || 0) > 0 ? Number(b.actual) : Number(b.estimated)), 0);
    const totalRemain = totalEffective - totalPaid;
    const diffTarget = target - totalEffective;
    const pctPaid = totalEffective > 0 ? Math.min(100, Math.round((totalPaid / totalEffective) * 100)) : 0;

    document.getElementById('panel-budget').innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Ngân sách mục tiêu</div>
          <div class="kpi-value" style="font-size:21px;">${formatMoney(target)}</div>
          <div class="kpi-sub">Chỉnh sửa trong nút Cài đặt</div>
        </div>
        <div class="kpi-card ${diffTarget < 0 ? 'danger' : 'groom'}">
          <div class="kpi-label">Tổng dự kiến / thực tế</div>
          <div class="kpi-value" style="font-size:21px;">${formatMoney(totalEffective)}</div>
          <div class="kpi-sub">${diffTarget < 0 ? `Vượt ${formatMoney(Math.abs(diffTarget))}` : `Còn dư ${formatMoney(diffTarget)}`}</div>
        </div>
        <div class="kpi-card success">
          <div class="kpi-label">Đã thanh toán / Đặt cọc</div>
          <div class="kpi-value" style="font-size:21px;">${formatMoney(totalPaid)}</div>
          <div class="kpi-sub">Đạt ${pctPaid}% tổng chi dự kiến</div>
        </div>
        <div class="kpi-card bride">
          <div class="kpi-label">Còn phải trả</div>
          <div class="kpi-value" style="font-size:21px;">${formatMoney(Math.max(0, totalRemain))}</div>
          <div class="kpi-sub">Bao gồm các đợt thanh toán cuối</div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2>Bảng Dự toán Ngân sách &amp; Đặt cọc</h2>
            <div class="card-header-sub">Nhấn "Sửa" để cập nhật báo giá thực tế, tiền đã cọc và hạn thanh toán</div>
          </div>
          <button class="btn btn-gold btn-sm no-print" id="btn-add-budget">+ Thêm hạng mục</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Hạng mục chi tiêu</th>
                <th class="text-right">Dự toán</th>
                <th class="text-right">Thực tế / Báo giá</th>
                <th class="text-right">Đã đặt cọc / Trả</th>
                <th class="text-right">Còn phải trả</th>
                <th class="text-center">Hạn TT</th>
                <th class="text-right no-print">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              ${state.budget.map((b) => {
                const eff = (Number(b.actual) || 0) > 0 ? Number(b.actual) : Number(b.estimated);
                const rem = eff - (Number(b.paid) || 0);
                const over = (Number(b.actual) || 0) > (Number(b.estimated) || 0) && (Number(b.estimated) || 0) > 0;
                return `
                  <tr class="${over ? 'row-danger' : ''}">
                    <td>
                      <strong>${esc(b.category)}</strong>
                      ${b.note ? `<div style="font-size:12px;color:var(--muted);">${esc(b.note)}</div>` : ''}
                    </td>
                    <td class="text-right nowrap">${formatMoney(b.estimated)}</td>
                    <td class="text-right nowrap">${(Number(b.actual) || 0) > 0 ? `<strong>${formatMoney(b.actual)}</strong>` : '<span style="color:var(--muted);">—</span>'}</td>
                    <td class="text-right nowrap" style="color:var(--success);font-weight:600;">${formatMoney(b.paid)}</td>
                    <td class="text-right nowrap" style="font-weight:600;">${formatMoney(Math.max(0, rem))}</td>
                    <td class="text-center nowrap">${formatDateVN(b.dueDate)}</td>
                    <td class="text-right nowrap no-print">
                      <button class="btn btn-outline btn-xs" data-budget-edit="${b.id}">Sửa</button>
                      <button class="btn btn-danger-outline btn-xs" data-budget-del="${b.id}">Xóa</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
            <tfoot>
              <tr>
                <td>TỔNG CỘNG</td>
                <td class="text-right nowrap">${formatMoney(totalEst)}</td>
                <td class="text-right nowrap">${formatMoney(totalAct)}</td>
                <td class="text-right nowrap">${formatMoney(totalPaid)}</td>
                <td class="text-right nowrap">${formatMoney(Math.max(0, totalRemain))}</td>
                <td colspan="2"></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // TAB 6: VENUES, THIÊN ÂN CONTRACT (22) & VENDORS
  // ========================================================================
  function renderVenues() {
    const state = Store.getState();
    const cDone = state.contractChecklist.filter((c) => c.checked).length;

    let inner = '';
    if (ui.activeVenueSub === 'contract') {
      const sections = [];
      state.contractChecklist.forEach((c) => {
        let sec = sections.find((x) => x.name === c.section);
        if (!sec) { sec = { name: c.section, items: [] }; sections.push(sec); }
        sec.items.push(c);
      });

      inner = `
        <div class="phase-tip">
          <strong>Nguồn:</strong> Import đầy đủ 22 hạng mục từ <em>Tong_Hop_Luu_Y_Chot_Hop_Dong_Nha_Hang_Cuoi.docx</em>. Đã chốt <strong>${cDone}/${state.contractChecklist.length}</strong> câu hỏi với Thiên Ân Palace.
        </div>
        ${sections.map((sec) => {
          const sd = sec.items.filter((i) => i.checked).length;
          return `
            <div class="contract-group">
              <div class="contract-group-head">
                <span>${esc(sec.name)}</span>
                <span>${sd}/${sec.items.length}</span>
              </div>
              ${sec.items.map((c) => `
                <div class="contract-row ${c.checked ? 'done' : ''}">
                  <input type="checkbox" class="task-check" data-contract-toggle="${c.id}" ${c.checked ? 'checked' : ''} />
                  <div class="contract-q">
                    <strong>${esc(c.item)}</strong>
                    <span style="color:var(--muted);">${esc(c.detail)}</span>
                  </div>
                  <input type="text" class="contract-answer" placeholder="Câu trả lời của Thiên Ân / Ghi chú..." value="${esc(c.answer || '')}" data-contract-answer="${c.id}" />
                </div>
              `).join('')}
            </div>
          `;
        }).join('')}
      `;
    } else if (ui.activeVenueSub === 'vendors') {
      const totalPrice = state.vendors.reduce((s, v) => s + (Number(v.price) || 0), 0);
      const totalDep = state.vendors.reduce((s, v) => s + (Number(v.deposit) || 0), 0);
      inner = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2>Quản lý Nhà cung cấp (Vendors)</h2>
              <div class="card-header-sub">Tổng báo giá: ${formatMoney(totalPrice)} · Đã đặt cọc: ${formatMoney(totalDep)}</div>
            </div>
            <button class="btn btn-gold btn-sm no-print" id="btn-add-vendor">+ Thêm vendor</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Hạng mục / Vai trò</th>
                  <th>Tên nhà cung cấp</th>
                  <th>SĐT liên hệ</th>
                  <th class="text-right">Báo giá</th>
                  <th class="text-right">Đã cọc</th>
                  <th>Trạng thái</th>
                  <th class="text-right no-print">Sửa</th>
                </tr>
              </thead>
              <tbody>
                ${state.vendors.map((v) => `
                  <tr>
                    <td>
                      <strong>${esc(v.role)}</strong>
                      ${v.critical ? '<span class="pill pill-critical" style="margin-left:5px;">Thiết yếu</span>' : ''}
                      ${v.note ? `<div style="font-size:11.5px;color:var(--muted);">${esc(v.note)}</div>` : ''}
                    </td>
                    <td>${esc(v.name)}</td>
                    <td class="nowrap">${esc(v.phone || '—')}</td>
                    <td class="text-right nowrap">${(Number(v.price) || 0) > 0 ? formatMoney(v.price) : '—'}</td>
                    <td class="text-right nowrap">${(Number(v.deposit) || 0) > 0 ? formatMoney(v.deposit) : '—'}</td>
                    <td class="nowrap">${vendorStatusLabel(v.status)}</td>
                    <td class="text-right nowrap no-print">
                      <button class="btn btn-outline btn-xs" data-vendor-edit="${v.id}">Sửa</button>
                      <button class="btn btn-danger-outline btn-xs" data-vendor-del="${v.id}">Xóa</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      inner = `
        <div class="card">
          <div class="card-header">
            <div>
              <h2>Bảng tham khảo 12 Nhà hàng Tiệc cưới Biên Hòa</h2>
              <div class="card-header-sub">Dữ liệu import từ Nha_Hang_Tiec_Cuoi_Bien_Hoa.xlsx (đánh dấu Thiên Ân Palace là lựa chọn chính)</div>
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Nhà hàng</th>
                  <th>Khu vực</th>
                  <th>Địa chỉ &amp; Liên hệ</th>
                  <th>Sức chứa</th>
                  <th>Giá bàn tham khảo</th>
                  <th>Ghi chú</th>
                </tr>
              </thead>
              <tbody>
                ${Data.VENUES_BIEN_HOA.map((v) => `
                  <tr class="${v.selected ? 'row-highlight' : ''}">
                    <td class="nowrap">
                      <strong>${esc(v.name)}</strong>
                      ${v.selected ? '<div><span class="pill pill-success">✓ Đã chọn</span></div>' : ''}
                      ${v.web ? `<div style="font-size:11.5px;margin-top:2px;"><a href="${esc(v.web)}" target="_blank" rel="noopener">Website ↗</a></div>` : ''}
                    </td>
                    <td class="nowrap">${esc(v.area)}</td>
                    <td><div>${esc(v.address)}</div><div style="font-size:12px;color:var(--groom);font-weight:600;">${esc(v.phone)}</div></td>
                    <td>${esc(v.capacity)}</td>
                    <td>${esc(v.price)}</td>
                    <td>${esc(v.note)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    document.getElementById('panel-venues').innerHTML = `
      <div class="sub-nav no-print">
        <button class="sub-tab ${ui.activeVenueSub === 'contract' ? 'active' : ''}" data-venue-sub="contract">Checklist Hợp đồng Thiên Ân (${cDone}/${state.contractChecklist.length})</button>
        <button class="sub-tab ${ui.activeVenueSub === 'vendors' ? 'active' : ''}" data-venue-sub="vendors">Quản lý Nhà cung cấp (${state.vendors.length})</button>
        <button class="sub-tab ${ui.activeVenueSub === 'venues-list' ? 'active' : ''}" data-venue-sub="venues-list">Tham khảo 12 Nhà hàng Biên Hòa</button>
      </div>
      ${inner}
    `;
  }

  // ========================================================================
  // TAB 7: PHOTOS & DOCUMENTS (Khu vực lưu trữ ảnh, biên nhận, hợp đồng)
  // ========================================================================
  function getFilteredPhotos(state) {
    const all = Array.isArray(state.photos) ? state.photos : [];
    const f = ui.photoFilter;
    let list = all.slice();
    if (f.category !== 'all') list = list.filter((p) => p.category === f.category);
    if (f.source === 'linked') list = list.filter((p) => Boolean(p.taskId));
    else if (f.source === 'standalone') list = list.filter((p) => !p.taskId);
    if (f.search.trim()) {
      const q = f.search.trim().toLowerCase();
      const taskMap = new Map(state.tasks.map((t) => [t.id, t]));
      list = list.filter((p) => {
        const task = p.taskId ? taskMap.get(p.taskId) : null;
        return (
          (p.title || '').toLowerCase().includes(q) ||
          (p.note || '').toLowerCase().includes(q) ||
          (task && task.title.toLowerCase().includes(q))
        );
      });
    }
    return list;
  }

  function renderPhotos() {
    const panel = document.getElementById('panel-photos');
    if (!panel) return;
    const state = Store.getState();
    const allPhotos = Array.isArray(state.photos) ? state.photos : [];
    const filtered = getFilteredPhotos(state);
    const taskMap = new Map(state.tasks.map((t) => [t.id, t]));
    const f = ui.photoFilter;
    const driveReady = Media && typeof Media.isConfigured === 'function' ? Media.isConfigured(state.settings) : false;

    const linkedCount = allPhotos.filter((p) => Boolean(p.taskId)).length;
    const totalKB = allPhotos.reduce((sum, p) => sum + (Number(p.sizeKB) || 0), 0);

    panel.innerHTML = `
      <div class="card mb-16">
        <div class="card-header">
          <div>
            <h2>Ảnh &amp; Giấy tờ</h2>
            <div class="card-header-sub">${allPhotos.length} file · ${linkedCount} gắn công việc · Lưu file gốc không nén trên Google Drive${totalKB ? ` (~${formatFileSize(totalKB)})` : ''}</div>
          </div>
          <button class="btn btn-gold btn-sm no-print" id="btn-upload-photo">+ Tải file lên</button>
        </div>
        <div class="card-pad">
          ${!driveReady ? `
            <div class="drive-setup-banner mb-12">
              <div>
                <strong>Chưa kết nối Google Drive (Apps Script)</strong>
                <div style="font-size:12px;margin-top:2px;">Dán URL Web app từ <code>google-apps-script.gs</code> vào nút <strong>Cài đặt</strong> (hoặc <code>js/firebase-config.js</code>) để tải file gốc không nén lên Drive.</div>
              </div>
              <button type="button" class="btn btn-outline btn-xs no-print" id="btn-open-drive-settings">Mở Cài đặt</button>
            </div>
          ` : ''}
          <label class="photo-dropzone no-print" id="photo-dropzone">
            <input type="file" id="photo-dropzone-input" accept="image/*,.pdf" multiple hidden />
            <div class="photo-dropzone-title">Kéo thả ảnh / PDF vào đây hoặc nhấn để chọn file</div>
            <div class="photo-dropzone-sub">Biên nhận cọc, hợp đồng PDF, ảnh mẫu trang trí, trang phục... Lưu 100% file gốc lên Google Drive</div>
          </label>
          <div class="toolbar no-print mt-12" style="margin-bottom:0;">
            <input type="search" class="input search-input" id="photo-search" placeholder="Tìm theo tên file, ghi chú, công việc..." value="${esc(f.search)}" />
            <div class="phase-filter-pills">
              <button class="btn btn-xs ${f.category === 'all' ? 'btn-primary' : 'btn-outline'}" data-photo-cat="all">Tất cả</button>
              ${(Data.PHOTO_CATEGORIES || []).map((c) => `
                <button class="btn btn-xs ${f.category === c.id ? 'btn-primary' : 'btn-outline'}" data-photo-cat="${c.id}">${esc(c.label)}</button>
              `).join('')}
            </div>
            <select class="select" id="photo-source">
              <option value="all" ${f.source === 'all' ? 'selected' : ''}>Tất cả nguồn</option>
              <option value="linked" ${f.source === 'linked' ? 'selected' : ''}>Có gắn công việc</option>
              <option value="standalone" ${f.source === 'standalone' ? 'selected' : ''}>Lưu riêng (không gắn)</option>
            </select>
          </div>
        </div>
      </div>

      ${allPhotos.length === 0 ? `
        <div class="card">
          <div class="empty-state">
            <strong>Chưa có ảnh hoặc giấy tờ nào</strong>
            Hãy tải lên biên nhận đặt cọc (ví dụ Thiên Ân Palace), hợp đồng PDF, ảnh ý tưởng decor hoặc đính kèm trực tiếp trong từng công việc.
            <div style="margin-top:12px;">
              <button class="btn btn-gold btn-sm" id="btn-upload-photo-empty">+ Tải file đầu tiên</button>
            </div>
          </div>
        </div>
      ` : filtered.length === 0 ? `
        <div class="card">
          <div class="empty-state"><strong>Không tìm thấy file phù hợp bộ lọc.</strong>Hãy thử đổi từ khóa hoặc chọn danh mục "Tất cả".</div>
        </div>
      ` : `
        <div class="photo-grid">
          ${filtered.map((p, idx) => {
            const cat = getPhotoCategory(p.category);
            const task = p.taskId ? taskMap.get(p.taskId) : null;
            const isImg = isPhotoItemImage(p);
            const thumb = Media ? Media.getThumbUrl(p) : '';
            const viewUrl = Media ? Media.getViewUrl(p) : '';
            return `
              <div class="photo-card">
                ${isImg && thumb ? `
                  <button type="button" class="photo-card-img-wrap" data-lightbox-gallery="${idx}" title="Xem lớn">
                    <img class="photo-card-img loaded" src="${esc(thumb)}" referrerpolicy="no-referrer" loading="lazy" alt="${esc(p.title)}" />
                  </button>
                ` : `
                  <a class="photo-card-img-wrap file-card-preview" href="${esc(viewUrl || '#')}" target="_blank" rel="noopener" title="Mở trên Google Drive">
                    <span class="file-card-icon">📄</span>
                    <span class="file-card-ext">${esc((p.fileName || p.title || 'PDF').split('.').pop().toUpperCase().slice(0, 6))}</span>
                  </a>
                `}
                <div class="photo-card-body">
                  <div class="photo-card-meta">
                    <span class="pill ${cat.pill}">${esc(cat.label)}</span>
                    <span>${formatDateTimeVN(p.createdAt)}${p.sizeKB ? ` · ${formatFileSize(p.sizeKB)}` : ''}</span>
                  </div>
                  <div class="photo-card-title">${esc(p.title)}</div>
                  ${p.note ? `<div class="photo-card-note">${esc(p.note)}</div>` : ''}
                  ${task ? `
                    <button type="button" class="photo-task-link" data-jump-phase="${esc(task.phaseId)}" title="Đi tới công việc">
                      📌 ${esc(task.title)}
                    </button>
                  ` : ''}
                  <div class="photo-card-actions no-print">
                    ${isImg ? `
                      <button type="button" class="btn btn-outline btn-xs" data-lightbox-gallery="${idx}">Xem</button>
                    ` : `
                      <a class="btn btn-outline btn-xs" href="${esc(viewUrl || '#')}" target="_blank" rel="noopener">Mở</a>
                    `}
                    ${viewUrl ? `<a class="btn btn-outline btn-xs" href="${esc(viewUrl)}" target="_blank" rel="noopener" title="Mở file gốc trên Google Drive">Drive ↗</a>` : ''}
                    <button type="button" class="btn btn-outline btn-xs" data-photo-edit="${esc(p.id)}">Sửa</button>
                    <button type="button" class="btn btn-danger-outline btn-xs" data-photo-del="${esc(p.id)}">Xóa</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  // ========================================================================
  // MODAL HELPERS
  // ========================================================================
  function openModal(title, bodyHtml, footerHtml, onMount) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
    if (onMount) onMount();
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  function buildTaskOptionsHtml(state, selectedTaskId) {
    const orderedPhases = getOrderedPhases(state);
    return `
      <option value="">— Không gắn công việc (lưu khu vực riêng) —</option>
      ${orderedPhases.map((p) => {
        const pTasks = state.tasks.filter((t) => t.phaseId === p.id);
        if (!pTasks.length) return '';
        return `
          <optgroup label="${esc(p.shortTitle)}">
            ${pTasks.map((t) => `<option value="${esc(t.id)}" ${selectedTaskId === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}
          </optgroup>
        `;
      }).join('')}
    `;
  }

  async function saveUploadedFiles(files, opts = {}) {
    if (!Media || !files || !files.length) return { count: 0 };
    const settings = Store.getState().settings;
    let count = 0;
    for (let i = 0; i < files.length; i += 1) {
      const file = files[i];
      if (!isUploadableFile(file)) continue;
      const uploaded = await Media.uploadToDrive(file, settings);
      const baseTitle = files.length === 1 && opts.title
        ? opts.title
        : (opts.title && files.length > 1 ? `${opts.title} (${i + 1})` : stripFileExt(file.name));
      Store.addPhoto({
        title: baseTitle,
        category: opts.category || 'bien-nhan',
        taskId: opts.taskId || null,
        note: opts.note || '',
        sizeKB: uploaded.sizeKB,
        driveFileId: uploaded.driveFileId,
        fileName: uploaded.fileName,
        mimeType: uploaded.mimeType,
        webViewLink: uploaded.webViewLink,
        thumbUrl: uploaded.thumbUrl,
        fullUrl: uploaded.fullUrl,
        downloadUrl: uploaded.downloadUrl
      });
      count += 1;
    }
    return { count };
  }

  function renderLocalFilePreview(file) {
    if (file.type && file.type.startsWith('image/')) {
      return `<img src="${URL.createObjectURL(file)}" alt="${esc(file.name)}" />`;
    }
    return `<div class="file-badge-tile" title="${esc(file.name)}">📄<span>PDF</span></div>`;
  }

  function openPhotoUploadModal(defaultTaskId = null, preselectedFiles = null) {
    const state = Store.getState();
    let chosenFiles = preselectedFiles ? Array.from(preselectedFiles).filter(isUploadableFile) : [];

    openModal(
      'Tải ảnh / giấy tờ lên Google Drive',
      `
        <div class="form-grid">
          <div class="form-field full">
            <label>Chọn file gốc (ảnh hoặc PDF, không nén) *</label>
            <div class="upload-picker-row">
              <label class="btn btn-outline btn-sm file-btn">
                📎 Chọn file từ máy / điện thoại
                <input type="file" id="mp-files" accept="image/*,.pdf" multiple hidden />
              </label>
              <span class="upload-count" id="mp-file-count">${chosenFiles.length ? `Đã chọn ${chosenFiles.length} file` : 'Chưa chọn file nào'}</span>
            </div>
            <div class="modal-photo-list mt-8" id="mp-preview"></div>
          </div>
          <div class="form-field">
            <label>Tiêu đề (để trống sẽ lấy tên file)</label>
            <input id="mp-title" class="input" placeholder="VD: Biên nhận cọc Thiên Ân đợt 1" value="${chosenFiles.length === 1 ? esc(stripFileExt(chosenFiles[0].name)) : ''}" />
          </div>
          <div class="form-field">
            <label>Danh mục</label>
            <select id="mp-cat" class="select">
              ${(Data.PHOTO_CATEGORIES || []).map((c) => `<option value="${c.id}" ${c.id === 'bien-nhan' ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field full">
            <label>Gắn vào công việc (tùy chọn)</label>
            <select id="mp-task" class="select">
              ${buildTaskOptionsHtml(state, defaultTaskId)}
            </select>
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="mp-note" class="textarea" placeholder="VD: Đã cọc 5.000.000đ ngày 29/12/2026..."></textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">Tải lên Drive</button>
      `,
      () => {
        const previewEl = document.getElementById('mp-preview');
        const countEl = document.getElementById('mp-file-count');
        const titleEl = document.getElementById('mp-title');
        const saveBtn = document.getElementById('m-save');

        function renderPreviews() {
          countEl.textContent = chosenFiles.length ? `Đã chọn ${chosenFiles.length} file` : 'Chưa chọn file nào';
          previewEl.innerHTML = chosenFiles.map((file, i) => `
            <div class="modal-photo-item">
              ${renderLocalFilePreview(file)}
              <button type="button" class="modal-photo-remove" data-rm-file="${i}" title="Bỏ file này">×</button>
            </div>
          `).join('');
        }
        renderPreviews();

        previewEl.addEventListener('click', (e) => {
          const rm = e.target.closest('[data-rm-file]');
          if (!rm) return;
          chosenFiles.splice(Number(rm.dataset.rmFile), 1);
          renderPreviews();
        });

        document.getElementById('mp-files').addEventListener('change', (e) => {
          const added = Array.from(e.target.files || []).filter(isUploadableFile);
          if (added.length) {
            chosenFiles = chosenFiles.concat(added);
            if (chosenFiles.length === 1 && !titleEl.value.trim()) {
              titleEl.value = stripFileExt(chosenFiles[0].name);
            }
            renderPreviews();
          }
          e.target.value = '';
        });

        document.getElementById('m-cancel').onclick = closeModal;
        saveBtn.onclick = async () => {
          if (!chosenFiles.length) { alert('Vui lòng chọn ít nhất 1 file.'); return; }
          saveBtn.disabled = true;
          saveBtn.textContent = 'Đang tải file gốc lên Drive...';
          try {
            const res = await saveUploadedFiles(chosenFiles, {
              title: titleEl.value.trim(),
              category: document.getElementById('mp-cat').value,
              taskId: document.getElementById('mp-task').value || null,
              note: document.getElementById('mp-note').value.trim()
            });
            closeModal();
            toast(`Đã tải ${res.count} file gốc lên Google Drive!`);
          } catch (err) {
            toast(err && err.message ? err.message : 'Lỗi khi tải file lên Drive.', 'danger');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Tải lên Drive';
          }
        };
      }
    );
  }

  function openPhotoEditModal(photoId) {
    const state = Store.getState();
    const p = (state.photos || []).find((x) => x.id === photoId);
    if (!p) return;
    const isImg = isPhotoItemImage(p);
    const thumb = Media ? Media.getThumbUrl(p) : '';

    openModal(
      'Chỉnh sửa thông tin file',
      `
        <div class="form-grid">
          <div class="form-field full" style="display:flex;justify-content:center;">
            ${isImg && thumb
              ? `<img class="modal-edit-preview" src="${esc(thumb)}" referrerpolicy="no-referrer" alt="${esc(p.title)}" />`
              : `<div class="file-badge-tile" style="width:96px;height:96px;font-size:28px;">📄<span>PDF</span></div>`}
          </div>
          <div class="form-field">
            <label>Tiêu đề *</label>
            <input id="mpe-title" class="input" value="${esc(p.title)}" />
          </div>
          <div class="form-field">
            <label>Danh mục</label>
            <select id="mpe-cat" class="select">
              ${(Data.PHOTO_CATEGORIES || []).map((c) => `<option value="${c.id}" ${p.category === c.id ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field full">
            <label>Gắn vào công việc</label>
            <select id="mpe-task" class="select">
              ${buildTaskOptionsHtml(state, p.taskId)}
            </select>
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="mpe-note" class="textarea">${esc(p.note || '')}</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">Lưu thay đổi</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const title = document.getElementById('mpe-title').value.trim();
          if (!title) { alert('Vui lòng nhập tiêu đề.'); return; }
          Store.updatePhoto(p.id, {
            title,
            category: document.getElementById('mpe-cat').value,
            taskId: document.getElementById('mpe-task').value || null,
            note: document.getElementById('mpe-note').value.trim()
          });
          toast('Đã cập nhật thông tin file.');
          closeModal();
        };
      }
    );
  }

  function renderLightboxCurrent() {
    const backdrop = document.getElementById('lightbox-backdrop');
    const imgEl = document.getElementById('lightbox-img');
    const capEl = document.getElementById('lightbox-caption');
    const prevBtn = document.getElementById('lightbox-prev');
    const nextBtn = document.getElementById('lightbox-next');
    if (!backdrop || !imgEl || !capEl) return;

    const items = ui.lightbox.items || [];
    if (!items.length) {
      closeLightbox();
      return;
    }
    const idx = Math.max(0, Math.min(ui.lightbox.index, items.length - 1));
    ui.lightbox.index = idx;
    const item = items[idx];
    const state = Store.getState();
    const task = item.taskId ? state.tasks.find((t) => t.id === item.taskId) : null;
    const cat = getPhotoCategory(item.category);

    prevBtn.classList.toggle('hidden', items.length <= 1);
    nextBtn.classList.toggle('hidden', items.length <= 1);

    const fullUrl = Media ? Media.getFullUrl(item) : '';
    const fallbackUrl = Media ? Media.getFallbackFullUrl(item) : '';
    const viewUrl = Media ? Media.getViewUrl(item) : '';
    const downloadUrl = Media ? Media.getDownloadUrl(item) : '';

    imgEl.alt = item.title || '';
    imgEl.referrerPolicy = 'no-referrer';
    imgEl.onerror = () => {
      if (fallbackUrl && imgEl.src !== fallbackUrl) {
        imgEl.src = fallbackUrl;
      }
    };
    imgEl.src = fullUrl || fallbackUrl || '';

    capEl.innerHTML = `
      <div class="lb-title">${esc(item.title || 'Ảnh')}</div>
      <div class="lb-meta">
        <span class="pill ${cat.pill}">${esc(cat.label)}</span>
        <span>${formatDateTimeVN(item.createdAt)}${item.sizeKB ? ` · ${formatFileSize(item.sizeKB)}` : ''}</span>
        ${task ? `<span>· 📌 ${esc(task.title)}</span>` : ''}
        <span>· ${idx + 1}/${items.length}</span>
      </div>
      ${item.note ? `<div class="lb-note">${esc(item.note)}</div>` : ''}
      <div class="lb-actions">
        ${viewUrl ? `<a class="btn btn-outline btn-xs" href="${esc(viewUrl)}" target="_blank" rel="noopener">Mở trên Drive ↗</a>` : ''}
        ${downloadUrl ? `<a class="btn btn-outline btn-xs" href="${esc(downloadUrl)}" target="_blank" rel="noopener">↓ Tải file gốc</a>` : ''}
      </div>
    `;
  }

  function openLightbox(items, startIndex = 0) {
    if (!items || !items.length) return;
    ui.lightbox = { items: items.slice(), index: startIndex };
    document.getElementById('lightbox-backdrop').classList.remove('hidden');
    renderLightboxCurrent();
  }

  function closeLightbox() {
    const backdrop = document.getElementById('lightbox-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
  }

  function openTaskModal(taskId, defaultPhaseId) {
    const state = Store.getState();
    const t = taskId ? state.tasks.find((x) => x.id === taskId) : null;
    const isEdit = Boolean(t);
    const val = t || { phaseId: defaultPhaseId || 'p1', title: '', dueDate: '2027-06-01', owner: '2 Bên', status: 'todo', critical: false, note: '', tags: [] };
    const stagedFiles = [];

    openModal(
      isEdit ? 'Sửa công việc' : 'Thêm công việc mới',
      `
        <div class="form-grid">
          <div class="form-field full">
            <label>Tên công việc *</label>
            <input id="m-title" class="input" value="${esc(val.title)}" placeholder="VD: Đặt hoa cầm tay cô dâu..." />
          </div>
          <div class="form-field">
            <label>Giai đoạn</label>
            <select id="m-phase" class="select">
              ${getOrderedPhases(state).map((p) => `<option value="${p.id}" ${val.phaseId === p.id ? 'selected' : ''}>${esc(p.shortTitle)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Hạn chót</label>
            <input id="m-due" type="date" class="input" value="${esc(val.dueDate || '')}" />
          </div>
          <div class="form-field">
            <label>Người phụ trách</label>
            <select id="m-owner" class="select">
              ${Data.OWNERS.map((o) => `<option value="${o}" ${val.owner === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label>Trạng thái</label>
            <select id="m-status" class="select">
              <option value="todo" ${val.status === 'todo' ? 'selected' : ''}>Chưa làm</option>
              <option value="doing" ${val.status === 'doing' ? 'selected' : ''}>Đang làm</option>
              <option value="done" ${val.status === 'done' ? 'selected' : ''}>Đã xong</option>
            </select>
          </div>
          <div class="form-field full">
            <label class="form-check"><input id="m-critical" type="checkbox" ${val.critical ? 'checked' : ''} /> Đánh dấu là công việc Bắt buộc (ưu tiên cảnh báo)</label>
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="m-note" class="textarea">${esc(val.note || '')}</textarea>
          </div>
          <div class="form-field full">
            <label>Ảnh / PDF đính kèm (lưu file gốc lên Drive)</label>
            <div class="modal-photo-list" id="m-task-photos"></div>
            <div class="upload-picker-row mt-8">
              <label class="btn btn-outline btn-sm file-btn">
                📎 Thêm ảnh / PDF...
                <input type="file" id="m-task-files" accept="image/*,.pdf" multiple hidden />
              </label>
              <span class="upload-count" id="m-task-upload-status"></span>
            </div>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">${isEdit ? 'Lưu thay đổi' : 'Thêm công việc'}</button>
      `,
      () => {
        const listEl = document.getElementById('m-task-photos');
        const statusEl = document.getElementById('m-task-upload-status');

        function renderModalTaskPhotos() {
          const existing = isEdit ? getTaskPhotos(Store.getState(), t.id) : [];
          let imgIdx = 0;
          const existingHtml = existing.map((ph) => {
            const isImg = isPhotoItemImage(ph);
            const thumb = Media ? Media.getThumbUrl(ph) : '';
            const viewUrl = Media ? Media.getViewUrl(ph) : '';
            const curIdx = isImg && thumb ? imgIdx++ : -1;
            return `
              <div class="modal-photo-item">
                ${isImg && thumb
                  ? `<img src="${esc(thumb)}" referrerpolicy="no-referrer" data-modal-preview-idx="${curIdx}" alt="${esc(ph.title)}" title="${esc(ph.title)}" />`
                  : `<a class="file-badge-tile" href="${esc(viewUrl || '#')}" target="_blank" rel="noopener" title="${esc(ph.title)}">📄<span>PDF</span></a>`}
                <button type="button" class="modal-photo-remove" data-modal-del-photo="${esc(ph.id)}" title="Xóa file">×</button>
              </div>
            `;
          }).join('');
          const stagedHtml = stagedFiles.map((file, i) => `
            <div class="modal-photo-item">
              ${renderLocalFilePreview(file)}
              <button type="button" class="modal-photo-remove" data-modal-rm-staged="${i}" title="Bỏ file">×</button>
            </div>
          `).join('');
          listEl.innerHTML = existingHtml + stagedHtml || '<span class="muted-small">Chưa có file nào đính kèm.</span>';
        }
        renderModalTaskPhotos();

        listEl.addEventListener('click', (e) => {
          const del = e.target.closest('[data-modal-del-photo]');
          if (del) {
            if (confirm('Xóa file này?')) {
              Store.deletePhoto(del.dataset.modalDelPhoto);
              renderModalTaskPhotos();
            }
            return;
          }
          const rmStaged = e.target.closest('[data-modal-rm-staged]');
          if (rmStaged) {
            stagedFiles.splice(Number(rmStaged.dataset.modalRmStaged), 1);
            renderModalTaskPhotos();
            return;
          }
          const prev = e.target.closest('[data-modal-preview-idx]');
          if (prev && isEdit) {
            openLightbox(getTaskPhotos(Store.getState(), t.id).filter(isPhotoItemImage), Number(prev.dataset.modalPreviewIdx));
          }
        });

        document.getElementById('m-task-files').addEventListener('change', async (e) => {
          const added = Array.from(e.target.files || []).filter(isUploadableFile);
          e.target.value = '';
          if (!added.length) return;
          if (isEdit) {
            statusEl.textContent = 'Đang tải file gốc lên Drive...';
            try {
              const res = await saveUploadedFiles(added, { category: 'bien-nhan', taskId: t.id });
              statusEl.textContent = `Đã tải ${res.count} file lên Drive`;
              renderModalTaskPhotos();
              toast(`Đã thêm ${res.count} file gốc lên Google Drive.`);
            } catch (err) {
              statusEl.textContent = '';
              toast(err && err.message ? err.message : 'Lỗi tải file lên Drive.', 'danger');
            }
          } else {
            stagedFiles.push(...added);
            statusEl.textContent = `${stagedFiles.length} file sẽ tải lên Drive khi tạo việc`;
            renderModalTaskPhotos();
          }
        });

        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = async () => {
          const title = document.getElementById('m-title').value.trim();
          if (!title) { alert('Vui lòng nhập tên công việc.'); return; }
          const patch = {
            phaseId: document.getElementById('m-phase').value,
            title,
            dueDate: document.getElementById('m-due').value,
            owner: document.getElementById('m-owner').value,
            status: document.getElementById('m-status').value,
            critical: document.getElementById('m-critical').checked,
            note: document.getElementById('m-note').value.trim(),
            tags: val.tags || []
          };
          if (isEdit) {
            Store.updateTask(t.id, patch);
            toast('Đã cập nhật công việc.');
            closeModal();
          } else {
            const created = Store.addTask(patch);
            if (stagedFiles.length && created && created.id) {
              try {
                const res = await saveUploadedFiles(stagedFiles, { category: 'bien-nhan', taskId: created.id });
                toast(`Đã thêm công việc và tải ${res.count} file gốc lên Drive.`);
              } catch (err) {
                toast('Đã tạo việc nhưng lỗi tải file: ' + (err.message || ''), 'warning');
              }
            } else {
              toast('Đã thêm công việc mới.');
            }
            closeModal();
          }
        };
      }
    );
  }

  function openGuestModal(guestId) {
    const state = Store.getState();
    const g = guestId ? state.guests.find((x) => x.id === guestId) : null;
    const isEdit = Boolean(g);
    const val = g || { name: '', side: 'Cô dâu', group: 'Khách cô dâu', events: '12/9 Thiên Ân', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' };

    openModal(
      isEdit ? 'Sửa thông tin khách mời' : 'Thêm khách mời',
      `
        <div class="form-grid">
          <div class="form-field full">
            <label>Tên khách mời *</label>
            <input id="mg-name" class="input" value="${esc(val.name)}" placeholder="VD: Anh Minh (Công ty)" />
          </div>
          <div class="form-field">
            <label>Bên</label>
            <select id="mg-side" class="select">
              <option value="Cô dâu" ${val.side === 'Cô dâu' ? 'selected' : ''}>Cô dâu</option>
              <option value="Chú rể" ${val.side === 'Chú rể' ? 'selected' : ''}>Chú rể</option>
            </select>
          </div>
          <div class="form-field">
            <label>Nhóm</label>
            <input id="mg-group" class="input" value="${esc(val.group)}" placeholder="VD: Công ty, Bạn bè BH, Gia đình..." />
          </div>
          <div class="form-field">
            <label>Dự tiệc</label>
            <select id="mg-events" class="select">
              <option value="4/9 Nhà gái" ${val.events === '4/9 Nhà gái' ? 'selected' : ''}>4/9 Nhà gái</option>
              <option value="12/9 Thiên Ân" ${val.events === '12/9 Thiên Ân' ? 'selected' : ''}>12/9 Thiên Ân</option>
              <option value="Cả 2" ${val.events === 'Cả 2' ? 'selected' : ''}>Cả 2</option>
            </select>
          </div>
          <div class="form-field">
            <label>Trạng thái RSVP</label>
            <select id="mg-rsvp" class="select">
              <option value="Chưa mời" ${val.rsvp === 'Chưa mời' ? 'selected' : ''}>Chưa mời</option>
              <option value="Đã mời" ${val.rsvp === 'Đã mời' ? 'selected' : ''}>Đã mời</option>
              <option value="Xác nhận đi" ${val.rsvp === 'Xác nhận đi' ? 'selected' : ''}>Xác nhận đi</option>
              <option value="Không đi" ${val.rsvp === 'Không đi' ? 'selected' : ''}>Không đi</option>
            </select>
          </div>
          <div class="form-field">
            <label>Người đi kèm (+1)</label>
            <input id="mg-plus" type="number" min="0" max="10" class="input" value="${Number(val.plusOne) || 0}" />
          </div>
          <div class="form-field">
            <label>Số bàn</label>
            <input id="mg-table" class="input" value="${esc(val.table || '')}" placeholder="VD: 1, 2, VIP1" />
          </div>
          <div class="form-field full">
            <label class="form-check"><input id="mg-veg" type="checkbox" ${val.vegetarian ? 'checked' : ''} /> Khách ăn chay</label>
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="mg-note" class="textarea">${esc(val.note || '')}</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">${isEdit ? 'Lưu thay đổi' : 'Thêm khách'}</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const name = document.getElementById('mg-name').value.trim();
          if (!name) { alert('Vui lòng nhập tên khách mời.'); return; }
          const patch = {
            name,
            side: document.getElementById('mg-side').value,
            group: document.getElementById('mg-group').value.trim() || 'Khác',
            events: document.getElementById('mg-events').value,
            rsvp: document.getElementById('mg-rsvp').value,
            plusOne: Number(document.getElementById('mg-plus').value) || 0,
            table: document.getElementById('mg-table').value.trim(),
            vegetarian: document.getElementById('mg-veg').checked,
            note: document.getElementById('mg-note').value.trim()
          };
          if (isEdit) { Store.updateGuest(g.id, patch); toast('Đã cập nhật khách mời.'); }
          else { Store.addGuest(patch); toast('Đã thêm khách mời mới.'); }
          closeModal();
        };
      }
    );
  }

  function openBudgetModal(budgetId) {
    const state = Store.getState();
    const b = budgetId ? state.budget.find((x) => x.id === budgetId) : null;
    const isEdit = Boolean(b);
    const val = b || { category: '', estimated: 0, actual: 0, paid: 0, dueDate: '2027-09-01', note: '' };

    openModal(
      isEdit ? 'Sửa hạng mục ngân sách' : 'Thêm hạng mục ngân sách',
      `
        <div class="form-grid">
          <div class="form-field full">
            <label>Tên hạng mục *</label>
            <input id="mb-cat" class="input" value="${esc(val.category)}" />
          </div>
          <div class="form-field">
            <label>Dự toán (VNĐ)</label>
            <input id="mb-est" type="number" min="0" step="100000" class="input" value="${Number(val.estimated) || 0}" />
          </div>
          <div class="form-field">
            <label>Thực tế / Báo giá (VNĐ)</label>
            <input id="mb-act" type="number" min="0" step="100000" class="input" value="${Number(val.actual) || 0}" />
          </div>
          <div class="form-field">
            <label>Đã thanh toán / Đặt cọc (VNĐ)</label>
            <input id="mb-paid" type="number" min="0" step="100000" class="input" value="${Number(val.paid) || 0}" />
          </div>
          <div class="form-field">
            <label>Hạn thanh toán</label>
            <input id="mb-due" type="date" class="input" value="${esc(val.dueDate || '')}" />
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="mb-note" class="textarea">${esc(val.note || '')}</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">${isEdit ? 'Lưu thay đổi' : 'Thêm hạng mục'}</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const category = document.getElementById('mb-cat').value.trim();
          if (!category) { alert('Vui lòng nhập tên hạng mục.'); return; }
          const patch = {
            category,
            estimated: Number(document.getElementById('mb-est').value) || 0,
            actual: Number(document.getElementById('mb-act').value) || 0,
            paid: Number(document.getElementById('mb-paid').value) || 0,
            dueDate: document.getElementById('mb-due').value,
            note: document.getElementById('mb-note').value.trim()
          };
          if (isEdit) { Store.updateBudgetItem(b.id, patch); toast('Đã cập nhật ngân sách.'); }
          else { Store.addBudgetItem(patch); toast('Đã thêm hạng mục ngân sách.'); }
          closeModal();
        };
      }
    );
  }

  function openVendorModal(vendorId) {
    const state = Store.getState();
    const v = vendorId ? state.vendors.find((x) => x.id === vendorId) : null;
    const isEdit = Boolean(v);
    const val = v || { role: '', name: '', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: '' };

    openModal(
      isEdit ? 'Sửa nhà cung cấp' : 'Thêm nhà cung cấp',
      `
        <div class="form-grid">
          <div class="form-field full">
            <label>Hạng mục / Vai trò *</label>
            <input id="mv-role" class="input" value="${esc(val.role)}" placeholder="VD: Phòng thu âm, Rạp cưới sân lúa..." />
          </div>
          <div class="form-field">
            <label>Tên đơn vị / Người liên hệ</label>
            <input id="mv-name" class="input" value="${esc(val.name)}" />
          </div>
          <div class="form-field">
            <label>Số điện thoại</label>
            <input id="mv-phone" class="input" value="${esc(val.phone || '')}" />
          </div>
          <div class="form-field">
            <label>Báo giá (VNĐ)</label>
            <input id="mv-price" type="number" min="0" step="100000" class="input" value="${Number(val.price) || 0}" />
          </div>
          <div class="form-field">
            <label>Đã đặt cọc (VNĐ)</label>
            <input id="mv-dep" type="number" min="0" step="100000" class="input" value="${Number(val.deposit) || 0}" />
          </div>
          <div class="form-field">
            <label>Trạng thái</label>
            <select id="mv-status" class="select">
              <option value="chua-tim" ${val.status === 'chua-tim' ? 'selected' : ''}>Chưa tìm</option>
              <option value="dang-khao-sat" ${val.status === 'dang-khao-sat' ? 'selected' : ''}>Đang khảo sát</option>
              <option value="da-chot" ${val.status === 'da-chot' ? 'selected' : ''}>Đã chốt (chưa cọc)</option>
              <option value="da-coc" ${val.status === 'da-coc' ? 'selected' : ''}>Đã đặt cọc</option>
              <option value="hoan-tat" ${val.status === 'hoan-tat' ? 'selected' : ''}>Đã thanh toán đủ</option>
            </select>
          </div>
          <div class="form-field" style="justify-content:end;">
            <label class="form-check"><input id="mv-crit" type="checkbox" ${val.critical ? 'checked' : ''} /> Vendor thiết yếu</label>
          </div>
          <div class="form-field full">
            <label>Ghi chú</label>
            <textarea id="mv-note" class="textarea">${esc(val.note || '')}</textarea>
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">${isEdit ? 'Lưu thay đổi' : 'Thêm vendor'}</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          const role = document.getElementById('mv-role').value.trim();
          if (!role) { alert('Vui lòng nhập hạng mục / vai trò.'); return; }
          const patch = {
            role,
            name: document.getElementById('mv-name').value.trim() || 'Chưa chốt',
            phone: document.getElementById('mv-phone').value.trim(),
            price: Number(document.getElementById('mv-price').value) || 0,
            deposit: Number(document.getElementById('mv-dep').value) || 0,
            status: document.getElementById('mv-status').value,
            critical: document.getElementById('mv-crit').checked,
            note: document.getElementById('mv-note').value.trim()
          };
          if (isEdit) { Store.updateVendor(v.id, patch); toast('Đã cập nhật vendor.'); }
          else { Store.addVendor(patch); toast('Đã thêm nhà cung cấp.'); }
          closeModal();
        };
      }
    );
  }

  function openSettingsModal() {
    const s = Store.getState().settings;
    openModal(
      'Cài đặt ngày cưới, ngân sách & số bàn',
      `
        <div class="form-grid">
          <div class="form-field">
            <label>Tên Cô dâu</label>
            <input id="ms-bride" class="input" value="${esc(s.brideName)}" />
          </div>
          <div class="form-field">
            <label>Tên Chú rể</label>
            <input id="ms-groom" class="input" value="${esc(s.groomName)}" />
          </div>
          <div class="form-field">
            <label>Mốc 1: Dạm ngõ &amp; Đám hỏi</label>
            <input id="ms-d1" type="date" class="input" value="${esc(s.milestone1Date)}" />
          </div>
          <div class="form-field">
            <label>Mốc 2: Vu Quy Sân Lúa (Nhà gái)</label>
            <input id="ms-d2" type="date" class="input" value="${esc(s.milestone2Date)}" />
          </div>
          <div class="form-field full">
            <label>Mốc 3: Nhà thờ 6h · Nhà trai 10h · Thiên Ân 17h</label>
            <input id="ms-d3" type="date" class="input" value="${esc(s.milestone3Date)}" />
          </div>
          <div class="form-field full">
            <label>Tổng ngân sách mục tiêu (VNĐ)</label>
            <input id="ms-budget" type="number" min="0" step="1000000" class="input" value="${Number(s.targetBudget) || 0}" />
          </div>
          <div class="form-field">
            <label>Số bàn dự trù 04/09 (Sân lúa)</label>
            <input id="ms-t2" type="number" min="1" class="input" value="${Number(s.plannedTablesNhaGai) || 25}" />
          </div>
          <div class="form-field">
            <label>Số bàn dự trù 12/09 (Thiên Ân)</label>
            <input id="ms-t3" type="number" min="1" class="input" value="${Number(s.plannedTablesThienAn) || 35}" />
          </div>
          <div class="form-field full">
            <label>Số khách chuẩn mỗi bàn</label>
            <input id="ms-per" type="number" min="6" max="12" class="input" value="${Number(s.guestsPerTable) || 10}" />
          </div>
          <div class="form-field full">
            <label>URL Google Apps Script (upload file gốc lên Google Drive)</label>
            <input id="ms-drive-url" type="url" class="input" value="${esc(s.driveScriptUrl || '')}" placeholder="https://script.google.com/macros/s/.../exec" />
          </div>
          <div class="form-field full">
            <label>Mã bí mật Apps Script (tùy chọn — khớp SECRET_TOKEN)</label>
            <input id="ms-drive-secret" type="text" class="input" value="${esc(s.driveSecret || '')}" placeholder="Để trống nếu không đặt mã" />
          </div>
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">Lưu cài đặt</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
          Store.updateSettings({
            brideName: document.getElementById('ms-bride').value.trim() || 'Cô dâu',
            groomName: document.getElementById('ms-groom').value.trim() || 'Chú rể',
            milestone1Date: document.getElementById('ms-d1').value,
            milestone2Date: document.getElementById('ms-d2').value,
            milestone3Date: document.getElementById('ms-d3').value,
            targetBudget: Number(document.getElementById('ms-budget').value) || 0,
            plannedTablesNhaGai: Number(document.getElementById('ms-t2').value) || 25,
            plannedTablesThienAn: Number(document.getElementById('ms-t3').value) || 35,
            guestsPerTable: Number(document.getElementById('ms-per').value) || 10,
            driveScriptUrl: document.getElementById('ms-drive-url').value.trim(),
            driveSecret: document.getElementById('ms-drive-secret').value.trim()
          });
          toast('Đã lưu cài đặt.');
          closeModal();
        };
      }
    );
  }

  // ========================================================================
  // RENDER ALL
  // ========================================================================
  function renderAll() {
    const state = Store.getState();
    const alerts = Alerts.evaluate(state);
    renderHeader();
    renderNavBadges(alerts);
    renderDashboard(alerts);
    renderPhases();
    renderGuests();
    renderBudget();
    renderVenues();
    renderPhotos();
  }

  // ========================================================================
  // EVENT BINDINGS (delegated for clean dynamic rendering)
  // ========================================================================
  function bindEvents() {
    // More menu dropdown toggle
    const moreBtn = document.getElementById('btn-more-menu');
    const moreDrop = document.getElementById('more-menu-dropdown');
    const closeMoreMenu = () => {
      if (moreDrop) moreDrop.classList.add('hidden');
      if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
    };
    if (moreBtn && moreDrop) {
      moreBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isHidden = moreDrop.classList.toggle('hidden');
        moreBtn.setAttribute('aria-expanded', String(!isHidden));
      });
      moreDrop.addEventListener('click', (e) => {
        if (e.target.closest('.more-menu-item') && !e.target.closest('label.file-btn')) {
          closeMoreMenu();
        }
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('#more-menu-wrap')) closeMoreMenu();
      });
    }

    // Header buttons
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const fn = Store.exportJSON();
      toast(`Đã xuất file ${fn}`);
    });
    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      Store.importJSONFile(file)
        .then(() => { closeMoreMenu(); toast('Đã nhập dữ liệu JSON thành công!'); })
        .catch((err) => toast(err.message, 'danger'));
      e.target.value = '';
    });
    document.getElementById('btn-print').addEventListener('click', () => window.print());
    document.getElementById('btn-settings').addEventListener('click', openSettingsModal);
    document.getElementById('btn-reset').addEventListener('click', () => {
      if (confirm('Bạn có chắc muốn khôi phục toàn bộ dữ liệu về mặc định ban đầu? (Hãy Xuất JSON trước nếu cần giữ lại)')) {
        Store.resetToDefault();
        toast('Đã khôi phục dữ liệu mặc định.');
      }
    });

    // Main nav
    document.getElementById('main-nav').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-tab]');
      if (!btn) return;
      ui.activeTab = btn.dataset.tab;
      renderAll();
    });

    // Modal close
    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });

    // Lightbox close & navigation
    document.getElementById('lightbox-close').addEventListener('click', closeLightbox);
    document.getElementById('lightbox-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'lightbox-backdrop') closeLightbox();
    });
    document.getElementById('lightbox-prev').addEventListener('click', () => {
      ui.lightbox.index = (ui.lightbox.index - 1 + ui.lightbox.items.length) % ui.lightbox.items.length;
      renderLightboxCurrent();
    });
    document.getElementById('lightbox-next').addEventListener('click', () => {
      ui.lightbox.index = (ui.lightbox.index + 1) % ui.lightbox.items.length;
      renderLightboxCurrent();
    });
    document.addEventListener('keydown', (e) => {
      const lb = document.getElementById('lightbox-backdrop');
      if (!lb || lb.classList.contains('hidden')) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft' && ui.lightbox.items.length > 1) {
        ui.lightbox.index = (ui.lightbox.index - 1 + ui.lightbox.items.length) % ui.lightbox.items.length;
        renderLightboxCurrent();
      } else if (e.key === 'ArrowRight' && ui.lightbox.items.length > 1) {
        ui.lightbox.index = (ui.lightbox.index + 1) % ui.lightbox.items.length;
        renderLightboxCurrent();
      }
    });

    // Delegated clicks on main content
    document.querySelector('.main-content').addEventListener('click', (e) => {
      const t = e.target;

      // Alerts expand & Charts toggle & Jump to tasks
      if (t.closest('#btn-toggle-alerts')) { ui.showAllAlerts = !ui.showAllAlerts; renderDashboard(Alerts.evaluate(Store.getState())); return; }
      if (t.closest('#btn-toggle-charts')) { ui.showCharts = !ui.showCharts; renderDashboard(Alerts.evaluate(Store.getState())); return; }
      if (t.closest('#btn-jump-tasks')) { navigateTo('phases'); return; }

      // Phase reorder (must be checked BEFORE accordion toggle)
      const pm = t.closest('[data-phase-move]');
      if (pm) {
        e.stopPropagation();
        if (!pm.disabled) {
          Store.movePhase(pm.dataset.phaseMove, Number(pm.dataset.dir));
        }
        return;
      }

      // Task reorder buttons
      const tm = t.closest('[data-task-move]');
      if (tm) {
        e.stopPropagation();
        if (!tm.disabled) {
          Store.moveTaskInPhase(tm.dataset.taskMove, Number(tm.dataset.dir));
        }
        return;
      }

      // Photo buttons & lightbox triggers
      if (t.closest('#btn-open-drive-settings')) {
        openSettingsModal();
        return;
      }
      if (t.closest('#btn-upload-photo') || t.closest('#btn-upload-photo-empty')) {
        openPhotoUploadModal(null);
        return;
      }
      const tu = t.closest('[data-task-upload]');
      if (tu) {
        openPhotoUploadModal(tu.dataset.taskUpload);
        return;
      }
      const lbt = t.closest('[data-lightbox-task]');
      if (lbt) {
        const photos = getTaskPhotos(Store.getState(), lbt.dataset.lightboxTask).filter(isPhotoItemImage);
        openLightbox(photos, Number(lbt.dataset.lightboxIdx) || 0);
        return;
      }
      const lbg = t.closest('[data-lightbox-gallery]');
      if (lbg) {
        const allFiltered = getFilteredPhotos(Store.getState());
        const targetItem = allFiltered[Number(lbg.dataset.lightboxGallery) || 0];
        const imgItems = allFiltered.filter(isPhotoItemImage);
        const startIdx = targetItem ? Math.max(0, imgItems.findIndex((x) => x.id === targetItem.id)) : 0;
        openLightbox(imgItems, startIdx);
        return;
      }
      const pc = t.closest('[data-photo-cat]');
      if (pc) { ui.photoFilter.category = pc.dataset.photoCat; renderPhotos(); return; }
      const pe = t.closest('[data-photo-edit]');
      if (pe) { openPhotoEditModal(pe.dataset.photoEdit); return; }
      const pd = t.closest('[data-photo-del]');
      if (pd) {
        if (confirm('Xóa ảnh này khỏi kế hoạch cưới?')) {
          Store.deletePhoto(pd.dataset.photoDel);
          toast('Đã xóa ảnh.');
        }
        return;
      }

      // Task filter pills
      const tf = t.closest('[data-task-filter]');
      if (tf) { ui.taskFilter.status = tf.dataset.taskFilter; renderPhases(); return; }

      // Accordion toggle
      const acc = t.closest('[data-accordion-toggle]');
      if (acc) {
        const pid = acc.dataset.accordionToggle;
        if (ui.openPhases.has(pid)) ui.openPhases.delete(pid);
        else ui.openPhases.add(pid);
        renderPhases();
        return;
      }

      // Jump from alert
      const aj = t.closest('[data-alert-jump-tab]');
      if (aj) {
        navigateTo(aj.dataset.alertJumpTab, {
          phase: aj.dataset.alertJumpPhase || undefined,
          venueSub: aj.dataset.alertJumpSub || undefined
        });
        return;
      }

      // Jump to phase
      const jp = t.closest('[data-jump-phase]');
      if (jp) { navigateTo('phases', { phase: jp.dataset.jumpPhase }); return; }

      // Venue sub-tab
      const vt = t.closest('[data-venue-sub]');
      if (vt) { ui.activeVenueSub = vt.dataset.venueSub; renderVenues(); return; }

      // Tasks view switch (accordion / roadmap)
      const tv = t.closest('[data-tasks-view]');
      if (tv) { ui.tasksView = tv.dataset.tasksView; renderPhases(); return; }

      // Add buttons
      if (t.closest('#btn-add-task-main')) { openTaskModal(null, 'p1'); return; }
      const addTp = t.closest('[data-add-task-phase]');
      if (addTp) { openTaskModal(null, addTp.dataset.addTaskPhase); return; }
      if (t.closest('#btn-add-guest')) { openGuestModal(null); return; }
      if (t.closest('#btn-add-budget')) { openBudgetModal(null); return; }
      if (t.closest('#btn-add-vendor')) { openVendorModal(null); return; }

      // Task actions
      const te = t.closest('[data-task-edit]');
      if (te) { openTaskModal(te.dataset.taskEdit); return; }
      const td = t.closest('[data-task-del]');
      if (td) {
        if (confirm('Xóa công việc này?')) { Store.deleteTask(td.dataset.taskDel); toast('Đã xóa công việc.'); }
        return;
      }
      const tc = t.closest('[data-task-cycle]');
      if (tc) {
        const task = Store.getState().tasks.find((x) => x.id === tc.dataset.taskCycle);
        if (task) {
          const next = task.status === 'todo' ? 'doing' : task.status === 'doing' ? 'done' : 'todo';
          Store.updateTask(task.id, { status: next });
        }
        return;
      }

      // Guest actions
      const ge = t.closest('[data-guest-edit]');
      if (ge) { openGuestModal(ge.dataset.guestEdit); return; }
      const gd = t.closest('[data-guest-del]');
      if (gd) {
        if (confirm('Xóa khách mời này?')) { Store.deleteGuest(gd.dataset.guestDel); toast('Đã xóa khách mời.'); }
        return;
      }

      // Budget actions
      const be = t.closest('[data-budget-edit]');
      if (be) { openBudgetModal(be.dataset.budgetEdit); return; }
      const bd = t.closest('[data-budget-del]');
      if (bd) {
        if (confirm('Xóa hạng mục ngân sách này?')) { Store.deleteBudgetItem(bd.dataset.budgetDel); toast('Đã xóa hạng mục.'); }
        return;
      }

      // Vendor actions
      const ve = t.closest('[data-vendor-edit]');
      if (ve) { openVendorModal(ve.dataset.vendorEdit); return; }
      const vd = t.closest('[data-vendor-del]');
      if (vd) {
        if (confirm('Xóa nhà cung cấp này?')) { Store.deleteVendor(vd.dataset.vendorDel); toast('Đã xóa vendor.'); }
        return;
      }
    });

    // Delegated changes (checkboxes, selects)
    document.querySelector('.main-content').addEventListener('change', (e) => {
      const t = e.target;

      // Task checkbox toggle
      if (t.dataset.taskToggle) {
        Store.updateTask(t.dataset.taskToggle, { status: t.checked ? 'done' : 'todo' });
        return;
      }

      // Contract checkbox toggle
      if (t.dataset.contractToggle) {
        Store.updateContractItem(t.dataset.contractToggle, { checked: t.checked }, true);
        return;
      }

      // Guest inline selects
      if (t.dataset.guestInline) {
        Store.updateGuest(t.dataset.guestInline, { [t.dataset.field]: t.value });
        return;
      }
      if (t.dataset.guestVeg) {
        Store.updateGuest(t.dataset.guestVeg, { vegetarian: t.checked });
        return;
      }
      if (t.dataset.guestTable) {
        Store.updateGuest(t.dataset.guestTable, { table: t.value.trim() });
        return;
      }

      // Task filters
      if (t.id === 'task-owner') { ui.taskFilter.owner = t.value; renderPhases(); return; }
      if (t.id === 'task-sort') { ui.taskSort = t.value; renderPhases(); return; }

      // Photo filters & dropzone file input
      if (t.id === 'photo-source') { ui.photoFilter.source = t.value; renderPhotos(); return; }
      if (t.id === 'photo-dropzone-input') {
        const files = t.files;
        if (files && files.length) {
          openPhotoUploadModal(null, files);
        }
        t.value = '';
        return;
      }

      // Guest filters
      if (t.id === 'g-side') { ui.guestFilter.side = t.value; renderGuests(); return; }
      if (t.id === 'g-event') { ui.guestFilter.event = t.value; renderGuests(); return; }
      if (t.id === 'g-rsvp') { ui.guestFilter.rsvp = t.value; renderGuests(); return; }
      if (t.id === 'g-dup') { ui.guestFilter.onlyDup = t.checked; renderGuests(); return; }
    });

    // Delegated text inputs (live save without losing focus)
    document.querySelector('.main-content').addEventListener('input', (e) => {
      const t = e.target;
      if (t.dataset.contractAnswer) {
        Store.updateContractItem(t.dataset.contractAnswer, { answer: t.value }, false);
        return;
      }
      if (t.id === 'task-search') {
        ui.taskFilter.search = t.value;
        const pos = t.selectionStart;
        renderPhases();
        const el = document.getElementById('task-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
        return;
      }
      if (t.id === 'g-search') {
        ui.guestFilter.search = t.value;
        const pos = t.selectionStart;
        renderGuests();
        const el = document.getElementById('g-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
        return;
      }
      if (t.id === 'photo-search') {
        ui.photoFilter.search = t.value;
        const pos = t.selectionStart;
        renderPhotos();
        const el = document.getElementById('photo-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      }
    });

    // HTML5 Drag & Drop for task reordering and photo dropzone
    const mainEl = document.querySelector('.main-content');
    mainEl.addEventListener('dragstart', (e) => {
      const row = e.target.closest('[data-task-drag-id]');
      if (!row) return;
      draggedTaskId = row.dataset.taskDragId;
      row.classList.add('dragging');
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedTaskId);
      }
    });

    mainEl.addEventListener('dragover', (e) => {
      const dz = e.target.closest('#photo-dropzone');
      if (dz && e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) {
        e.preventDefault();
        dz.classList.add('dragover');
        return;
      }
      const row = e.target.closest('[data-task-drag-id]');
      if (!row || !draggedTaskId || row.dataset.taskDragId === draggedTaskId) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
      const rect = row.getBoundingClientRect();
      const isBefore = (e.clientY - rect.top) < rect.height / 2;
      row.classList.toggle('drag-over-top', isBefore);
      row.classList.toggle('drag-over-bottom', !isBefore);
    });

    mainEl.addEventListener('dragleave', (e) => {
      const dz = e.target.closest('#photo-dropzone');
      if (dz) dz.classList.remove('dragover');
      const row = e.target.closest('[data-task-drag-id]');
      if (row) {
        row.classList.remove('drag-over-top', 'drag-over-bottom');
      }
    });

    mainEl.addEventListener('drop', (e) => {
      const dz = e.target.closest('#photo-dropzone');
      if (dz && e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        e.preventDefault();
        dz.classList.remove('dragover');
        openPhotoUploadModal(null, e.dataTransfer.files);
        return;
      }
      const row = e.target.closest('[data-task-drag-id]');
      if (!row || !draggedTaskId) return;
      e.preventDefault();
      const targetId = row.dataset.taskDragId;
      const rect = row.getBoundingClientRect();
      const position = (e.clientY - rect.top) < rect.height / 2 ? 'before' : 'after';
      row.classList.remove('drag-over-top', 'drag-over-bottom');
      const srcId = draggedTaskId;
      draggedTaskId = null;
      if (srcId && targetId && srcId !== targetId) {
        Store.reorderTask(srcId, targetId, position);
      }
    });

    mainEl.addEventListener('dragend', () => {
      draggedTaskId = null;
      mainEl.querySelectorAll('.dragging, .drag-over-top, .drag-over-bottom').forEach((el) => {
        el.classList.remove('dragging', 'drag-over-top', 'drag-over-bottom');
      });
    });
  }

  function renderSyncStatus(info) {
    const el = document.getElementById('sync-status');
    if (!el || !info) return;
    const labels = {
      local: '○ Lưu cục bộ',
      auth: '🔒 Chưa đăng nhập',
      connecting: '◌ Đang kết nối...',
      syncing: '↻ Đang lưu Cloud...',
      synced: '● Đã đồng bộ Cloud',
      error: '⚠ Lỗi đồng bộ'
    };
    const label = labels[info.status] || labels.local;
    el.className = `sync-badge sync-${info.status}`;
    el.textContent = label;
    el.title = info.message || label;
  }

  function renderAuthGate(user, errorMsg) {
    const gate = document.getElementById('auth-gate');
    const shell = document.querySelector('.app-shell');
    const logoutBtn = document.getElementById('btn-logout');
    const errEl = document.getElementById('auth-error');
    if (!gate || !shell) return;

    if (!Store.isAuthRequired()) {
      gate.classList.add('hidden');
      shell.classList.remove('hidden');
      if (logoutBtn) logoutBtn.classList.add('hidden');
      return;
    }

    if (user) {
      gate.classList.add('hidden');
      shell.classList.remove('hidden');
      if (errEl) {
        errEl.textContent = '';
        errEl.classList.add('hidden');
      }
      if (logoutBtn) {
        logoutBtn.classList.remove('hidden');
        logoutBtn.title = user.email ? `Đăng xuất (${user.email})` : 'Đăng xuất';
      }
    } else {
      gate.classList.remove('hidden');
      shell.classList.add('hidden');
      if (logoutBtn) logoutBtn.classList.add('hidden');
      if (errEl) {
        if (errorMsg) {
          errEl.textContent = errorMsg;
          errEl.classList.remove('hidden');
        } else {
          errEl.textContent = '';
          errEl.classList.add('hidden');
        }
      }
    }
  }

  function bindAuthEvents() {
    const googleBtn = document.getElementById('btn-google-signin');
    const errEl = document.getElementById('auth-error');
    const logoutBtn = document.getElementById('btn-logout');

    if (googleBtn) {
      const defaultLabel = googleBtn.innerHTML;
      googleBtn.addEventListener('click', () => {
        if (errEl) {
          errEl.textContent = '';
          errEl.classList.add('hidden');
        }
        googleBtn.disabled = true;
        googleBtn.textContent = 'Đang mở Google...';

        Store.signInWithGoogle()
          .catch((err) => {
            const code = err && err.code ? err.code : '';
            if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
              return;
            }
            const map = {
              'auth/unauthorized-domain': 'Tên miền này chưa được thêm vào Authorized domains trên Firebase.',
              'auth/network-request-failed': 'Lỗi kết nối mạng. Vui lòng kiểm tra internet.',
              'auth/operation-not-allowed': 'Chưa bật đăng nhập Google trong Firebase Authentication.'
            };
            const msg = map[code] || (err && err.message ? err.message : 'Đăng nhập Google thất bại.');
            if (errEl) {
              errEl.textContent = msg;
              errEl.classList.remove('hidden');
            }
          })
          .finally(() => {
            googleBtn.disabled = false;
            googleBtn.innerHTML = defaultLabel;
          });
      });
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (confirm('Đăng xuất khỏi Wedding Planner?')) {
          Store.signOut();
        }
      });
    }
  }

  function init() {
    Store.subscribeSyncStatus(renderSyncStatus);
    Store.subscribeAuth(renderAuthGate);
    Store.load();
    Store.subscribe(() => renderAll());
    bindEvents();
    bindAuthEvents();
    renderAll();
    renderSyncStatus(Store.getSyncStatus());
    renderAuthGate(Store.getAuthUser());
  }

  document.addEventListener('DOMContentLoaded', init);
})();
