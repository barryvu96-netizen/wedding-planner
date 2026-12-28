/* ==========================================================================
   Wedding Planner 2027 — Offline Inline SVG Icons, Visual Journey & Charts
   Zero external CDN dependencies (100% file:// safe)
   ========================================================================== */

window.WeddingCharts = (function () {
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getIcon(name, size = 20) {
    const s = size;
    const base = `width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    const icons = {
      rings: `<svg ${base}><circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M12 5l1.5 2h-3L12 5z"/></svg>`,
      church: `<svg ${base}><path d="M12 2v5M9.5 4.5h5"/><path d="M5 21V11l7-4 7 4v10"/><path d="M10 21v-5a2 2 0 0 1 4 0v5"/><path d="M3 21h18"/></svg>`,
      tent: `<svg ${base}><path d="M3 20l9-14 9 14H3z"/><path d="M12 6v14"/><path d="M9.5 20l2.5-5 2.5 5"/></svg>`,
      mic: `<svg ${base}><rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3M8 21h8"/></svg>`,
      dress: `<svg ${base}><path d="M9 3l3 3 3-3 1 5-4 2-4-2 1-5z"/><path d="M8 10l-4 11h16l-4-11"/></svg>`,
      invite: `<svg ${base}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>`,
      calendar: `<svg ${base}><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M8 14h.01M12 14h.01M16 14h.01"/></svg>`,
      sparkle: `<svg ${base}><path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z"/><path d="M19 3v3M17.5 4.5h3"/></svg>`
    };
    return icons[name] || icons.sparkle;
  }

  function renderJourneyTimeline(state) {
    const milestones = window.WeddingData.JOURNEY_MILESTONES || [];
    const tasks = state.tasks || [];

    const stepsHtml = milestones.map((m) => {
      const pTasks = tasks.filter((t) => t.phaseId === m.phaseId);
      const done = pTasks.filter((t) => t.status === 'done').length;
      const allDone = pTasks.length > 0 && done === pTasks.length;
      return `
        <div class="journey-step" data-jump-phase="${m.phaseId}" title="Nhấn để mở ${esc(m.title)}">
          <div class="journey-node" style="background:${m.color};">
            ${getIcon(m.icon, 21)}
            ${m.tag ? `<span class="journey-tag ${m.softTag ? 'soft' : ''}">${esc(m.tag)}</span>` : ''}
          </div>
          <div class="journey-title">${esc(m.title)}</div>
          <div class="journey-date">${esc(m.dateLabel)}</div>
          <div class="journey-stat ${allDone ? 'done' : ''}">${done}/${pTasks.length} việc</div>
        </div>
      `;
    }).join('');

    return `
      <div class="card journey-card">
        <div class="card-header">
          <div>
            <h2>Hành trình Đám cưới 2027</h2>
            <div class="card-header-sub">Nhấn vào từng cột mốc để mở checklist chi tiết của giai đoạn tương ứng</div>
          </div>
        </div>
        <div class="journey-scroll">
          <div class="journey-track">${stepsHtml}</div>
        </div>
      </div>
    `;
  }

  function buildDonutSvg(segments, centerVal, centerLbl) {
    const r = 52;
    const c = 2 * Math.PI * r;
    const total = segments.reduce((s, x) => s + x.value, 0);

    let offset = 0;
    const arcs = total === 0
      ? `<circle cx="68" cy="68" r="${r}" fill="none" stroke="#EAE2D6" stroke-width="18" />`
      : segments.filter((s) => s.value > 0).map((seg) => {
          const frac = seg.value / total;
          const len = Math.max(0.5, frac * c);
          const svg = `<circle cx="68" cy="68" r="${r}" fill="none" stroke="${seg.color}" stroke-width="18" stroke-dasharray="${len.toFixed(2)} ${c.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 68 68)" />`;
          offset += len;
          return svg;
        }).join('');

    return `
      <div class="donut-svg-wrap">
        <svg width="136" height="136" viewBox="0 0 136 136" aria-hidden="true">
          <circle cx="68" cy="68" r="${r}" fill="none" stroke="#F0EAE0" stroke-width="18" />
          ${arcs}
        </svg>
        <div class="donut-center">
          <div class="donut-center-val">${esc(centerVal)}</div>
          <div class="donut-center-lbl">${esc(centerLbl)}</div>
        </div>
      </div>
    `;
  }

  function renderProgressDonut(state) {
    const tasks = state.tasks || [];
    const Alerts = window.WeddingAlerts;
    let done = 0;
    let doing = 0;
    let overdue = 0;
    let todo = 0;

    tasks.forEach((t) => {
      if (t.status === 'done') done += 1;
      else if (t.status === 'doing') doing += 1;
      else {
        const d = Alerts.daysUntil(t.dueDate);
        if (d !== null && d < 0) overdue += 1;
        else todo += 1;
      }
    });

    const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
    const segments = [
      { label: 'Đã xong', value: done, color: '#2D7A5E' },
      { label: 'Đang làm', value: doing, color: '#D4AF7A' },
      { label: 'Quá hạn', value: overdue, color: '#C0392B' },
      { label: 'Chưa làm', value: todo, color: '#DFD6C7' }
    ];

    return `
      <div class="card chart-card">
        <div class="card-header">
          <div>
            <h3>Tiến độ Công việc</h3>
            <div class="card-header-sub">Tổng cộng ${tasks.length} đầu việc</div>
          </div>
        </div>
        <div class="card-pad">
          <div class="donut-layout">
            ${buildDonutSvg(segments, `${pct}%`, 'hoàn thành')}
            <div class="legend-list">
              ${segments.map((s) => `
                <div class="legend-item">
                  <div class="legend-left"><span class="legend-swatch" style="background:${s.color};"></span><span>${esc(s.label)}</span></div>
                  <div class="legend-val">${s.value}</div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderMonthlyBarChart(state) {
    const keys = ['2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07', '2027-08', '2027-09', '2027-10'];
    const labels = ['12/26', '01', '02★', '03', '04', '05', '06', '07', '08', '09★', '10'];
    const milestoneKeys = new Set(['2027-02', '2027-09']);

    const counts = keys.map((k) => {
      const list = (state.tasks || []).filter((t) => (t.dueDate || '').startsWith(k));
      return {
        key: k,
        total: list.length,
        done: list.filter((t) => t.status === 'done').length
      };
    });

    const maxVal = Math.max(1, ...counts.map((c) => c.total));
    const chartH = 112;
    const baseY = 136;
    const startX = 16;
    const stepX = 35.5;
    const barW = 20;

    const barsSvg = counts.map((c, i) => {
      const x = startX + i * stepX;
      const hTotal = c.total > 0 ? Math.max(6, (c.total / maxVal) * chartH) : 2;
      const hDone = c.done > 0 ? Math.max(4, (c.done / maxVal) * chartH) : 0;
      const isMs = milestoneKeys.has(c.key);
      const fillTotal = isMs ? '#B85C68' : '#2E5E6E';
      const fillOpacity = c.total > 0 ? (isMs ? '0.88' : '0.28') : '0.18';
      return `
        <g>
          <rect x="${x}" y="${baseY - hTotal}" width="${barW}" height="${hTotal}" rx="4" fill="${fillTotal}" fill-opacity="${fillOpacity}" />
          ${hDone > 0 ? `<rect x="${x}" y="${baseY - hDone}" width="${barW}" height="${hDone}" rx="4" fill="#2D7A5E" />` : ''}
          ${c.total > 0 ? `<text x="${x + barW / 2}" y="${baseY - hTotal - 5}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${isMs ? '#B85C68' : '#544F49'}">${c.total}</text>` : ''}
          <text x="${x + barW / 2}" y="${baseY + 16}" text-anchor="middle" font-size="10" font-weight="${isMs ? '700' : '600'}" fill="${isMs ? '#B85C68' : '#706A62'}">${labels[i]}</text>
        </g>
      `;
    }).join('');

    return `
      <div class="card chart-card">
        <div class="card-header">
          <div>
            <h3>Khối lượng việc theo Tháng</h3>
            <div class="card-header-sub">Số đầu việc đến hạn · ★ 02 (M8 Tết) &amp; 09 (Tháng cưới)</div>
          </div>
        </div>
        <div class="card-pad">
          <svg class="bar-chart-svg" viewBox="0 0 412 164" role="img" aria-label="Biểu đồ khối lượng công việc theo tháng">
            <line x1="10" y1="${baseY}" x2="402" y2="${baseY}" stroke="#E4DACB" stroke-width="1.5" />
            ${barsSvg}
          </svg>
          <div style="display:flex;gap:14px;justify-content:center;font-size:11px;color:var(--muted);margin-top:6px;">
            <span style="display:inline-flex;align-items:center;gap:5px;"><span class="legend-swatch" style="background:rgba(46,94,110,0.32);"></span>Tổng việc</span>
            <span style="display:inline-flex;align-items:center;gap:5px;"><span class="legend-swatch" style="background:#B85C68;"></span>Tháng lễ</span>
            <span style="display:inline-flex;align-items:center;gap:5px;"><span class="legend-swatch" style="background:#2D7A5E;"></span>Đã xong</span>
          </div>
        </div>
      </div>
    `;
  }

  function renderBudgetAndGuestCard(state) {
    const budget = state.budget || [];
    const groups = [
      { label: 'Thiên Ân 12/9', match: (b) => b.category.includes('Thiên Ân'), color: '#2E5E6E', value: 0 },
      { label: 'Sân lúa 04/9', match: (b) => b.category.includes('Sân lúa'), color: '#D97706', value: 0 },
      { label: 'Đám hỏi 13/2', match: (b) => b.category.includes('Đám hỏi'), color: '#C0392B', value: 0 },
      { label: 'Ảnh & Thu âm', match: (b) => b.category.includes('Pre-wedding') || b.category.includes('Thu âm'), color: '#B85C68', value: 0 },
      { label: 'Đồ cưới & Nhẫn', match: (b) => b.category.includes('Trang phục') || b.category.includes('Nhẫn') || b.category.includes('Decor'), color: '#8E44AD', value: 0 },
      { label: 'Khác & Dự phòng', match: () => true, color: '#9C723D', value: 0 }
    ];

    budget.forEach((b) => {
      const amt = (Number(b.actual) || 0) > 0 ? Number(b.actual) : (Number(b.estimated) || 0);
      const bucket = groups.find((g) => g.match(b));
      if (bucket) bucket.value += amt;
    });

    const total = groups.reduce((s, g) => s + g.value, 0);
    const totalMil = total >= 1000000 ? `${Math.round(total / 1000000)}tr` : '0đ';

    // Guest segmented bar
    const guests = state.guests || [];
    const gTotal = Math.max(1, guests.length);
    const gParts = [
      { label: 'Cô dâu', count: guests.filter((g) => g.side === 'Cô dâu').length, color: '#B85C68' },
      { label: 'Công ty', count: guests.filter((g) => g.side === 'Chú rể' && g.group === 'Công ty').length, color: '#2E5E6E' },
      { label: 'Bạn bè BH', count: guests.filter((g) => g.side === 'Chú rể' && g.group === 'Bạn bè BH').length, color: '#3B7284' },
      { label: 'Board game', count: guests.filter((g) => g.side === 'Chú rể' && g.group === 'Board game BH').length, color: '#488296' },
      { label: 'Torrecid / Khác', count: guests.filter((g) => g.side === 'Chú rể' && !['Công ty', 'Bạn bè BH', 'Board game BH'].includes(g.group)).length, color: '#D4AF7A' }
    ].filter((x) => x.count > 0);

    return `
      <div class="card chart-card">
        <div class="card-header">
          <div>
            <h3>Cơ cấu Ngân sách &amp; Khách</h3>
            <div class="card-header-sub">Phân bổ chi phí dự kiến &amp; nhóm khách mời</div>
          </div>
        </div>
        <div class="card-pad">
          <div class="donut-layout">
            ${buildDonutSvg(groups, totalMil, 'tổng dự kiến')}
            <div class="legend-list">
              ${groups.map((g) => {
                const pct = total > 0 ? Math.round((g.value / total) * 100) : 0;
                return `
                  <div class="legend-item">
                    <div class="legend-left"><span class="legend-swatch" style="background:${g.color};"></span><span>${esc(g.label)}</span></div>
                    <div class="legend-val">${pct}%</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
          <div class="guest-seg-wrap">
            <div class="guest-seg-head">
              <span>Phân bổ khách mời</span>
              <span>${guests.length} khách</span>
            </div>
            <div class="guest-seg-bar">
              ${gParts.map((p) => `<div style="width:${(p.count / gTotal) * 100}%;background:${p.color};" title="${esc(p.label)}: ${p.count}"></div>`).join('')}
            </div>
            <div class="guest-seg-legend">
              ${gParts.map((p) => `<span><i class="legend-swatch" style="background:${p.color};display:inline-block;"></i>${esc(p.label)} (${p.count})</span>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  return {
    getIcon,
    renderJourneyTimeline,
    renderProgressDonut,
    renderMonthlyBarChart,
    renderBudgetAndGuestCard
  };
})();
