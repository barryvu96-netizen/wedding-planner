/* ==========================================================================
   Wedding Planner 2027 — Smart Alerts & Duplicate Guest Detector
   ========================================================================== */

window.WeddingAlerts = (function () {
  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function parseDate(dateStr) {
    if (!dateStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
  }

  function daysUntil(dateStr) {
    const target = parseDate(dateStr);
    if (!target) return null;
    const diffMs = target.getTime() - startOfToday().getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }

  function formatMoney(n) {
    return new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + ' đ';
  }

  // Normalize Vietnamese guest name to catch duplicates like "C.Ngọc" vs "c Ngọc", "chị Như" vs "c Như"
  function normalizeGuestName(raw) {
    if (!raw) return '';
    let s = String(raw).trim().toLowerCase();
    s = s.replace(/\s+/g, ' ');
    s = s.replace(/^(chị|chi|anh|chú|chu|cô|co|em|bác|bac|dượng|cậu|mợ|bé|be)\s+/i, '');
    s = s.replace(/^(c|a)\.\s*/i, '');
    s = s.replace(/^(c|a)\s+/i, '');
    return s.trim();
  }

  function detectDuplicateGuests(guests) {
    const byKey = new Map();
    guests.forEach((g) => {
      const key = normalizeGuestName(g.name);
      if (!key) return;
      if (!byKey.has(key)) byKey.set(key, []);
      byKey.get(key).push(g);
    });

    const dupMap = {}; // guestId -> { label, sameSide, crossSide, others }
    const groups = [];

    byKey.forEach((list, key) => {
      if (list.length <= 1) return;
      const sides = new Set(list.map((g) => g.side));
      const groupsSet = new Set(list.map((g) => g.group));
      const sameSide = sides.size < list.length;
      const crossSide = sides.size > 1;

      groups.push({ key, list, sameSide, crossSide, groupsText: Array.from(groupsSet).join(' & ') });

      list.forEach((g) => {
        const others = list.filter((x) => x.id !== g.id);
        const otherLabels = Array.from(new Set(others.map((x) => (x.side !== g.side ? x.side : x.group))));
        let label = '';
        if (others.some((x) => x.side === g.side)) {
          label = `trùng ${others.find((x) => x.side === g.side).group}`;
        } else {
          label = `trùng tên ${otherLabels[0] || ''}`.trim();
        }
        dupMap[g.id] = { label, sameSide: others.some((x) => x.side === g.side), crossSide: others.some((x) => x.side !== g.side) };
      });
    });

    return { dupMap, groups };
  }

  function calcGuestHeadcount(guests, eventFilter) {
    return guests.reduce((sum, g) => {
      if (g.rsvp === 'Không đi') return sum;
      if (eventFilter === '04/09' && g.events === '12/9 Thiên Ân') return sum;
      if (eventFilter === '12/09' && g.events === '4/9 Nhà gái') return sum;
      return sum + 1 + (Number(g.plusOne) || 0);
    }, 0);
  }

  function evaluate(state) {
    const alerts = [];
    const settings = state.settings;
    const tasks = state.tasks || [];
    const guests = state.guests || [];
    const contract = state.contractChecklist || [];
    const budget = state.budget || [];
    const vendors = state.vendors || [];

    // 1. Overdue & Due Soon tasks
    const overdueTasks = [];
    const dueSoonTasks = [];
    tasks.forEach((t) => {
      if (t.status === 'done') return;
      const d = daysUntil(t.dueDate);
      if (d === null) return;
      if (d < 0) overdueTasks.push({ task: t, days: d });
      else if (d <= 14) dueSoonTasks.push({ task: t, days: d });
    });

    if (overdueTasks.length > 0) {
      const sample = overdueTasks.slice(0, 3).map((x) => x.task.title).join('; ');
      alerts.push({
        id: 'a-overdue',
        severity: 'critical',
        category: 'Quá hạn',
        title: `Có ${overdueTasks.length} công việc đã quá hạn chót!`,
        desc: `Cần xử lý ngay: ${sample}${overdueTasks.length > 3 ? ` và ${overdueTasks.length - 3} việc khác.` : '.'}`,
        targetTab: 'timeline',
        actionLabel: 'Xem Timeline'
      });
    }

    if (dueSoonTasks.length > 0) {
      alerts.push({
        id: 'a-duesoon',
        severity: 'warning',
        category: 'Sắp đến hạn',
        title: `${dueSoonTasks.length} công việc sẽ đến hạn trong 14 ngày tới`,
        desc: `Gần nhất: "${dueSoonTasks.sort((a, b) => a.days - b.days)[0].task.title}" (còn ${dueSoonTasks[0].days} ngày).`,
        targetTab: 'timeline',
        actionLabel: 'Mở Timeline'
      });
    }

    // 2. Mùng 8 Tết urgency
    const daysM8 = daysUntil(settings.milestone1Date);
    const p1Open = tasks.filter((t) => t.phaseId === 'p1' && t.status !== 'done');
    if (p1Open.length > 0 && daysM8 !== null && daysM8 <= 60 && daysM8 >= -7) {
      alerts.push({
        id: 'a-mung8',
        severity: daysM8 <= 30 ? 'critical' : 'warning',
        category: 'Mùng 8 Tết',
        title: `Còn ${p1Open.length} việc Dạm ngõ & Đám hỏi chưa xong (còn ${daysM8} ngày)`,
        desc: 'Đám hỏi rơi vào Mùng 8 Tết Âm (13/02/2027) — cần chốt mâm quả, áo dài, bê tráp & xe trước Tết!',
        targetTab: 'phases',
        targetPhase: 'p1',
        actionLabel: 'Mở GĐ 1'
      });
    }

    // 3. Critical blockers: Giáo lý, Rao hôn phối, ĐKKH, Hợp đồng Thiên Ân, Pre-wedding, Thu âm
    const churchOpen = tasks.filter((t) => t.phaseId === 'p2' && t.critical && t.status !== 'done');
    if (churchOpen.length > 0) {
      alerts.push({
        id: 'a-church',
        severity: 'critical',
        category: 'Lễ Nhà thờ',
        title: `Còn ${churchOpen.length} thủ tục bắt buộc cho Lễ Nhà thờ 12/09 (6h sáng)`,
        desc: 'Chú ý: Giáo lý hôn nhân, Giấy Rửa tội/Thêm sức (hạn 6 tháng), Đăng ký kết hôn và Rao hôn phối 3 Chúa Nhật.',
        targetTab: 'phases',
        targetPhase: 'p2',
        actionLabel: 'Mở GĐ 2'
      });
    }

    const preWeddingOpen = tasks.filter((t) => (t.tags || []).includes('pre-wedding') && t.critical && t.status !== 'done');
    if (preWeddingOpen.length > 0) {
      const daysM2 = daysUntil(settings.milestone2Date);
      alerts.push({
        id: 'a-prewedding',
        severity: daysM2 !== null && daysM2 <= 120 ? 'critical' : 'warning',
        category: 'Ảnh cưới',
        title: `Còn ${preWeddingOpen.length} mốc quan trọng về Chụp ảnh cưới & Phóng sự chưa xong`,
        desc: 'Nên chụp Pre-wedding trước 3–4 tháng (tháng 5–6/2027) để kịp chỉnh sửa, in ảnh cổng 60x90 và làm slide LED.',
        targetTab: 'phases',
        targetPhase: 'p4',
        actionLabel: 'Mở GĐ 4'
      });
    }

    const songOpen = tasks.filter((t) => (t.tags || []).includes('song-walk') && t.critical && t.status !== 'done');
    if (songOpen.length > 0) {
      const daysM3 = daysUntil(settings.milestone3Date);
      alerts.push({
        id: 'a-song',
        severity: daysM3 !== null && daysM3 <= 45 ? 'critical' : 'warning',
        category: 'Thu âm hát',
        title: `Tiết mục Thu âm & Hát dẫn cô dâu còn ${songOpen.length} bước quan trọng chưa xong`,
        desc: 'Đừng quên thu âm 2 bản (Full Vocal + Beat), chép USB dự phòng và Rehearsal với kỹ thuật Thiên Ân!',
        targetTab: 'phases',
        targetPhase: 'p4',
        actionLabel: 'Mở GĐ 4'
      });
    }

    // 4. Sân lúa rainy season risk
    const sanLuaOpen = tasks.filter((t) => (t.tags || []).includes('san-lua-risk') && t.status !== 'done');
    if (sanLuaOpen.length > 0) {
      alerts.push({
        id: 'a-sanlua',
        severity: sanLuaOpen.length >= 6 ? 'warning' : 'info',
        category: 'Rủi ro mùa mưa',
        title: `Tiệc Sân lúa 04/09 còn ${sanLuaOpen.length} hạng mục phòng ngừa mưa/điện/sàn chưa xong`,
        desc: 'Tháng 9 cao điểm mưa: cần kiểm tra kỹ rạp chống dột, bạt vây, lót sàn chống lầy, máy phát & WC di động.',
        targetTab: 'phases',
        targetPhase: 'p3',
        actionLabel: 'Mở GĐ 3'
      });
    }

    // 5. Thiên Ân Contract Checklist
    const contractDone = contract.filter((c) => c.checked).length;
    if (contractDone < contract.length) {
      alerts.push({
        id: 'a-contract',
        severity: contractDone === 0 ? 'warning' : 'info',
        category: 'Hợp đồng',
        title: `Checklist chốt hợp đồng Thiên Ân còn ${contract.length - contractDone}/${contract.length} câu hỏi chưa chốt`,
        desc: 'Hãy đối chiếu đầy đủ về MC, âm nhạc, phụ phí decor, nước uống, bàn dự phòng, bãi xe & ưu đãi trước khi ký.',
        targetTab: 'venues',
        targetSub: 'contract',
        actionLabel: 'Chốt hợp đồng'
      });
    }

    // 6. Guest duplicates, capacity & seating
    const dupInfo = detectDuplicateGuests(guests);
    const sameSideGroups = dupInfo.groups.filter((g) => g.sameSide);
    if (sameSideGroups.length > 0) {
      const names = sameSideGroups.map((g) => g.list[0].name).join(', ');
      alerts.push({
        id: 'a-guest-dup',
        severity: 'warning',
        category: 'Khách mời',
        title: `Phát hiện ${sameSideGroups.length} tên có khả năng trùng ngay trong cùng bên (${names})`,
        desc: `Ngoài ra còn ${dupInfo.groups.filter((g) => g.crossSide).length} nhóm trùng tên giữa Cô dâu & Chú rể — nên ghi rõ họ/nhóm để khỏi phát nhầm thiệp.`,
        targetTab: 'guests',
        actionLabel: 'Kiểm tra khách'
      });
    }

    const headcount12 = calcGuestHeadcount(guests, '12/09');
    const capacity12 = (Number(settings.plannedTablesThienAn) || 0) * (Number(settings.guestsPerTable) || 10);
    if (capacity12 > 0 && headcount12 > capacity12) {
      alerts.push({
        id: 'a-tables-over',
        severity: 'critical',
        category: 'Lệch bàn',
        title: `Khách dự tiệc 12/09 (${headcount12} người) vượt quá sức chứa đã dự trù (${capacity12} chỗ)!`,
        desc: `Bạn đang dự trù ${settings.plannedTablesThienAn} bàn (${settings.guestsPerTable} khách/bàn). Cần tăng số bàn tại Thiên Ân.`,
        targetTab: 'guests',
        actionLabel: 'Xếp bàn'
      });
    }

    const unseated = guests.filter((g) => g.rsvp !== 'Không đi' && !String(g.table || '').trim()).length;
    const daysM3 = daysUntil(settings.milestone3Date);
    if (unseated > 0 && daysM3 !== null && daysM3 <= 45) {
      alerts.push({
        id: 'a-unseated',
        severity: 'warning',
        category: 'Xếp bàn',
        title: `Còn ${unseated} khách mời chưa được gán số bàn`,
        desc: 'Sắp tới ngày cưới, hãy gom nhóm khách theo bàn để gửi sơ đồ cho nhà hàng Thiên Ân.',
        targetTab: 'guests',
        actionLabel: 'Gán bàn'
      });
    }

    // 7. Budget cross-checks
    const totalEstimated = budget.reduce((s, b) => s + (Number(b.estimated) || 0), 0);
    const totalActual = budget.reduce((s, b) => s + (Number(b.actual) || 0), 0);
    const effectiveTotal = totalActual > 0 ? Math.max(totalActual, budget.reduce((s, b) => s + ((Number(b.actual) || 0) > 0 ? Number(b.actual) : Number(b.estimated)), 0)) : totalEstimated;
    const targetBudget = Number(settings.targetBudget) || 0;

    if (targetBudget > 0 && effectiveTotal > targetBudget) {
      alerts.push({
        id: 'a-budget-over',
        severity: 'critical',
        category: 'Ngân sách',
        title: `Tổng dự kiến/thực tế (${formatMoney(effectiveTotal)}) đang vượt mục tiêu (${formatMoney(targetBudget)})`,
        desc: `Chênh lệch vượt ${formatMoney(effectiveTotal - targetBudget)}. Hãy rà soát lại các khoản lớn hoặc nâng ngân sách mục tiêu.`,
        targetTab: 'budget',
        actionLabel: 'Mở Ngân sách'
      });
    }

    // 8. Critical vendors not booked
    const unbookedVendors = vendors.filter((v) => v.critical && (v.status === 'chua-tim' || v.status === 'dang-khao-sat'));
    if (unbookedVendors.length > 0) {
      alerts.push({
        id: 'a-vendors',
        severity: 'warning',
        category: 'Vendor',
        title: `${unbookedVendors.length} nhà cung cấp thiết yếu vẫn chưa chốt/đặt cọc`,
        desc: unbookedVendors.slice(0, 4).map((v) => v.role).join(', ') + (unbookedVendors.length > 4 ? '...' : '.'),
        targetTab: 'venues',
        targetSub: 'vendors',
        actionLabel: 'Quản lý Vendor'
      });
    }

    // Info tips
    const vegCount = guests.filter((g) => g.vegetarian).length;
    if (vegCount > 0) {
      alerts.push({
        id: 'a-veg',
        severity: 'info',
        category: 'Gợi ý',
        title: `Có ${vegCount} khách ghi chú ăn chay`,
        desc: 'Nhớ báo trước cho dịch vụ nấu tiệc sân lúa (04/09) và Thiên Ân Palace (12/09) để chuẩn bị mâm/suất chay riêng.',
        targetTab: 'guests',
        actionLabel: 'Xem danh sách'
      });
    }

    const order = { critical: 0, warning: 1, info: 2 };
    alerts.sort((a, b) => order[a.severity] - order[b.severity]);
    return alerts;
  }

  return {
    daysUntil,
    formatMoney,
    normalizeGuestName,
    detectDuplicateGuests,
    calcGuestHeadcount,
    evaluate
  };
})();
