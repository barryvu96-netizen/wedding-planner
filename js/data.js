/* ==========================================================================
   Wedding Planner 2027 — Default Data
   Includes all real data from E:\WEDDING:
   - 74 Guests from Khách mời đám cưới/danh_sach_khach_moi.html
   - 22 Contract checklist items from Tong_Hop_Luu_Y_Chot_Hop_Dong_Nha_Hang_Cuoi.docx
   - 12 Biên Hòa venues from Nha_Hang_Tiec_Cuoi_Bien_Hoa.xlsx
   ========================================================================== */

window.WeddingData = (function () {
  const DEFAULT_SETTINGS = {
    brideName: 'Cô dâu',
    groomName: 'Chú rể',
    milestone1Date: '2027-02-13', // Mùng 8 Tết Âm 2027 (Thứ Bảy)
    milestone1Label: 'Dạm ngõ & Đám hỏi (Mùng 8 Tết)',
    milestone2Date: '2027-09-04', // Thứ Bảy
    milestone2Label: 'Vu Quy & Tiệc Sân Lúa (Nhà gái)',
    milestone3Date: '2027-09-12', // Chủ Nhật
    milestone3Label: 'Nhà thờ 6h · Nhà trai 10h · Thiên Ân 17h',
    targetBudget: 300000000,
    plannedTablesNhaGai: 25,
    plannedTablesThienAn: 35,
    guestsPerTable: 10,
    driveScriptUrl: '',
    driveSecret: ''
  };

  const PHASES = [
    {
      id: 'p1',
      icon: 'rings',
      shortTitle: 'GĐ 1 · Đám hỏi',
      title: 'Giai đoạn 1: Dạm ngõ & Đám hỏi (Mùng 8 Tết Âm 2027)',
      timeframe: '12/2026 – 13/02/2027',
      color: '#C0392B',
      startMonth: 0, // 0 = 12/2026
      endMonth: 2,   // 2 = 02/2027
      tip: '⚠️ Mốc Mùng 8 Tết Âm (13/02/2027) nằm ngay sau Tết Nguyên Đán! Nhiều tiệm mâm quả, hoa tươi, áo dài, xe cộ và thợ chụp ảnh nghỉ Tết hoặc tăng giá — hãy đặt trước Tết ít nhất 3–4 tuần và xác nhận lịch mở cửa ngày Mùng 7–8.'
    },
    {
      id: 'p2',
      icon: 'church',
      shortTitle: 'GĐ 2 · Nhà thờ & Pháp lý',
      title: 'Giai đoạn 2: Giấy tờ Pháp lý & Lễ Hôn Phối Nhà Thờ (12/09 · 06:00)',
      timeframe: '01/2027 – 08/2027',
      color: '#2E5E6E',
      startMonth: 1,
      endMonth: 8,
      tip: '⛪ Lễ cưới nhà thờ lúc 06:00 sáng tại nhà trai cần hoàn tất Giáo lý hôn nhân, Giấy Rửa tội/Thêm sức (trích lục trong vòng 6 tháng), hồ sơ hôn phối với Cha xứ và Rao hôn phối 3 Chúa Nhật liên tiếp. Không nên đợi sát tháng 8 mới làm!'
    },
    {
      id: 'p3',
      icon: 'tent',
      shortTitle: 'GĐ 3 · Địa điểm & Tiệc',
      title: 'Giai đoạn 3: Tiệc Sân Lúa Nhà Gái (04/09) & Nhà Hàng Thiên Ân (12/09)',
      timeframe: '01/2027 – 08/2027',
      color: '#9C723D',
      startMonth: 1,
      endMonth: 8,
      tip: '🌧️ Tiệc trưa 04/09 tổ chức tại sân lúa tháng 9 là CAO ĐIỂM MÙA MƯA: bắt buộc kiểm tra rạp chống dột, bạt vây kín, lót sàn/thảm chống lầy, nguồn điện dự phòng/máy phát, WC di động và lối thoát nước. Với Thiên Ân Palace, đối chiếu đủ 22 câu hỏi hợp đồng ở Tab Nhà hàng.'
    },
    {
      id: 'p4',
      icon: 'mic',
      shortTitle: 'GĐ 4 · Ảnh & Thu âm',
      title: 'Giai đoạn 4: Chụp ảnh Pre-wedding, Phóng sự & Thu âm bài hát dẫn cô dâu',
      timeframe: '03/2027 – 09/2027',
      color: '#B85C68',
      startMonth: 3,
      endMonth: 9,
      tip: '🎤 Nên chụp Pre-wedding trước 3–4 tháng (tháng 5–6/2027) để kịp chỉnh sửa, in ảnh cổng 60x90 dùng chung cho cả 04/09 & 12/09 và làm slide 16:9 chiếu LED. Với bài hát dẫn cô dâu lên sân khấu, hãy thu sẵn 2 bản (Full Vocal + Beat), lưu USB + điện thoại + Drive và tổng duyệt với kỹ thuật Thiên Ân!'
    },
    {
      id: 'p5',
      icon: 'dress',
      shortTitle: 'GĐ 5 · Trang phục & Xe',
      title: 'Giai đoạn 5: Trang phục, Makeup, Nhẫn cưới, Xe hoa & Decor Gia tiên',
      timeframe: '04/2027 – 08/2027',
      color: '#8E44AD',
      startMonth: 4,
      endMonth: 8,
      tip: '⏰ Ngày 12/09 có lễ nhà thờ lúc 06:00 sáng nên ekip Makeup phải đến từ 03:30–04:00 sáng — nhớ thỏa thuận rõ phụ phí dậy sớm và đặt đồ ăn sáng nhẹ. Váy cưới làm lễ nhà thờ nên có tay/vai kín đáo hoặc kèm áo choàng ren.'
    },
    {
      id: 'p6',
      icon: 'invite',
      shortTitle: 'GĐ 6 · Thiệp & Khách',
      title: 'Giai đoạn 6: Thiệp cưới, Chốt Khách mời & Sơ đồ bàn',
      timeframe: '06/2027 – 09/2027',
      color: '#2D7A5E',
      startMonth: 6,
      endMonth: 9,
      tip: '💌 Nên tách rõ thông tin thiệp (hoặc kẹp 2 tờ mời riêng) cho tiệc 04/09 Sân lúa nhà gái và 12/09 Thiên Ân Palace để tránh khách đi nhầm ngày/địa điểm. Luôn kèm link Google Maps chỉ đường vào sân lúa!'
    },
    {
      id: 'p7',
      icon: 'calendar',
      shortTitle: 'GĐ 7 · Chốt & 3 Ngày Lễ',
      title: 'Giai đoạn 7: Phòng tân hôn, Chốt 1 tuần trước cưới, Emergency Kit & Kịch bản',
      timeframe: '08/2027 – 12/09/2027',
      color: '#D97706',
      startMonth: 8,
      endMonth: 9,
      tip: '🎒 Chỉ định 1 người thân đáng tin cậy làm điều phối hiện trường trong ngày lễ để thay cô dâu chú rể nghe điện thoại vendor, giữ nhẫn cưới và trông thùng tiền mừng. Đừng quên túi cứu hộ ngày cưới (kim chỉ, băng cá nhân, nước + ống hút, giày bệt, sạc dự phòng).'
    },
    {
      id: 'p8',
      icon: 'sparkle',
      shortTitle: 'GĐ 8 · Sau Cưới',
      title: 'Giai đoạn 8: Hoàn tất sau Đám Cưới',
      timeframe: '13/09/2027 – 10/2027',
      color: '#5D6D7E',
      startMonth: 9,
      endMonth: 10,
      tip: '✅ Kiểm đếm và ghi sổ mừng cưới rõ ràng để tiện cảm ơn và đáp lễ sau này; thanh toán dứt điểm công nợ vendor/nhà hàng và giữ lại hóa đơn/biên nhận.'
    }
  ];

  const JOURNEY_MILESTONES = [
    { id: 'jm1', title: 'Dạm ngõ & Đám hỏi', dateLabel: '13/02/2027 · M8 Tết', icon: 'rings', phaseId: 'p1', color: '#C0392B', tag: 'Gấp' },
    { id: 'jm2', title: 'Giáo lý & Nhà thờ', dateLabel: '01 – 08/2027', icon: 'church', phaseId: 'p2', color: '#2E5E6E' },
    { id: 'jm3', title: 'Thiên Ân & Sân lúa', dateLabel: '02 – 07/2027', icon: 'tent', phaseId: 'p3', color: '#9C723D' },
    { id: 'jm4', title: 'Ảnh cưới & Thu âm', dateLabel: '05 – 08/2027', icon: 'mic', phaseId: 'p4', color: '#B85C68' },
    { id: 'jm5', title: 'Thiệp & Khách mời', dateLabel: '06 – 08/2027', icon: 'invite', phaseId: 'p6', color: '#2D7A5E' },
    { id: 'jm6', title: 'Vu Quy Sân Lúa', dateLabel: '04/09/2027 · Trưa', icon: 'calendar', phaseId: 'p7', color: '#D97706', tag: 'Nhà gái', softTag: true },
    { id: 'jm7', title: 'Nhà thờ & Thiên Ân', dateLabel: '12/09/2027 · 6h–17h', icon: 'sparkle', phaseId: 'p7', color: '#2E5E6E', tag: 'Chính lễ', softTag: true }
  ];

  const OWNERS = ['2 Bên', 'Cô dâu', 'Chú rể', 'Nhà gái', 'Nhà trai'];

  const DEFAULT_TASKS = [
    // GĐ 1: Dạm ngõ & Đám hỏi (Mùng 8 Tết Âm - 13/02/2027)
    { id: 't101', phaseId: 'p1', title: 'Chốt giờ đẹp, thành phần 2 họ & kịch bản Dạm ngõ gộp Đám hỏi', dueDate: '2027-01-10', owner: '2 Bên', critical: true, tags: ['mung8-tet'], status: 'todo', note: 'Mùng 8 Tết Âm rơi vào Thứ Bảy 13/02/2027.' },
    { id: 't102', phaseId: 'p1', title: 'Đặt mâm quả cưới hỏi (6 hoặc 8 mâm: trầu cau, trà rượu, bánh, trái cây, xôi gà/heo quay)', dueDate: '2027-01-20', owner: 'Nhà trai', critical: true, tags: ['mung8-tet'], status: 'todo', note: 'Chốt rõ tiệm có mở cửa làm mâm quả ngày Mùng 8 Tết không.' },
    { id: 't103', phaseId: 'p1', title: 'Chuẩn bị tiền nạp tài (lễ đen) & nữ trang/vàng sính lễ đám hỏi', dueDate: '2027-02-05', owner: 'Nhà trai', critical: true, tags: ['mung8-tet'], status: 'todo', note: 'Chuẩn bị phong bì đỏ lịch sự và kiểm tra số lượng theo thỏa thuận 2 nhà.' },
    { id: 't104', phaseId: 'p1', title: 'Thuê/may áo dài đám hỏi cho cô dâu, chú rể & bố mẹ 2 bên', dueDate: '2027-01-22', owner: '2 Bên', critical: false, tags: ['mung8-tet'], status: 'todo', note: 'Nhận đồ trước kỳ nghỉ Tết để tránh tiệm đóng cửa.' },
    { id: 't105', phaseId: 'p1', title: 'Lập đội bê tráp nam/nữ (mỗi bên 6–8 người) & chuẩn bị đồng phục + phong bì lì xì trao duyên', dueDate: '2027-02-03', owner: '2 Bên', critical: true, tags: ['mung8-tet'], status: 'todo', note: 'Lì xì đầu năm nên chuẩn bị tiền mới.' },
    { id: 't106', phaseId: 'p1', title: 'Đặt trang trí bàn gia tiên & backdrop đám hỏi nhà gái', dueDate: '2027-01-25', owner: 'Nhà gái', critical: false, tags: ['mung8-tet'], status: 'todo', note: 'Xác nhận ngày lắp đặt chiều Mùng 7 Tết.' },
    { id: 't107', phaseId: 'p1', title: 'Đặt xe chở họ nhà trai đi ăn hỏi (xe 16–29 chỗ hoặc xe gia đình)', dueDate: '2027-01-25', owner: 'Nhà trai', critical: false, tags: ['mung8-tet'], status: 'todo', note: 'Lưu ý giá xe dịp Tết và xác nhận giờ xuất phát.' },
    { id: 't108', phaseId: 'p1', title: 'Chỉ định người đại diện 2 họ phát biểu (ông/bác chủ hôn) & tập duyệt lời phát biểu', dueDate: '2027-02-05', owner: '2 Bên', critical: false, tags: ['mung8-tet'], status: 'todo', note: '' },
    { id: 't109', phaseId: 'p1', title: 'Đặt thợ chụp ảnh & Makeup cô dâu ngày đám hỏi (Mùng 8 Tết)', dueDate: '2027-01-20', owner: 'Cô dâu', critical: false, tags: ['mung8-tet'], status: 'todo', note: 'Xác nhận phụ phí Tết trước khi cọc.' },
    { id: 't110', phaseId: 'p1', title: 'Chuẩn bị mâm cơm thân mật / tiệc trà đón họ nhà trai sau lễ', dueDate: '2027-02-07', owner: 'Nhà gái', critical: false, tags: ['mung8-tet'], status: 'todo', note: 'Tính đủ số lượng người bê tráp + họ nhà trai.' },

    // GĐ 2: Giấy tờ Pháp lý & Lễ Nhà thờ (12/09 06:00)
    { id: 't201', phaseId: 'p2', title: 'Đăng ký & hoàn thành lớp Giáo lý Hôn nhân (nhận chứng chỉ)', dueDate: '2027-05-01', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: 'Nên đăng ký học sớm từ tháng 1–3/2027 để có chứng chỉ đúng hạn làm hồ sơ.' },
    { id: 't202', phaseId: 'p2', title: 'Xin trích lục Giấy Rửa tội & Thêm sức (còn hạn trong vòng 6 tháng trước ngày cưới)', dueDate: '2027-06-15', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: 'Nếu cưới 12/09/2027 thì trích lục sau tháng 03/2027 là đẹp nhất.' },
    { id: 't203', phaseId: 'p2', title: 'Xin Giấy xác nhận tình trạng độc thân tại phường/xã (phục vụ ĐKKH dân sự & nhà thờ)', dueDate: '2027-06-20', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: 'Cả cô dâu và chú rể đều cần bản riêng.' },
    { id: 't204', phaseId: 'p2', title: 'Đi khám sức khỏe tiền hôn nhân (khuyến khích)', dueDate: '2027-05-30', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: 'Kiểm tra tổng quát và sức khỏe sinh sản.' },
    { id: 't205', phaseId: 'p2', title: 'Nộp hồ sơ & Đăng ký kết hôn dân sự tại UBND phường/xã', dueDate: '2027-07-15', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: 'Nhiều giáo xứ yêu cầu có giấy ĐKKH dân sự trước khi cử hành bí tích hôn phối.' },
    { id: 't206', phaseId: 'p2', title: 'Gặp Cha xứ 2 bên nộp hồ sơ hôn phối & đặt lịch lễ nhà thờ lúc 06:00 ngày 12/09/2027', dueDate: '2027-07-20', owner: 'Nhà trai', critical: true, tags: ['church'], status: 'todo', note: 'Hỏi rõ nếu cần giấy giới thiệu từ giáo xứ cô dâu.' },
    { id: 't207', phaseId: 'p2', title: 'Hoàn tất Rao hôn phối đủ 3 Chúa Nhật liên tiếp tại giáo xứ 2 bên', dueDate: '2027-08-29', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: 'Theo dõi ngày rao đầu tiên khoảng đầu tháng 8/2027.' },
    { id: 't208', phaseId: 'p2', title: 'Chốt 2 người làm chứng lễ nhà thờ (chuẩn bị CCCD/thông tin theo yêu cầu giáo xứ)', dueDate: '2027-08-15', owner: '2 Bên', critical: true, tags: ['church'], status: 'todo', note: '' },
    { id: 't209', phaseId: 'p2', title: 'Sắp xếp ca đoàn, người đọc Sách Thánh, người dâng lễ vật & giúp lễ 6h sáng', dueDate: '2027-08-20', owner: 'Nhà trai', critical: false, tags: ['church'], status: 'todo', note: 'Nhắc ca đoàn có mặt từ 05:30 sáng.' },
    { id: 't210', phaseId: 'p2', title: 'Đặt hoa trang trí cung thánh/bàn thờ & ghế ngồi nhà thờ (nếu ghép cặp cưới khác thì chia chi phí)', dueDate: '2027-08-25', owner: 'Nhà trai', critical: false, tags: ['church'], status: 'todo', note: '' },
    { id: 't211', phaseId: 'p2', title: 'Hỏi quy định chụp ảnh/quay phim & vị trí đứng trong nhà thờ để dặn ekip', dueDate: '2027-08-25', owner: 'Chú rể', critical: false, tags: ['church'], status: 'todo', note: 'Một số nhà thờ hạn chế lên cung thánh khi làm lễ.' },

    // GĐ 3: Địa điểm - Tiệc Sân Lúa (04/09) & Nhà hàng Thiên Ân (12/09)
    { id: 't301', phaseId: 'p3', title: '[Sân lúa 04/09] Khảo sát mặt bằng sân lúa, đo diện tích dựng rạp, bếp nấu & lối vào xe tải', dueDate: '2027-04-15', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: 'Kiểm tra độ bằng phẳng và khả năng thoát nước khi mưa lớn.' },
    { id: 't302', phaseId: 'p3', title: '[Sân lúa 04/09] Thuê rạp cưới chống dột, khung kèo chắc chắn & bạt vây kín chống mưa tạt', dueDate: '2027-06-01', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: '⚠️ Tháng 9 là mùa mưa! Yêu cầu bạt mới, có rãnh/bạt nối chống dột giữa các nhịp rạp.' },
    { id: 't303', phaseId: 'p3', title: '[Sân lúa 04/09] Phương án lót sàn/thảm/ván chống lầy & bùn đất', dueDate: '2027-07-01', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: 'Tránh khách mang giày cao gót bị lún hoặc trơn trượt.' },
    { id: 't304', phaseId: 'p3', title: '[Sân lúa 04/09] Kéo điện tải lớn (hoặc thuê máy phát điện dự phòng) cho rạp, đèn, loa & bếp', dueDate: '2027-07-15', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: 'Kiểm tra đường dây an toàn, bọc chống nước ở các mối nối.' },
    { id: 't305', phaseId: 'p3', title: '[Sân lúa 04/09] Thuê nhà vệ sinh di động / bố trí WC sạch sẽ gần khu vực sân lúa', dueDate: '2027-07-20', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: 'Trang bị giấy, nước rửa tay, đèn chiếu sáng.' },
    { id: 't306', phaseId: 'p3', title: '[Sân lúa 04/09] Đảm bảo nguồn nước sạch & khu sơ chế/nấu ăn có mái che riêng cho đội bếp', dueDate: '2027-08-01', owner: 'Nhà gái', critical: false, tags: ['san-lua-risk'], status: 'todo', note: '' },
    { id: 't307', phaseId: 'p3', title: '[Sân lúa 04/09] Đặt quạt công nghiệp / quạt hơi nước cho tiệc trưa nắng hoặc oi bức sau mưa', dueDate: '2027-08-01', owner: 'Nhà gái', critical: false, tags: ['san-lua-risk'], status: 'todo', note: '' },
    { id: 't308', phaseId: 'p3', title: '[Sân lúa 04/09] Thuê dịch vụ nấu tiệc tư gia: chốt thực đơn, số bàn, chén đũa, bàn ghế, nhân viên phục vụ', dueDate: '2027-06-15', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: 'Thỏa thuận rõ bàn dự phòng, nước ngọt/bia dư có được trả lại không.' },
    { id: 't309', phaseId: 'p3', title: '[Sân lúa 04/09] Bố trí bãi đậu xe máy/ô tô, người trông xe & bảng chỉ dẫn từ đường lớn vào sân lúa', dueDate: '2027-08-10', owner: 'Nhà gái', critical: false, tags: ['san-lua-risk'], status: 'todo', note: 'Gắn kèm ghim Google Maps lên thiệp cưới.' },
    { id: 't310', phaseId: 'p3', title: '[Sân lúa 04/09] Đặt âm thanh, ánh sáng, sân khấu nhỏ & MC cho tiệc trưa nhà gái', dueDate: '2027-07-15', owner: 'Nhà gái', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't311', phaseId: 'p3', title: '[Sân lúa 04/09] Thông báo hàng xóm / chính quyền địa phương & lên phương án thu dọn rác sau tiệc', dueDate: '2027-08-25', owner: 'Nhà gái', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't312', phaseId: 'p3', title: '[Thiên Ân 12/09] Khảo sát thực tế sảnh Thiên Ân Palace (Sảnh 1/2/3), WC & phòng cô dâu', dueDate: '2027-02-28', owner: '2 Bên', critical: true, tags: ['venue'], status: 'todo', note: 'Nhớ ghi âm & ghi chép buổi trao đổi theo checklist hợp đồng!' },
    { id: 't313', phaseId: 'p3', title: '[Thiên Ân 12/09] Rà soát & chốt hợp đồng theo đủ 22 hạng mục (Tab Nhà hàng)', dueDate: '2027-03-15', owner: '2 Bên', critical: true, tags: ['venue'], status: 'todo', note: 'Kiểm tra kỹ ưu đãi tháng, điều khoản dời lịch & phí phát sinh ngoài giờ.' },
    { id: 't314', phaseId: 'p3', title: '[Thiên Ân 12/09] Thanh toán tiền đặt cọc đợt 1 cho Thiên Ân Palace & giữ biên lai', dueDate: '2027-03-20', owner: 'Nhà trai', critical: true, tags: ['venue'], status: 'todo', note: '' },
    { id: 't315', phaseId: 'p3', title: '[Thiên Ân 12/09] Đăng ký ăn thử (test món) tại Thiên Ân Palace', dueDate: '2027-07-10', owner: '2 Bên', critical: false, tags: ['venue'], status: 'todo', note: 'Đánh giá khẩu phần và độ nêm nếm từng món.' },
    { id: 't316', phaseId: 'p3', title: '[Thiên Ân 12/09] Chốt thực đơn mặn, suất ăn chay, loại nước uống & quy định bàn dự phòng', dueDate: '2027-08-15', owner: '2 Bên', critical: true, tags: ['venue'], status: 'todo', note: 'Lưu ý quy tắc 10 bàn có 1 bàn dự phòng.' },

    // GĐ 4: Chụp ảnh Pre-wedding, Phóng sự & Thu âm bài hát dẫn cô dâu
    { id: 't401', phaseId: 'p4', title: '[Pre-wedding] Tìm hiểu, xem album mẫu & chọn Studio chụp ảnh cưới', dueDate: '2027-04-15', owner: '2 Bên', critical: true, tags: ['pre-wedding'], status: 'todo', note: 'So sánh gói chụp studio vs ngoại cảnh (Biên Hòa/TP.HCM/Đà Lạt).' },
    { id: 't402', phaseId: 'p4', title: '[Pre-wedding] Lên concept, chọn trang phục & đặt lịch chụp Pre-wedding', dueDate: '2027-05-01', owner: '2 Bên', critical: false, tags: ['pre-wedding'], status: 'todo', note: '' },
    { id: 't403', phaseId: 'p4', title: '[Pre-wedding] Thực hiện buổi chụp ảnh cưới (nên xong trước 3–4 tháng)', dueDate: '2027-06-15', owner: '2 Bên', critical: true, tags: ['pre-wedding'], status: 'todo', note: 'Chụp sớm để kịp chỉnh sửa, in ấn trước tiệc 04/09.' },
    { id: 't404', phaseId: 'p4', title: '[Pre-wedding] Chọn ảnh, duyệt file chỉnh sửa (retouch) & duyệt layout album', dueDate: '2027-07-10', owner: '2 Bên', critical: false, tags: ['pre-wedding'], status: 'todo', note: '' },
    { id: 't405', phaseId: 'p4', title: '[Pre-wedding] Nhận ảnh cổng 60x90 + chân đế (dùng cho cả 04/09 & 12/09), album & 10–15 ảnh để bàn Gallery', dueDate: '2027-08-15', owner: '2 Bên', critical: true, tags: ['pre-wedding'], status: 'todo', note: 'Hỏi Thiên Ân xem bàn Gallery có sẵn khung ảnh chưa.' },
    { id: 't406', phaseId: 'p4', title: '[Pre-wedding] Xuất slide ảnh/video Pre-wedding tỷ lệ 16:9 chiếu màn hình LED Thiên Ân', dueDate: '2027-08-25', owner: 'Chú rể', critical: false, tags: ['pre-wedding'], status: 'todo', note: 'Kiểm tra độ phân giải MP4 Full HD trước khi giao nhà hàng.' },
    { id: 't407', phaseId: 'p4', title: '[Phóng sự cưới] Đặt ekip chụp ảnh & quay phim cho 04/09 (Sân lúa) và 12/09 (Nhà thờ 6h + Nhà trai + Thiên Ân)', dueDate: '2027-05-20', owner: '2 Bên', critical: true, tags: ['pre-wedding'], status: 'todo', note: 'Báo rõ giờ bắt đầu sớm (04:30–05:00 sáng ngày 12/09).' },
    { id: 't408', phaseId: 'p4', title: '[Phóng sự cưới] Lập danh sách ảnh bắt buộc (shot list: bố mẹ, bạn bè, chi tiết nhẫn, khoảnh khắc hát dẫn cô dâu)', dueDate: '2027-08-28', owner: 'Cô dâu', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't409', phaseId: 'p4', title: '[Thu âm & Hát] Chọn bài hát dẫn cô dâu lên sân khấu & xác định tone phù hợp', dueDate: '2027-06-30', owner: 'Chú rể', critical: true, tags: ['song-walk'], status: 'todo', note: 'Chọn đoạn/bản dài khoảng 2,5–3,5 phút khớp thời gian bước từ cửa sảnh lên sân khấu.' },
    { id: 't410', phaseId: 'p4', title: '[Thu âm & Hát] Tập luyện bài hát thuần thục (nhịp vào, lấy hơi, điểm cao trào)', dueDate: '2027-07-20', owner: 'Chú rể', critical: false, tags: ['song-walk'], status: 'todo', note: '' },
    { id: 't411', phaseId: 'p4', title: '[Thu âm & Hát] Đặt phòng thu âm, thu vocal & mix/master 2 bản (Full Vocal + Beat)', dueDate: '2027-08-05', owner: 'Chú rể', critical: true, tags: ['song-walk'], status: 'todo', note: 'Bản Full Vocal để hát đè an toàn chống run/hụt hơi; bản Beat dùng nếu muốn hát live hoàn toàn.' },
    { id: 't412', phaseId: 'p4', title: '[Thu âm & Hát] Lưu file WAV/MP3 chất lượng cao vào USB riêng + Điện thoại + Google Drive dự phòng', dueDate: '2027-08-20', owner: 'Chú rể', critical: true, tags: ['song-walk'], status: 'todo', note: 'Ghi tên file rõ ràng: 01_HAT_DAN_DAU_FULL.mp3, 02_HAT_DAN_DAU_BEAT.mp3.' },
    { id: 't413', phaseId: 'p4', title: '[Thu âm & Hát] Gửi kịch bản cue nhạc cho MC & kỹ thuật âm thanh/ánh sáng Thiên Ân', dueDate: '2027-09-01', owner: 'Chú rể', critical: false, tags: ['song-walk'], status: 'todo', note: 'Chốt rõ giây thứ mấy tắt đèn sảnh, bật spotlight, mở cửa & giao micro.' },
    { id: 't414', phaseId: 'p4', title: '[Thu âm & Hát] Tổng duyệt (Rehearsal) âm thanh, ánh sáng & căn bước đi thực tế tại Thiên Ân', dueDate: '2027-09-09', owner: '2 Bên', critical: true, tags: ['song-walk'], status: 'todo', note: 'Test kỹ USB và độ lớn micro/nhạc nền ngay tại sảnh.' },

    // GĐ 5: Trang phục, Makeup, Nhẫn cưới, Xe hoa & Decor gia tiên
    { id: 't501', phaseId: 'p5', title: 'Chọn & đặt thuê váy cưới (lưu ý váy kín đáo/khăn voan cho lễ nhà thờ 6h + váy đón khách + váy đi bàn)', dueDate: '2027-06-01', owner: 'Cô dâu', critical: true, tags: [], status: 'todo', note: 'Ưu tiên váy đi bàn nhẹ dễ di chuyển giữa các bàn.' },
    { id: 't502', phaseId: 'p5', title: 'May/thuê vest chú rể, sơ mi, giày tây, cà vạt/nơ', dueDate: '2027-06-15', owner: 'Chú rể', critical: true, tags: [], status: 'todo', note: 'Kiểm tra vừa vặn khi giơ tay cầm micro hát dẫn cô dâu.' },
    { id: 't503', phaseId: 'p5', title: 'Thuê/may áo dài Vu Quy (04/09) & Tân Hôn (12/09) cho cô dâu chú rể', dueDate: '2027-07-01', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't504', phaseId: 'p5', title: 'Chuẩn bị trang phục áo dài/vest cho bố mẹ 2 bên', dueDate: '2027-07-15', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't505', phaseId: 'p5', title: 'Đặt lịch Makeup cô dâu & mẹ cho 04/09 và 12/09 (⚠️ thỏa thuận dậy từ 03:30–04:00 sáng ngày 12/09)', dueDate: '2027-05-15', owner: 'Cô dâu', critical: true, tags: [], status: 'todo', note: 'Kịp xong trước 05:30 để di chuyển ra nhà thờ làm lễ lúc 06:00.' },
    { id: 't506', phaseId: 'p5', title: 'Lịch chăm sóc da, làm tóc, làm nail & makeup thử (nếu gói có hỗ trợ)', dueDate: '2027-08-25', owner: 'Cô dâu', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't507', phaseId: 'p5', title: 'Chọn mua nhẫn cưới & nữ trang cưới (khắc tên/ngày cưới nếu muốn)', dueDate: '2027-06-20', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Nhẫn cưới dùng cho cả lễ nhà thờ sáng 12/09.' },
    { id: 't508', phaseId: 'p5', title: 'Đặt dịch vụ trang trí gia tiên nhà gái (04/09) & nhà trai (12/09)', dueDate: '2027-06-30', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Thống nhất tông màu và bảng tên Vu Quy / Tân Hôn.' },
    { id: 't509', phaseId: 'p5', title: 'Đặt hoa cầm tay cô dâu, hoa cài áo chú rể/bố mẹ & hoa trang trí xe hoa', dueDate: '2027-08-10', owner: 'Cô dâu', critical: false, tags: [], status: 'todo', note: 'Có thể đặt 2 bó (hoặc hoa tươi bền) cho 04/09 và 12/09.' },
    { id: 't510', phaseId: 'p5', title: 'Đặt xe hoa & xe 16–29 chỗ đưa đón họ hàng (ngày 04/09 và rước dâu/nhà thờ 12/09)', dueDate: '2027-07-15', owner: 'Nhà trai', critical: true, tags: [], status: 'todo', note: 'Ghi rõ lộ trình: Nhà thờ 6h → Rước dâu → Nhà trai 10h → Thiên Ân 16h.' },

    // GĐ 6: Thiệp cưới, Khách mời & Sơ đồ bàn
    { id: 't601', phaseId: 'p6', title: 'Tổng hợp, rà soát danh sách khách mời 2 bên & xử lý toàn bộ tên bị trùng', dueDate: '2027-07-01', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Hiện đã import sẵn 74 khách ở Tab Khách mời — kiểm tra tag trùng tên.' },
    { id: 't602', phaseId: 'p6', title: 'Thiết kế & đặt in thiệp cưới (tách rõ thiệp tiệc 04/09 Sân lúa & 12/09 Thiên Ân + in dư 10–15%)', dueDate: '2027-07-20', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Kiểm tra kỹ lỗi chính tả, giờ đón khách, tên cha mẹ 2 bên.' },
    { id: 't603', phaseId: 'p6', title: 'Tạo thiệp online (e-invite) & gắn link Google Maps chỉ đường vào Sân lúa và Thiên Ân Palace', dueDate: '2027-07-25', owner: 'Chú rể', critical: false, tags: [], status: 'todo', note: 'Rất tiện gửi cho bạn bè ở xa hoặc nhóm công ty.' },
    { id: 't604', phaseId: 'p6', title: 'Viết tên & phát thiệp cưới đợt 1 (khách xa, đối tác, công ty)', dueDate: '2027-08-10', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't605', phaseId: 'p6', title: 'Phát thiệp đợt 2 & gửi tin nhắn nhắc lịch + hỏi xác nhận RSVP', dueDate: '2027-08-22', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Lọc rõ khách ăn chay và trẻ em đi kèm.' },
    { id: 't606', phaseId: 'p6', title: 'Chốt số bàn chính thức & bàn dự phòng cho 04/09 (Sân lúa) và 12/09 (Thiên Ân)', dueDate: '2027-08-30', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: '' },
    { id: 't607', phaseId: 'p6', title: 'Xếp sơ đồ bàn tiệc (gom nhóm Công ty, Board game BH, Torrecid, Bạn bè BH, Gia đình)', dueDate: '2027-09-02', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: 'In bảng sơ đồ bàn gửi Thiên Ân hỗ trợ sắp xếp.' },
    { id: 't608', phaseId: 'p6', title: 'Chuẩn bị thùng tiền mừng, sổ ký tên, bút ký & khay đựng nhẫn/bánh/quà cảm ơn (nếu có)', dueDate: '2027-08-28', owner: 'Cô dâu', critical: false, tags: [], status: 'todo', note: '' },

    // GĐ 7: Phòng tân hôn, Chốt 1 tuần trước cưới & Emergency Kit
    { id: 't701', phaseId: 'p7', title: 'Dọn dẹp phòng tân hôn, mua bộ chăn ga gối mới & trang trí nhẹ nhàng', dueDate: '2027-08-30', owner: 'Nhà trai', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't702', phaseId: 'p7', title: 'Thử lại váy cưới, vest, áo dài & giày lần cuối (mang đủ phụ kiện)', dueDate: '2027-08-28', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: '' },
    { id: 't703', phaseId: 'p7', title: 'Gọi xác nhận giờ giấc với tất cả vendor (Rạp, Nấu tiệc, Makeup, Studio, Decor, Xe, MC, Ca đoàn)', dueDate: '2027-09-01', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: '' },
    { id: 't704', phaseId: 'p7', title: 'Theo dõi dự báo thời tiết tuần 04/09 để chủ động hạ bạt vây/bạt lót sàn sân lúa', dueDate: '2027-09-02', owner: 'Nhà gái', critical: true, tags: ['san-lua-risk'], status: 'todo', note: '' },
    { id: 't705', phaseId: 'p7', title: 'Chuẩn bị tiền mặt lẻ & phong bì lì xì (tài xế, phụ lễ, giúp lễ nhà thờ, ca đoàn, nhân viên hỗ trợ)', dueDate: '2027-09-02', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't706', phaseId: 'p7', title: 'Soạn Túi cứu hộ ngày cưới (Emergency Kit): kim chỉ, băng cá nhân, kẹp tăm, giấy thấm dầu, nước+ống hút, thuốc, sạc dự phòng, giày bệt', dueDate: '2027-09-02', owner: 'Cô dâu', critical: false, tags: [], status: 'todo', note: 'Mang theo cả 04/09 và 12/09.' },
    { id: 't707', phaseId: 'p7', title: 'Chỉ định rõ: (1) Người giữ nhẫn cưới, (2) Người giữ thùng tiền mừng, (3) Người điều phối thay cô dâu chú rể nghe điện thoại', dueDate: '2027-09-02', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: 'Ghi SĐT người điều phối gửi cho các vendor.' },
    { id: 't708', phaseId: 'p7', title: 'Chuẩn bị sẵn đồ ăn sáng nhẹ (bánh mì/sữa) cho cô dâu chú rể & ekip Makeup lúc 04:30 sáng ngày 12/09', dueDate: '2027-09-11', owner: 'Nhà trai', critical: false, tags: [], status: 'todo', note: 'Tránh bị tụt huyết áp trong lễ nhà thờ lúc 6h sáng.' },

    // GĐ 8: Sau đám cưới
    { id: 't801', phaseId: 'p8', title: 'Kiểm đếm tiền mừng & ghi chép sổ mừng cưới cả 04/09 và 12/09', dueDate: '2027-09-14', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: '' },
    { id: 't802', phaseId: 'p8', title: 'Thanh toán dứt điểm công nợ nhà hàng Thiên Ân, rạp sân lúa, nấu tiệc, studio & lưu biên lai', dueDate: '2027-09-15', owner: '2 Bên', critical: true, tags: [], status: 'todo', note: '' },
    { id: 't803', phaseId: 'p8', title: 'Kiểm tra & trả toàn bộ đồ thuê (váy, vest, áo dài, mâm quả, khung ảnh nếu mượn)', dueDate: '2027-09-17', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't804', phaseId: 'p8', title: 'Gửi tin nhắn/bài đăng cảm ơn họ hàng, bạn bè, đồng nghiệp & ekip hỗ trợ', dueDate: '2027-09-20', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't805', phaseId: 'p8', title: 'Nhận đủ file ảnh/video gốc, clip phóng sự & album in từ Studio', dueDate: '2027-10-15', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' },
    { id: 't806', phaseId: 'p8', title: 'Lên kế hoạch & nghỉ ngơi / đi tuần trăng mật', dueDate: '2027-10-20', owner: '2 Bên', critical: false, tags: [], status: 'todo', note: '' }
  ];

  const RUN_OF_SHOW = [
    {
      id: 'ros1',
      theme: 'gold',
      title: 'Mùng 8 Tết Âm (13/02/2027)',
      subtitle: 'Dạm ngõ gộp Đám hỏi — Nhà gái',
      items: [
        { time: '06:30', text: 'Cô dâu makeup, thay áo dài. Nhà gái kiểm tra bàn gia tiên & trà nước.' },
        { time: '08:00', text: 'Đoàn nhà trai tập trung, kiểm tra mâm quả, lễ đen & đội bê tráp.' },
        { time: '08:30', text: 'Đoàn nhà trai xuất phát đến nhà gái.' },
        { time: '09:00', text: 'Trao nhận mâm quả, lì xì trao duyên cho đội bê tráp.' },
        { time: '09:30', text: 'Đại diện 2 họ phát biểu, thắp hương gia tiên, trao nữ trang.' },
        { time: '10:30', text: 'Chụp ảnh lưu niệm cùng gia đình & đội bê tráp.' },
        { time: '11:30', text: 'Dùng mâm cơm thân mật 2 họ & tiễn đoàn nhà trai.' }
      ]
    },
    {
      id: 'ros2',
      theme: 'bride',
      title: 'Thứ Bảy (04/09/2027)',
      subtitle: 'Lễ Vu Quy & Tiệc Trưa Sân Lúa',
      items: [
        { time: '05:30', text: 'Cô dâu makeup. Nhà gái kiểm tra rạp sân lúa, sàn lót, điện, quạt, WC.' },
        { time: '07:30', text: 'Đội nấu tiệc hoàn tất khâu chuẩn bị bếp & set bàn tiệc.' },
        { time: '08:30', text: 'Làm Lễ Vu Quy / Gia tiên bên nhà gái & chụp ảnh gia đình.' },
        { time: '10:30', text: 'Đón khách tại sân lúa (chú ý người hướng dẫn bãi xe & che ô nếu mưa).' },
        { time: '11:15', text: 'Khai tiệc buổi trưa, cô dâu chú rể chào bàn & chụp ảnh.' },
        { time: '13:30', text: 'Kết thúc tiệc, tiễn khách & dọn dẹp khu vực sân lúa.' }
      ]
    },
    {
      id: 'ros3',
      theme: 'groom',
      title: 'Chủ Nhật (12/09/2027)',
      subtitle: 'Nhà thờ 6h · Nhà trai 10h · Thiên Ân 17h',
      items: [
        { time: '03:30', text: 'Ekip Makeup có mặt làm tóc & trang điểm cô dâu + mẹ.' },
        { time: '04:45', text: 'Ăn sáng nhẹ, mặc váy cưới lễ nhà thờ (kiểm tra nhẫn cưới!).' },
        { time: '05:30', text: 'Di chuyển ra nhà thờ nhà trai, gặp ca đoàn & 2 người làm chứng.' },
        { time: '06:00', text: 'Cử hành Thánh Lễ Hôn Phối tại nhà thờ.' },
        { time: '07:30', text: 'Chụp ảnh tại cung thánh & khuôn viên nhà thờ, sau đó nghỉ ngơi/đổi áo dài.' },
        { time: '10:00', text: 'Rước dâu về nhà trai & làm Lễ Gia Tiên / Tân Hôn.' },
        { time: '12:00', text: 'Dùng cơm trưa gia đình, nghỉ trưa lấy sức.' },
        { time: '15:30', text: 'Có mặt tại Thiên Ân Palace, check USB nhạc hát, slide LED & bàn Gallery.' },
        { time: '17:00', text: 'Đón khách & chụp ảnh sảnh Thiên Ân.' },
        { time: '18:00', text: 'Bắt đầu nghi lễ: Chú rể HÁT DẪN CÔ DÂU lên sân khấu, cắt bánh, rót rượu.' },
        { time: '18:30', text: 'Khai tiệc, đi bàn chúc rượu & giao lưu.' },
        { time: '20:30', text: 'Tiễn khách, thu gọn thùng tiền mừng & kiểm kê đồ cá nhân.' }
      ]
    }
  ];

  // Exact 74 guests from E:\WEDDING\Khách mời đám cưới\danh_sach_khach_moi.html
  const DEFAULT_GUESTS = [
    // Cô dâu (27)
    ...['Hiền', 'Dương', 'Koi', 'Thương', 'Phương', 'Quỳnh', 'Diệu', 'Thơ', 'c.Nương', 'Trân', 'c.Trang', 'c.Linh', 'C.Ngọc', 'Bé thương', 'C Ngọc AI', 'Trang AP', 'C Duyên', 'Sương', 'Ngân', 'C.Ngân AP', 'c Trúc', 'Nguyệt', 'Liên', 'Na', 'Diễm', 'Xuyên', 'chị Như']
      .map((name, i) => ({ id: `g_cd_${i + 1}`, name, side: 'Cô dâu', group: 'Khách cô dâu', events: 'Cả 2', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' })),
    // Chú rể · Công ty (29)
    ...['Nhiên', 'c Châu', 'c Huyền', 'c Diễm', 'c Tiên', 'a Bảo', 'c Nga', 'Ánh nhỏ', 'Ánh lớn', 'Tuyền', 'c Hân', 'c Như', 'Hằng', 'a Phước', 'c Mi Ni', 'c Phương', 'c Ngọc', 'c Dung', 'c Uyên', 'a Cường', 'c Mai', 'Nguyên', 'Ánh My', 'a Quân', 'Toàn', 'Thành', 'Xuân MTXH', 'Cường Nông nghiệp', 'Vi']
      .map((name, i) => ({ id: `g_ct_${i + 1}`, name, side: 'Chú rể', group: 'Công ty', events: '12/9 Thiên Ân', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' })),
    // Hội board game Biên Hòa (6)
    ...['c Mai', 'c Uyên', 'Đạt Đinh', 'Thái', 'Trí', 'Quý']
      .map((name, i) => ({ id: `g_bg_${i + 1}`, name, side: 'Chú rể', group: 'Board game BH', events: '12/9 Thiên Ân', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' })),
    // Hội Torrecid (3)
    ...['Thương', 'Vân Anh', 'Huy Lê']
      .map((name, i) => ({ id: `g_tr_${i + 1}`, name, side: 'Chú rể', group: 'Torrecid', events: '12/9 Thiên Ân', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' })),
    // Bạn bè Biên Hòa (9)
    ...['Nhựt', 'Hà', 'Đạt Trần', 'Tuyết', 'Hương', 'Quốc Đạt', 'Cường', 'Tần', 'Thùy Duyên']
      .map((name, i) => ({ id: `g_bb_${i + 1}`, name, side: 'Chú rể', group: 'Bạn bè BH', events: '12/9 Thiên Ân', rsvp: 'Chưa mời', plusOne: 0, table: '', vegetarian: false, note: '' }))
  ];

  // Exact 22 contract checklist items from Tong_Hop_Luu_Y_Chot_Hop_Dong_Nha_Hang_Cuoi.docx
  const DEFAULT_CONTRACT_CHECKLIST = [
    { id: 'c01', section: '0. Chuẩn bị trước khi làm / chốt hợp đồng', item: 'Ghi âm lại buổi trao đổi', detail: 'Giúp nghe lại, tránh bỏ sót thông tin và làm căn cứ đối chiếu khi cần thiết.', checked: false, answer: '' },
    { id: 'c02', section: '0. Chuẩn bị trước khi làm / chốt hợp đồng', item: 'Ghi chép cẩn thận (sổ tay & bút)', detail: 'Ghi rõ từng điều khoản vì "bút sa là gà lên dĩa".', checked: false, answer: '' },

    { id: 'c03', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Kiểm tra hạng mục đã bao gồm trong gói', detail: 'MC, âm thanh, ánh sáng, bánh kem, tháp rượu, backdrop có sẵn, khánh tiết và tiết mục mở màn.', checked: false, answer: '' },
    { id: 'c04', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Âm nhạc theo yêu cầu & hỗ trợ chỉnh nhạc', detail: 'Có được mở nhạc thu âm hát dẫn cô dâu không? Nhà hàng có hỗ trợ chỉnh/test nhạc không?', checked: false, answer: '' },
    { id: 'c05', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Phạm vi làm việc của MC', detail: 'MC dẫn xuyên suốt buổi tiệc hay chỉ dẫn phần lễ? (Nhiều nơi phần giao lưu âm thanh chỉ gọi tên khách).', checked: false, answer: '' },
    { id: 'c06', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Trao đổi kịch bản & đầu mối liên hệ', detail: 'Xin SĐT liên hệ MC và đại diện ban nhạc/âm thanh; hoặc hỏi rõ sẽ làm việc trực tiếp với ai.', checked: false, answer: '' },
    { id: 'c07', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Yêu cầu về đội khánh tiết', detail: 'Báo trước nếu không muốn khánh tiết đi theo lên sân khấu hoặc mặc đầm giống cô dâu.', checked: false, answer: '' },
    { id: 'c08', section: '1. MC, Âm thanh, Ánh sáng, Nghi lễ & Khánh tiết', item: 'Tổng duyệt (Rehearsal) âm thanh & ánh sáng', detail: 'Nhà hàng có hỗ trợ ngày rehearsal trước tiệc không (quan trọng cho tiết mục hát dẫn cô dâu)?', checked: false, answer: '' },

    { id: 'c09', section: '2. Trang trí (Decor)', item: 'Decor bên ngoài — Phụ phí', detail: 'Có tính phụ phí mang đơn vị decor bên ngoài vào hay không?', checked: false, answer: '' },
    { id: 'c10', section: '2. Trang trí (Decor)', item: 'Decor bên ngoài — Nguồn điện & giờ thi công', detail: 'Có cấp điện cho bên decor không? Được vào thi công, lắp đặt khung giờ nào trước buổi lễ?', checked: false, answer: '' },
    { id: 'c11', section: '2. Trang trí (Decor)', item: 'Decor có sẵn — Khung ảnh bàn Gallery', detail: 'Bên nhà hàng chuẩn bị sẵn khung ảnh hay cô dâu chú rể phải tự chuẩn bị?', checked: false, answer: '' },
    { id: 'c12', section: '2. Trang trí (Decor)', item: 'Decor có sẵn — Backdrop sân khấu / đón khách', detail: 'Có cần tự làm và đem tên cô dâu chú rể tới để gắn lên hay không?', checked: false, answer: '' },

    { id: 'c13', section: '3. Ăn uống, Phục vụ & Số lượng bàn tiệc', item: 'Phí phục vụ & số bàn/nhân viên', detail: 'Có tính phí phục vụ không? Mỗi nhân viên phục vụ bao nhiêu bàn?', checked: false, answer: '' },
    { id: 'c14', section: '3. Ăn uống, Phục vụ & Số lượng bàn tiệc', item: 'Nước uống (tặng kèm, upsize, giới hạn giờ)', detail: 'Free trong gói không? Phí đổi loại/upsize bao nhiêu? Dùng xuyên suốt hay giới hạn 2 tiếng?', checked: false, answer: '' },
    { id: 'c15', section: '3. Ăn uống, Phục vụ & Số lượng bàn tiệc', item: 'Dịch vụ ăn thử (test món)', detail: 'Nhà hàng có hỗ trợ test món để kiểm tra khẩu phần và vị món ăn không?', checked: false, answer: '' },
    { id: 'c16', section: '3. Ăn uống, Phục vụ & Số lượng bàn tiệc', item: 'Món chay & phí mang đồ chay ngoài vào', detail: 'Nếu có khách ăn chay và muốn đem đồ chay bên ngoài vào thì có cho phép không, tính phí sao?', checked: false, answer: '' },
    { id: 'c17', section: '3. Ăn uống, Phục vụ & Số lượng bàn tiệc', item: 'Bàn dự phòng & bàn phát sinh', detail: 'Cách tính phí bàn dự phòng/phát sinh (VD: đặt 30 bàn được dự phòng 3 bàn — tỷ lệ 10:1).', checked: false, answer: '' },

    { id: 'c18', section: '4. Bãi giữ xe', item: 'Vị trí bãi giữ xe & chi phí', detail: 'Giữ trong khuôn viên hay bãi ngoài? Có tốn phí gửi xe không để chủ động báo khách?', checked: false, answer: '' },
    { id: 'c19', section: '4. Bãi giữ xe', item: 'Chỗ đậu xe ô tô', detail: 'Kiểm tra nhà hàng có đủ chỗ đậu xe hơi cho khách hay không.', checked: false, answer: '' },

    { id: 'c20', section: '5. Ưu đãi, Sắp xếp bàn, Thanh toán & CSVC', item: 'Ưu đãi tháng & giữ ưu đãi khi dời lịch', detail: 'Chương trình giảm giá/bốc thăm áp dụng trực tiếp vào HĐ? Dời ngày cưới có giữ ưu đãi không?', checked: false, answer: '' },
    { id: 'c21', section: '5. Ưu đãi, Sắp xếp bàn, Thanh toán & CSVC', item: 'Hỗ trợ sắp xếp bàn, thanh toán các đợt & phí quá giờ', detail: 'Có hỗ trợ gắn tên/bảng chỉ dẫn bàn? Chia mấy đợt thanh toán (%)? Phí sảnh quá giờ bao nhiêu?', checked: false, answer: '' },
    { id: 'c22', section: '5. Ưu đãi, Sắp xếp bàn, Thanh toán & CSVC', item: 'Kiểm tra cơ sở vật chất thực tế', detail: 'Trực tiếp xem qua nhà vệ sinh và phòng thử đồ / phòng cô dâu tại nhà hàng.', checked: false, answer: '' }
  ];

  // Exact 12 venues from E:\WEDDING\Nha_Hang_Tiec_Cuoi_Bien_Hoa.xlsx
  const VENUES_BIEN_HOA = [
    { name: 'Thiên Ân Palace', area: 'Tam Hiệp - Tam Hòa', selected: true, address: '792 Quốc lộ 1A (Xa lộ Hà Nội), KP2, P. Tam Hiệp, TP. Biên Hòa', phone: '0251 3891 245', capacity: '3 sảnh lớn (Sảnh 1: ~60 bàn, Sảnh 2 & 3: ~85–90 bàn/sảnh; tổng ~2.500 khách)', price: 'Set menu mặn/chay, Buffet, Tea Break. Giá liên hệ trực tiếp (ưu đãi theo tuần/mùa)', web: 'https://thienanpalace.com/', note: '✅ ĐÃ CHỌN cho tiệc tối 12/09/2027 (17:00). Kiến trúc Châu Âu kết hợp Á Đông, mặt tiền QL1A gần hầm chui Tam Hiệp dễ tìm.' },
    { name: 'Bright Star', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '782–784 Xa lộ Hà Nội, KP2, P. Tam Hòa, TP. Biên Hòa', phone: '091 777 7182 / 091 803 5794', capacity: '6 sảnh riêng biệt; tổng >4.000 khách', price: '~3.000.000 – 5.500.000+ VNĐ/bàn', web: '', note: 'Quy mô rất lớn, đèn pha lê, bãi giữ ô tô rộng rãi.' },
    { name: 'White Pearl Biên Hòa', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '776A Xa lộ Hà Nội, KP34, P. Tam Hiệp, TP. Biên Hòa', phone: 'Liên hệ tại sảnh', capacity: 'Nhiều sảnh không cột chắn (Diamond, Gold...)', price: '~3.500.000 – 5.500.000 VNĐ/bàn', web: '', note: 'Gần Bright Star trên trục Xa lộ Hà Nội; sảnh không cột tối ưu tầm nhìn.' },
    { name: 'Aurora Hotel Plaza', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '253 Phạm Văn Thuận, P. Tam Hiệp, TP. Biên Hòa', phone: '0251 391 8888', capacity: 'Sảnh ~800 m², 500–800 khách', price: '~3.500.000 – 6.000.000 VNĐ/bàn', web: 'https://aurorahotelplaza.com/', note: 'Khách sạn 4 sao, màn hình LED lớn, có gói trọn gói 15–40 triệu.' },
    { name: 'Cát Tường Garden', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '715 Phạm Văn Thuận, P. Tam Hiệp, TP. Biên Hòa', phone: '0919 611 619', capacity: 'Trong nhà & sân vườn; quy mô vừa & nhỏ', price: '~2.300.000 – 4.000.000+ VNĐ/bàn', web: '', note: 'Mặt tiền Phạm Văn Thuận; bãi đậu ô tô đối diện miễn phí.' },
    { name: 'Kim Center', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '628 Phạm Văn Thuận, KP5, P. Tam Hiệp, TP. Biên Hòa', phone: '0908 024 050', capacity: '18.000 m², 5 sảnh; >3.000 khách', price: 'Phân khúc cao cấp (liên hệ hotline)', web: '', note: 'Chuẩn 5 sao, có đội ngũ wedding planner chuyên nghiệp.' },
    { name: 'Nhà hàng Việt Hương', area: 'Tam Hiệp - Tam Hòa', selected: false, address: '26A/61 KP2, P. Tam Hòa, TP. Biên Hòa', phone: '0251 3892 068', capacity: 'Quy mô vừa & nhỏ, ấm cúng', price: 'Bình dân – tầm trung', web: '', note: 'Địa chỉ lâu năm tại Tam Hòa, có nhận nấu tiệc.' },
    { name: 'The Mira Central Park', area: 'Trung tâm', selected: false, address: '128/16 Nguyễn Ái Quốc, P. Tân Hiệp, TP. Biên Hòa', phone: '0915 344 040 / 0251 887 0888', capacity: '7 sảnh tiệc + ngoài trời; đến 1.000 khách/sảnh', price: 'Từ ~3.xxx.000 VNĐ/bàn', web: 'https://themiracentralpark.com.vn/', note: 'Khách sạn 5 sao hàng đầu Biên Hòa, sảnh ít cột.' },
    { name: 'Golden Palace', area: 'Trung tâm', selected: false, address: '04–06 Nguyễn Ái Quốc, P. Tân Tiến, TP. Biên Hòa', phone: '0251 882 0288', capacity: '4 sảnh chính; 15–120 bàn', price: 'Linh hoạt theo mùa & ưu đãi', web: 'https://goldenpalace.com.vn/', note: 'Kiến trúc cung điện Ý/Ba Lê tông trắng thanh lịch.' },
    { name: 'Eros Palace Luxury', area: 'Trung tâm', selected: false, address: '15 Đồng Khởi, P. Tân Tiến, TP. Biên Hòa', phone: '0251 3999 922 / 0944 192 233', capacity: '>6.000 m², ~1.500–2.500 khách', price: 'Từ ~2.990.000 VNĐ/bàn', web: '', note: '⚠️ LƯU Ý QUAN TRỌNG: Năm 2026 có thông tin tháo dỡ hạng mục vi phạm xây dựng — cần kiểm tra kỹ thực tế trước khi đặt cọc.' },
    { name: 'Golden Lotus (Sen Vàng)', area: 'Trung tâm', selected: false, address: '105B Hà Huy Giáp, P. Quyết Thắng, TP. Biên Hòa', phone: '0944 111 379 / 0943 016 060', capacity: '3 sảnh lớn (>90 bàn); >1.500 khách', price: 'Từ ~2.990.000 VNĐ/bàn', web: 'https://donatours.vn/', note: 'Do Donatours vận hành, vị trí lõi trung tâm.' },
    { name: 'Nhà hàng Thiên Phương', area: 'Trung tâm', selected: false, address: '42/10B Lê Thoa, P. Tân Mai, TP. Biên Hòa', phone: '0938 395 395 / 0904 234 234', capacity: '>1.000 m², 3 sảnh chính', price: 'Giá cạnh tranh, hợp lý', web: '', note: 'Món Việt & Hoa, không gian ấm cúng.' }
  ];

  const DEFAULT_BUDGET = [
    { id: 'b01', category: 'Dạm ngõ & Đám hỏi (13/02)', estimated: 25000000, actual: 0, paid: 0, dueDate: '2027-02-13', note: 'Mâm quả, lì xì bê tráp, decor gia tiên, cơm thân mật, xe cộ.' },
    { id: 'b02', category: 'Tiệc tư gia Sân lúa (04/09)', estimated: 75000000, actual: 0, paid: 0, dueDate: '2027-09-04', note: 'Thuê rạp chống mưa, sàn lót, điện/máy phát, WC di động, nấu tiệc & đồ uống.' },
    { id: 'b03', category: 'Lễ Nhà thờ (12/09 · 06:00)', estimated: 8000000, actual: 0, paid: 0, dueDate: '2027-09-12', note: 'Hoa cung thánh, cảm tạ giáo xứ, ca đoàn, giúp lễ.' },
    { id: 'b04', category: 'Tiệc Nhà hàng Thiên Ân (12/09)', estimated: 120000000, actual: 0, paid: 0, dueDate: '2027-09-12', note: 'Tạm tính ~30–35 bàn + nước uống + phát sinh.' },
    { id: 'b05', category: 'Chụp ảnh Pre-wedding & Phóng sự', estimated: 22000000, actual: 0, paid: 0, dueDate: '2027-06-15', note: 'Pre-wedding, ảnh cổng 60x90, album, ekip phóng sự 3 dịp.' },
    { id: 'b06', category: 'Thu âm bài hát dẫn cô dâu', estimated: 2000000, actual: 0, paid: 0, dueDate: '2027-08-05', note: 'Thu vocal tại phòng thu + mix/master 2 bản Full & Beat.' },
    { id: 'b07', category: 'Trang phục (váy, vest, áo dài) & Makeup', estimated: 18000000, actual: 0, paid: 0, dueDate: '2027-08-25', note: 'Gồm phụ phí makeup dậy sớm 03:30 ngày 12/09.' },
    { id: 'b08', category: 'Nhẫn cưới & Nữ trang (ngoài sính lễ)', estimated: 15000000, actual: 0, paid: 0, dueDate: '2027-06-20', note: '' },
    { id: 'b09', category: 'Decor gia tiên 2 nhà & Hoa cưới', estimated: 12000000, actual: 0, paid: 0, dueDate: '2027-08-15', note: 'Vu quy 04/09 + Tân hôn 12/09 + hoa cầm tay.' },
    { id: 'b10', category: 'Thiệp cưới, Quà cảm ơn & Phụ kiện', estimated: 5000000, actual: 0, paid: 0, dueDate: '2027-07-25', note: 'In 2 mẫu/tờ riêng cho 04/09 & 12/09.' },
    { id: 'b11', category: 'Xe hoa & Xe đưa đón họ hàng', estimated: 10000000, actual: 0, paid: 0, dueDate: '2027-09-10', note: 'Cả 3 ngày lễ.' },
    { id: 'b12', category: 'Quỹ dự phòng phát sinh (~10%)', estimated: 20000000, actual: 0, paid: 0, dueDate: '2027-09-12', note: 'Lì xì phát sinh, bàn phát sinh, mưa gió sân lúa.' }
  ];

  const DEFAULT_VENDORS = [
    { id: 'v01', name: 'Thiên Ân Palace', role: 'Nhà hàng tiệc cưới 12/09', phone: '0251 3891 245', price: 0, deposit: 0, status: 'dang-khao-sat', critical: true, note: '792 QL1A, Tam Hiệp, Biên Hòa.' },
    { id: 'v02', name: 'Chưa chốt', role: 'Rạp cưới & sàn lót Sân lúa 04/09', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Ưu tiên rạp bạt dày chống dột mùa mưa + máy phát/WC di động.' },
    { id: 'v03', name: 'Chưa chốt', role: 'Dịch vụ nấu tiệc tư gia 04/09', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Chốt rõ số bàn, thực đơn, chén đũa, phục vụ.' },
    { id: 'v04', name: 'Chưa chốt', role: 'Studio chụp Pre-wedding', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Đặt chụp trước 3–4 tháng (tháng 5–6/2027).' },
    { id: 'v05', name: 'Chưa chốt', role: 'Ekip chụp & quay Phóng sự cưới', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: 'Báo rõ lịch 13/02, 04/09 và 06:00 sáng 12/09.' },
    { id: 'v06', name: 'Chưa chốt', role: 'Phòng thu âm bài hát dẫn cô dâu', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Mix/master xuất 2 bản Full Vocal + Beat.' },
    { id: 'v07', name: 'Chưa chốt', role: 'Makeup cô dâu & mẹ (3 ngày)', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Phải đi sớm 03:30–04:00 sáng ngày 12/09.' },
    { id: 'v08', name: 'Chưa chốt', role: 'Váy cưới, vest & áo dài', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: 'Váy nhà thờ kín đáo + váy đi bàn.' },
    { id: 'v09', name: 'Chưa chốt', role: 'Decor gia tiên 2 nhà', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: 'Nhà gái 13/02 & 04/09; Nhà trai 12/09.' },
    { id: 'v10', name: 'Chưa chốt', role: 'Mâm quả đám hỏi (Mùng 8 Tết)', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: true, note: 'Xác nhận mở cửa mùng 8 Tết Âm 13/02/2027.' },
    { id: 'v11', name: 'Chưa chốt', role: 'Xe hoa & Xe 16–29 chỗ', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: '' },
    { id: 'v12', name: 'Chưa chốt', role: 'In thiệp cưới', phone: '', price: 0, deposit: 0, status: 'chua-tim', critical: false, note: 'Tách rõ thiệp 04/09 & 12/09.' }
  ];

  const PHOTO_CATEGORIES = [
    { id: 'bien-nhan', label: 'Biên nhận & Cọc', pill: 'pill-gold' },
    { id: 'hop-dong', label: 'Hợp đồng', pill: 'pill-groom' },
    { id: 'y-tuong', label: 'Ý tưởng & Decor', pill: 'pill-bride' },
    { id: 'trang-phuc', label: 'Trang phục & Nhẫn', pill: 'pill-info' },
    { id: 'phap-ly', label: 'Nhà thờ & Pháp lý', pill: 'pill-warning' },
    { id: 'khac', label: 'Khác', pill: 'pill-neutral' }
  ];

  function createDefaultState() {
    const tasks = JSON.parse(JSON.stringify(DEFAULT_TASKS));
    const phaseCounters = {};
    tasks.forEach((t) => {
      const idx = phaseCounters[t.phaseId] || 0;
      t.order = idx;
      phaseCounters[t.phaseId] = idx + 1;
    });

    return {
      version: 1,
      updatedAt: new Date().toISOString(),
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      phaseOrder: PHASES.map((p) => p.id),
      tasks,
      photos: [],
      guests: JSON.parse(JSON.stringify(DEFAULT_GUESTS)),
      contractChecklist: JSON.parse(JSON.stringify(DEFAULT_CONTRACT_CHECKLIST)),
      budget: JSON.parse(JSON.stringify(DEFAULT_BUDGET)),
      vendors: JSON.parse(JSON.stringify(DEFAULT_VENDORS))
    };
  }

  return {
    DEFAULT_SETTINGS,
    PHASES,
    PHOTO_CATEGORIES,
    JOURNEY_MILESTONES,
    OWNERS,
    RUN_OF_SHOW,
    VENUES_BIEN_HOA,
    createDefaultState
  };
})();
