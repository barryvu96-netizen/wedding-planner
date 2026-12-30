/* ==========================================================================
   Wedding Planner 2027 — Firebase Configuration
   Dán thông tin firebaseConfig lấy từ Firebase Console vào bên dưới.
   Nếu để trống apiKey hoặc projectId, web sẽ tự động chạy chế độ lưu cục bộ
   (localStorage) mà không bị lỗi.
   ========================================================================== */

window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyB83A3iAE67HxAt10hZrHSRMBCIon6_NWA",
  authDomain: "wedding-5f38a.firebaseapp.com",
  projectId: "wedding-5f38a",
  storageBucket: "wedding-5f38a.firebasestorage.app",
  messagingSenderId: "542875395450",
  appId: "1:542875395450:web:91818ec62fa526b798e2c3",
  measurementId: "G-WGYMKH7KYF"
};

// Đường dẫn lưu dữ liệu dùng chung trên Firestore (khớp với Firestore Rules)
window.FIREBASE_DOC_PATH = {
  collection: 'wedding_planner',
  docId: 'main'
};

// Đặt true để bắt buộc đăng nhập bằng Google trước khi mở web & đồng bộ Cloud
window.FIREBASE_REQUIRE_AUTH = true;

// Danh sách Gmail được phép truy cập (chỉ nên điền đúng 2 email của bạn & vợ/chồng)
// Ví dụ: ['gmail1@gmail.com', 'gmail2@gmail.com']
window.FIREBASE_ALLOWED_EMAILS = [
  'barryvu96@gmail.com',
  'tuyenluong.060598@gmail.com'
];

// Cấu hình upload file gốc (không nén) lên Google Drive qua Google Apps Script Web App.
// Bạn có thể dán URL tại đây HOẶC nhập trực tiếp trong nút "Cài đặt" trên web
// (nhập trong "Cài đặt" sẽ tự động đồng bộ Cloud cho cả 2 máy).
window.DRIVE_UPLOAD_CONFIG = {
  scriptUrl: '', // VD: 'https://script.google.com/macros/s/AKfycb.../exec'
  secret: ''     // Tùy chọn — phải khớp SECRET_TOKEN trong google-apps-script.gs
};
