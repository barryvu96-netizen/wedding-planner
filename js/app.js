/* ==========================================================================
   Wedding Planner 2027 — Main Application Controller
   6 Tabs + 8 Phase Sub-tabs + Full CRUD + Modals + Print/Backup
   ========================================================================== */

(function () {
  const Data = window.WeddingData;
  const Store = window.WeddingStore;
  const Alerts = window.WeddingAlerts;
  const Charts = window.WeddingCharts;

  const ui = {
    activeTab: 'dashboard',
    activePhase: 'p1',
    activeVenueSub: 'contract', // 'contract' | 'vendors' | 'venues-list'
    timelineView: 'table', // 'table' | 'roadmap'
    alertFilter: 'all', // 'all' | 'critical' | 'warning' | 'info'
    showAllAlerts: false,
    phaseFilter: 'all', // 'all' | 'open' | 'critical' | 'done'
    timelineFilter: { phase: 'all', owner: 'all', status: 'all', onlyCritical: false, search: '' },
    guestFilter: { side: 'all', event: 'all', rsvp: 'all', onlyDup: false, search: '' }
  };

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
    ui.activeTab = tab;
    if (extra.phase) ui.activePhase = extra.phase;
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

    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === ui.activeTab);
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === `panel-${ui.activeTab}`);
    });
  }

  // ========================================================================
  // TAB 1: DASHBOARD & ALERTS
  // ========================================================================
  function renderDashboard(alerts) {
    const state = Store.getState();
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.status === 'done').length;
    const pct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const critCount = alerts.filter((a) => a.severity === 'critical').length;
    const warnCount = alerts.filter((a) => a.severity === 'warning').length;

    const head12 = Alerts.calcGuestHeadcount(state.guests, '12/09');
    const tables12 = Math.ceil(head12 / (Number(state.settings.guestsPerTable) || 10));

    const totalEst = state.budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
    const totalPaid = state.budget.reduce((s, b) => s + (Number(b.paid) || 0), 0);

    const filteredAlerts = ui.alertFilter === 'all' ? alerts : alerts.filter((a) => a.severity === ui.alertFilter);
    const alertLimit = 5;
    const displayedAlerts = ui.showAllAlerts ? filteredAlerts : filteredAlerts.slice(0, alertLimit);
    const hiddenAlertsCount = Math.max(0, filteredAlerts.length - displayedAlerts.length);

    const phaseBarsHtml = Data.PHASES.map((p) => {
      const pTasks = state.tasks.filter((t) => t.phaseId === p.id);
      const pDone = pTasks.filter((t) => t.status === 'done').length;
      const pPct = pTasks.length ? Math.round((pDone / pTasks.length) * 100) : 0;
      const pCritOpen = pTasks.filter((t) => t.critical && t.status !== 'done').length;
      return `
        <div class="phase-prog-item" data-jump-phase="${p.id}">
          <div class="phase-prog-top">
            <div class="phase-prog-name">
              <span class="mini-ico" style="background:${p.color};">${Charts.getIcon(p.icon, 14)}</span>
              <span>${esc(p.shortTitle)}</span>
              ${pCritOpen > 0 ? `<span class="pill pill-critical">${pCritOpen} bắt buộc</span>` : ''}
            </div>
            <div class="phase-prog-stat">${pDone}/${pTasks.length} (${pPct}%)</div>
          </div>
          <div class="progress-track">
            <div class="progress-fill ${pPct === 100 ? 'success' : ''}" style="width:${pPct}%;${pPct < 100 ? `background:${p.color}` : ''}"></div>
          </div>
        </div>
      `;
    }).join('');

    document.getElementById('panel-dashboard').innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card success">
          <div class="kpi-label">Tiến độ tổng thể</div>
          <div class="kpi-value">${pct}%</div>
          <div class="kpi-sub">${doneTasks}/${totalTasks} đầu việc hoàn thành</div>
        </div>
        <div class="kpi-card danger">
          <div class="kpi-label">Cảnh báo cần xử lý</div>
          <div class="kpi-value">${critCount + warnCount}</div>
          <div class="kpi-sub">${critCount} khẩn cấp · ${warnCount} lưu ý</div>
        </div>
        <div class="kpi-card bride">
          <div class="kpi-label">Khách mời (hiện có)</div>
          <div class="kpi-value">${state.guests.length} <span style="font-size:14px;color:var(--muted)">người</span></div>
          <div class="kpi-sub">Dự kiến 12/09: ~${tables12} bàn (${head12} chỗ)</div>
        </div>
        <div class="kpi-card groom">
          <div class="kpi-label">Ngân sách dự toán</div>
          <div class="kpi-value" style="font-size:21px;">${formatMoney(totalEst)}</div>
          <div class="kpi-sub">Đã chi/cọc: <strong>${formatMoney(totalPaid)}</strong></div>
        </div>
      </div>

      ${Charts.renderJourneyTimeline(state)}

      <div class="charts-grid">
        ${Charts.renderProgressDonut(state)}
        ${Charts.renderMonthlyBarChart(state)}
        ${Charts.renderBudgetAndGuestCard(state)}
      </div>

      <div class="two-col">
        <div class="card">
          <div class="card-header">
            <div>
              <h2>Trung tâm Cảnh báo &amp; Lưu ý Thiếu sót</h2>
              <div class="card-header-sub">Tự động quét chéo giữa Timeline, Nhà thờ, Sân lúa, Ảnh cưới, Thu âm, Khách mời, Ngân sách &amp; Hợp đồng</div>
            </div>
            <div class="alerts-filter-row">
              <button class="btn btn-xs ${ui.alertFilter === 'all' ? 'btn-primary' : 'btn-outline'}" data-alert-filter="all">Tất cả (${alerts.length})</button>
              <button class="btn btn-xs ${ui.alertFilter === 'critical' ? 'btn-bride' : 'btn-outline'}" data-alert-filter="critical">Khẩn cấp (${critCount})</button>
              <button class="btn btn-xs ${ui.alertFilter === 'warning' ? 'btn-gold' : 'btn-outline'}" data-alert-filter="warning">Lưu ý (${warnCount})</button>
            </div>
          </div>
          <div class="card-pad">
            ${filteredAlerts.length === 0 ? `
              <div class="empty-state"><strong>Không có cảnh báo nào ở mục này!</strong>Mọi thứ đang đi đúng kế hoạch.</div>
            ` : `
              <div class="alerts-list">
                ${displayedAlerts.map((a) => `
                  <div class="alert-item ${a.severity}">
                    <div>
                      <div class="alert-meta">
                        <span class="pill pill-${a.severity}">${a.severity === 'critical' ? 'Khẩn cấp' : a.severity === 'warning' ? 'Lưu ý' : 'Gợi ý'}</span>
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
              ${filteredAlerts.length > alertLimit ? `
                <div style="text-align:center;margin-top:12px;">
                  <button class="btn btn-outline btn-sm" id="btn-toggle-alerts">
                    ${ui.showAllAlerts ? 'Thu gọn danh sách' : `Xem tất cả (${filteredAlerts.length} cảnh báo · ẩn ${hiddenAlertsCount})`}
                  </button>
                </div>
              ` : ''}
            `}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2>Tiến độ 8 Giai đoạn</h2>
              <div class="card-header-sub">Nhấn vào từng giai đoạn để mở checklist chi tiết</div>
            </div>
          </div>
          <div class="card-pad">
            <div class="phase-progress-list">${phaseBarsHtml}</div>
          </div>
        </div>
      </div>
    `;
  }

  // ========================================================================
  // TAB 2: TIMELINE TABLE + VISUAL ROADMAP
  // ========================================================================
  function renderTimeline() {
    const state = Store.getState();
    const f = ui.timelineFilter;
    const phaseMap = Object.fromEntries(Data.PHASES.map((p) => [p.id, p]));

    let items = state.tasks.slice().sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    if (f.phase !== 'all') items = items.filter((t) => t.phaseId === f.phase);
    if (f.owner !== 'all') items = items.filter((t) => t.owner === f.owner);
    if (f.status !== 'all') items = items.filter((t) => t.status === f.status);
    if (f.onlyCritical) items = items.filter((t) => t.critical);
    if (f.search.trim()) {
      const q = f.search.trim().toLowerCase();
      items = items.filter((t) => t.title.toLowerCase().includes(q) || (t.note || '').toLowerCase().includes(q));
    }

    const months = ['12/26', '01/27', '02/27 ★', '03/27', '04/27', '05/27', '06/27', '07/27', '08/27', '09/27 ★', '10/27'];
    const milestoneIdx = [2, 9];

    let bodyHtml = '';
    if (ui.timelineView === 'roadmap') {
      bodyHtml = `
        <div class="roadmap-wrap">
          <div class="roadmap-grid">
            <div class="roadmap-header">
              <div style="font-weight:700;font-size:12px;color:var(--muted);padding:6px 4px;">Giai đoạn (nhấn để mở)</div>
              ${months.map((m, i) => `<div class="roadmap-month ${milestoneIdx.includes(i) ? 'milestone' : ''}">${m}</div>`).join('')}
            </div>
            ${Data.PHASES.map((p) => {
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
          <div style="margin-top:12px;font-size:12px;color:var(--muted);">★ <strong>02/27</strong>: Dạm ngõ &amp; Đám hỏi (Mùng 8 Tết 13/02/2027) · ★ <strong>09/27</strong>: Vu Quy Sân Lúa (04/09) &amp; Nhà thờ + Thiên Ân (12/09)</div>
        </div>
      `;
    } else {
      bodyHtml = `
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th style="width:36px" class="text-center">Xong</th>
                <th>Hạn chót</th>
                <th>Giai đoạn</th>
                <th>Công việc</th>
                <th>Phụ trách</th>
                <th>Trạng thái</th>
                <th class="text-right no-print">Sửa</th>
              </tr>
            </thead>
            <tbody>
              ${items.length === 0 ? `<tr><td colspan="7" class="text-center" style="padding:24px;color:var(--muted);">Không tìm thấy công việc phù hợp bộ lọc.</td></tr>` :
              items.map((t) => {
                const days = Alerts.daysUntil(t.dueDate);
                const overdue = t.status !== 'done' && days !== null && days < 0;
                const phase = phaseMap[t.phaseId];
                return `
                  <tr class="${overdue ? 'row-danger' : ''}">
                    <td class="text-center"><input type="checkbox" class="task-check" data-task-toggle="${t.id}" ${t.status === 'done' ? 'checked' : ''} /></td>
                    <td class="nowrap">
                      <strong>${formatDateVN(t.dueDate)}</strong>
                      ${overdue ? `<div style="font-size:11px;color:var(--danger);font-weight:700;">Quá hạn ${Math.abs(days)} ngày</div>` :
                        (t.status !== 'done' && days !== null && days <= 14 ? `<div style="font-size:11px;color:var(--warning);font-weight:700;">Còn ${days} ngày</div>` : '')}
                    </td>
                    <td class="nowrap"><span class="pill pill-neutral">${esc(phase ? phase.shortTitle : '')}</span></td>
                    <td>
                      <div style="font-weight:600;${t.status === 'done' ? 'text-decoration:line-through;color:var(--muted);' : ''}">
                        ${esc(t.title)}
                        ${t.critical ? '<span class="pill pill-critical" style="margin-left:5px;">Bắt buộc</span>' : ''}
                      </div>
                      ${t.note ? `<div style="font-size:12px;color:var(--muted);margin-top:2px;">${esc(t.note)}</div>` : ''}
                    </td>
                    <td class="nowrap"><span class="pill ${t.owner === 'Cô dâu' || t.owner === 'Nhà gái' ? 'pill-bride' : t.owner === 'Chú rể' || t.owner === 'Nhà trai' ? 'pill-groom' : 'pill-gold'}">${esc(t.owner)}</span></td>
                    <td class="nowrap">${statusPill(t.status)}</td>
                    <td class="text-right nowrap no-print">
                      <button class="btn btn-outline btn-xs" data-task-edit="${t.id}">Sửa</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    document.getElementById('panel-timeline').innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2>Bảng Timeline Tổng hợp (12/2026 – 10/2027)</h2>
            <div class="card-header-sub">Đang hiển thị ${items.length}/${state.tasks.length} công việc theo mốc thời gian</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;" class="no-print">
            <div class="segmented">
              <button class="${ui.timelineView === 'table' ? 'active' : ''}" data-tl-view="table">Bảng mốc</button>
              <button class="${ui.timelineView === 'roadmap' ? 'active' : ''}" data-tl-view="roadmap">Trục tháng</button>
            </div>
            <button class="btn btn-gold btn-sm" id="btn-add-task-tl">+ Thêm việc</button>
          </div>
        </div>
        <div class="card-pad" style="padding-bottom:8px;">
          <div class="toolbar no-print">
            <input type="search" class="input search-input" id="tl-search" placeholder="Tìm công việc, ghi chú..." value="${esc(f.search)}" />
            <select class="select" id="tl-phase">
              <option value="all">Tất cả 8 giai đoạn</option>
              ${Data.PHASES.map((p) => `<option value="${p.id}" ${f.phase === p.id ? 'selected' : ''}>${esc(p.shortTitle)}</option>`).join('')}
            </select>
            <select class="select" id="tl-owner">
              <option value="all">Tất cả người phụ trách</option>
              ${Data.OWNERS.map((o) => `<option value="${o}" ${f.owner === o ? 'selected' : ''}>${o}</option>`).join('')}
            </select>
            <select class="select" id="tl-status">
              <option value="all">Mọi trạng thái</option>
              <option value="todo" ${f.status === 'todo' ? 'selected' : ''}>Chưa làm</option>
              <option value="doing" ${f.status === 'doing' ? 'selected' : ''}>Đang làm</option>
              <option value="done" ${f.status === 'done' ? 'selected' : ''}>Đã xong</option>
            </select>
            <label class="form-check"><input type="checkbox" id="tl-critical" ${f.onlyCritical ? 'checked' : ''} /> Chỉ việc bắt buộc</label>
          </div>
        </div>
        ${bodyHtml}
      </div>
    `;
  }

  // ========================================================================
  // TAB 3: 8 PHASES
  // ========================================================================
  function renderPhases() {
    const state = Store.getState();
    const activePhaseObj = Data.PHASES.find((p) => p.id === ui.activePhase) || Data.PHASES[0];
    const allPhaseTasks = state.tasks
      .filter((t) => t.phaseId === activePhaseObj.id)
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
    const done = allPhaseTasks.filter((t) => t.status === 'done').length;
    const openCount = allPhaseTasks.length - done;
    const critCount = allPhaseTasks.filter((t) => t.critical && t.status !== 'done').length;
    const pct = allPhaseTasks.length ? Math.round((done / allPhaseTasks.length) * 100) : 0;

    let phaseTasks = allPhaseTasks;
    if (ui.phaseFilter === 'open') phaseTasks = allPhaseTasks.filter((t) => t.status !== 'done');
    else if (ui.phaseFilter === 'critical') phaseTasks = allPhaseTasks.filter((t) => t.critical);
    else if (ui.phaseFilter === 'done') phaseTasks = allPhaseTasks.filter((t) => t.status === 'done');

    const subNavHtml = Data.PHASES.map((p) => {
      const list = state.tasks.filter((t) => t.phaseId === p.id);
      const d = list.filter((t) => t.status === 'done').length;
      return `
        <button class="sub-tab ${p.id === activePhaseObj.id ? 'active' : ''}" data-phase-tab="${p.id}">
          ${esc(p.shortTitle)} <span class="mini-count">(${d}/${list.length})</span>
        </button>
      `;
    }).join('');

    let runOfShowHtml = '';
    if (activePhaseObj.id === 'p7') {
      runOfShowHtml = `
        <div class="mt-16">
          <h3 class="mb-16" style="font-size:18px;">Kịch bản chạy giờ chi tiết cho 3 Ngày Lễ</h3>
          <div class="ros-grid">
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
        </div>
      `;
    }

    document.getElementById('panel-phases').innerHTML = `
      <div class="sub-nav no-print">${subNavHtml}</div>

      <div class="phase-tip"><strong>Lưu ý quan trọng:</strong> ${esc(activePhaseObj.tip)}</div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2>${esc(activePhaseObj.title)}</h2>
            <div class="card-header-sub">Khung thời gian: <strong>${esc(activePhaseObj.timeframe)}</strong> · Hoàn thành ${done}/${allPhaseTasks.length} (${pct}%)</div>
          </div>
          <div class="phase-filter-pills no-print">
            <button class="btn btn-xs ${ui.phaseFilter === 'all' ? 'btn-primary' : 'btn-outline'}" data-phase-filter="all">Tất cả (${allPhaseTasks.length})</button>
            <button class="btn btn-xs ${ui.phaseFilter === 'open' ? 'btn-primary' : 'btn-outline'}" data-phase-filter="open">Chưa xong (${openCount})</button>
            <button class="btn btn-xs ${ui.phaseFilter === 'critical' ? 'btn-bride' : 'btn-outline'}" data-phase-filter="critical">Bắt buộc (${critCount})</button>
            <button class="btn btn-xs ${ui.phaseFilter === 'done' ? 'btn-primary' : 'btn-outline'}" data-phase-filter="done">Đã xong (${done})</button>
            <button class="btn btn-gold btn-sm" data-add-task-phase="${activePhaseObj.id}">+ Thêm đầu việc</button>
          </div>
        </div>
        <div style="padding:10px 20px;border-bottom:1px solid var(--border);background:var(--surface-alt);">
          <div class="progress-track"><div class="progress-fill ${pct === 100 ? 'success' : ''}" style="width:${pct}%;${pct < 100 ? `background:${activePhaseObj.color}` : ''}"></div></div>
        </div>
        <div class="task-list">
          ${phaseTasks.length === 0 ? `<div class="empty-state"><strong>Chưa có công việc nào trong giai đoạn này.</strong>Hãy nhấn "+ Thêm đầu việc" để bổ sung.</div>` :
          phaseTasks.map((t) => {
            const days = Alerts.daysUntil(t.dueDate);
            const overdue = t.status !== 'done' && days !== null && days < 0;
            return `
              <div class="task-row ${t.status === 'done' ? 'done' : ''} ${overdue ? 'overdue' : ''}">
                <input type="checkbox" class="task-check" data-task-toggle="${t.id}" ${t.status === 'done' ? 'checked' : ''} />
                <div>
                  <div class="task-title">${esc(t.title)}</div>
                  <div class="task-meta">
                    <span>Hạn: <strong>${formatDateVN(t.dueDate)}</strong></span>
                    ${overdue ? `<span class="pill pill-critical">Quá hạn ${Math.abs(days)} ngày</span>` :
                      (t.status !== 'done' && days !== null && days <= 14 ? `<span class="pill pill-warning">Còn ${days} ngày</span>` : '')}
                    ${t.critical ? '<span class="pill pill-critical">Bắt buộc</span>' : ''}
                    <span class="pill ${t.owner === 'Cô dâu' || t.owner === 'Nhà gái' ? 'pill-bride' : t.owner === 'Chú rể' || t.owner === 'Nhà trai' ? 'pill-groom' : 'pill-gold'}">${esc(t.owner)}</span>
                    ${(t.tags || []).includes('san-lua-risk') ? '<span class="pill pill-warning">Rủi ro mưa sân lúa</span>' : ''}
                    ${(t.tags || []).includes('pre-wedding') ? '<span class="pill pill-bride">Ảnh cưới</span>' : ''}
                    ${(t.tags || []).includes('song-walk') ? '<span class="pill pill-info">Thu âm hát</span>' : ''}
                  </div>
                  ${t.note ? `<div class="task-note">${esc(t.note)}</div>` : ''}
                </div>
                <div class="task-actions no-print">
                  <button class="btn btn-outline btn-xs" data-task-cycle="${t.id}" title="Chuyển trạng thái">${t.status === 'done' ? 'Đã xong' : t.status === 'doing' ? 'Đang làm' : 'Chưa làm'}</button>
                  <button class="btn btn-outline btn-xs" data-task-edit="${t.id}">Sửa</button>
                  <button class="btn btn-danger-outline btn-xs" data-task-del="${t.id}">Xóa</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
      ${runOfShowHtml}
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

  function openTaskModal(taskId, defaultPhaseId) {
    const state = Store.getState();
    const t = taskId ? state.tasks.find((x) => x.id === taskId) : null;
    const isEdit = Boolean(t);
    const val = t || { phaseId: defaultPhaseId || ui.activePhase || 'p1', title: '', dueDate: '2027-06-01', owner: '2 Bên', status: 'todo', critical: false, note: '', tags: [] };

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
              ${Data.PHASES.map((p) => `<option value="${p.id}" ${val.phaseId === p.id ? 'selected' : ''}>${esc(p.shortTitle)}</option>`).join('')}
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
        </div>
      `,
      `
        <button class="btn btn-outline" id="m-cancel">Hủy</button>
        <button class="btn btn-gold" id="m-save">${isEdit ? 'Lưu thay đổi' : 'Thêm công việc'}</button>
      `,
      () => {
        document.getElementById('m-cancel').onclick = closeModal;
        document.getElementById('m-save').onclick = () => {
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
          if (isEdit) { Store.updateTask(t.id, patch); toast('Đã cập nhật công việc.'); }
          else { Store.addTask(patch); toast('Đã thêm công việc mới.'); }
          closeModal();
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
            guestsPerTable: Number(document.getElementById('ms-per').value) || 10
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
    renderTimeline();
    renderPhases();
    renderGuests();
    renderBudget();
    renderVenues();
  }

  // ========================================================================
  // EVENT BINDINGS (delegated for clean dynamic rendering)
  // ========================================================================
  function bindEvents() {
    // Header buttons
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const fn = Store.exportJSON();
      toast(`Đã xuất file ${fn}`);
    });
    document.getElementById('input-import-json').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      Store.importJSONFile(file)
        .then(() => toast('Đã nhập dữ liệu JSON thành công!'))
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

    // Delegated clicks on main content
    document.querySelector('.main-content').addEventListener('click', (e) => {
      const t = e.target;

      // Alert filter & expand
      const af = t.closest('[data-alert-filter]');
      if (af) { ui.alertFilter = af.dataset.alertFilter; ui.showAllAlerts = false; renderAll(); return; }
      if (t.closest('#btn-toggle-alerts')) { ui.showAllAlerts = !ui.showAllAlerts; renderDashboard(Alerts.evaluate(Store.getState())); return; }

      // Phase quick filter
      const pf = t.closest('[data-phase-filter]');
      if (pf) { ui.phaseFilter = pf.dataset.phaseFilter; renderPhases(); return; }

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

      // Phase sub-tab
      const pt = t.closest('[data-phase-tab]');
      if (pt) { ui.activePhase = pt.dataset.phaseTab; renderPhases(); return; }

      // Venue sub-tab
      const vt = t.closest('[data-venue-sub]');
      if (vt) { ui.activeVenueSub = vt.dataset.venueSub; renderVenues(); return; }

      // Timeline view switch
      const tlv = t.closest('[data-tl-view]');
      if (tlv) { ui.timelineView = tlv.dataset.tlView; renderTimeline(); return; }

      // Add buttons
      if (t.closest('#btn-add-task-tl')) { openTaskModal(null, ui.timelineFilter.phase === 'all' ? 'p1' : ui.timelineFilter.phase); return; }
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

      // Timeline filters
      if (t.id === 'tl-phase') { ui.timelineFilter.phase = t.value; renderTimeline(); return; }
      if (t.id === 'tl-owner') { ui.timelineFilter.owner = t.value; renderTimeline(); return; }
      if (t.id === 'tl-status') { ui.timelineFilter.status = t.value; renderTimeline(); return; }
      if (t.id === 'tl-critical') { ui.timelineFilter.onlyCritical = t.checked; renderTimeline(); return; }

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
      if (t.id === 'tl-search') {
        ui.timelineFilter.search = t.value;
        const pos = t.selectionStart;
        renderTimeline();
        const el = document.getElementById('tl-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
        return;
      }
      if (t.id === 'g-search') {
        ui.guestFilter.search = t.value;
        const pos = t.selectionStart;
        renderGuests();
        const el = document.getElementById('g-search');
        if (el) { el.focus(); el.setSelectionRange(pos, pos); }
      }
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
