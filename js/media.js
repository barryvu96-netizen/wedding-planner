/* ==========================================================================
   Wedding Planner 2027 — Google Drive Uploader via Google Apps Script Web App
   Uploads 100% original, uncompressed files (images, PDFs) directly to the
   user's Google Drive. Only lightweight Drive URLs/metadata are stored in
   Firestore (`wedding_planner/main`).
   ========================================================================== */

window.WeddingMedia = (function () {
  const MAX_FILE_BYTES = 30 * 1024 * 1024; // 30 MB safe limit for Apps Script POST
  const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|heic|heif|bmp|svg)$/i;

  function getConfig(settings) {
    const s = settings || {};
    const fallback = window.DRIVE_UPLOAD_CONFIG || {};
    const scriptUrl = String(s.driveScriptUrl || fallback.scriptUrl || '').trim();
    const secret = String(s.driveSecret || fallback.secret || '').trim();
    return { scriptUrl, secret };
  }

  function isConfigured(settings) {
    return Boolean(getConfig(settings).scriptUrl);
  }

  function isImageMime(mimeType, fileName) {
    if (mimeType && String(mimeType).toLowerCase().startsWith('image/')) return true;
    if (fileName && IMAGE_EXT_RE.test(String(fileName))) return true;
    return false;
  }

  function isPdfMime(mimeType, fileName) {
    if (mimeType && String(mimeType).toLowerCase() === 'application/pdf') return true;
    if (fileName && /\.pdf$/i.test(String(fileName))) return true;
    return false;
  }

  function getThumbUrl(photo) {
    if (!photo) return '';
    if (photo.thumbUrl) return photo.thumbUrl;
    if (photo.driveFileId) {
      return `https://drive.google.com/thumbnail?id=${encodeURIComponent(photo.driveFileId)}&sz=w600`;
    }
    return '';
  }

  function getFullUrl(photo) {
    if (!photo) return '';
    if (photo.fullUrl) return photo.fullUrl;
    if (photo.driveFileId) {
      return `https://lh3.googleusercontent.com/d/${encodeURIComponent(photo.driveFileId)}`;
    }
    return '';
  }

  function getFallbackFullUrl(photo) {
    if (!photo || !photo.driveFileId) return '';
    return `https://drive.google.com/thumbnail?id=${encodeURIComponent(photo.driveFileId)}&sz=w2400`;
  }

  function getViewUrl(photo) {
    if (!photo) return '';
    if (photo.webViewLink) return photo.webViewLink;
    if (photo.driveFileId) {
      return `https://drive.google.com/file/d/${encodeURIComponent(photo.driveFileId)}/view`;
    }
    return '';
  }

  function getDownloadUrl(photo) {
    if (!photo) return '';
    if (photo.downloadUrl) return photo.downloadUrl;
    if (photo.driveFileId) {
      return `https://drive.google.com/uc?export=download&id=${encodeURIComponent(photo.driveFileId)}`;
    }
    return '';
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('Không thể đọc file từ thiết bị.'));
      reader.readAsDataURL(file);
    });
  }

  async function uploadToDrive(file, settings) {
    const cfg = getConfig(settings);
    if (!cfg.scriptUrl) {
      throw new Error('Chưa cấu hình URL Google Apps Script. Hãy mở nút Cài đặt (hoặc sửa js/firebase-config.js) để dán URL Web app.');
    }
    if (!file) {
      throw new Error('Không tìm thấy file để tải lên.');
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new Error(`File "${file.name}" vượt quá giới hạn 30 MB của Apps Script.`);
    }

    const base64 = await readFileAsBase64(file);
    const body = JSON.stringify({
      action: 'upload',
      secret: cfg.secret,
      fileName: file.name || `file_${Date.now()}`,
      mimeType: file.type || (isPdfMime('', file.name) ? 'application/pdf' : 'application/octet-stream'),
      base64
    });

    const resp = await fetch(cfg.scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body
    });

    if (!resp.ok) {
      throw new Error(`Lỗi kết nối Apps Script (HTTP ${resp.status}). Kiểm tra lại URL Web app và quyền "Bất kỳ ai".`);
    }

    let json = null;
    try {
      json = await resp.json();
    } catch (err) {
      throw new Error('Phản hồi từ Apps Script không hợp lệ. Hãy chắc chắn đã chọn "Ai có quyền truy cập: Bất kỳ ai" khi triển khai.');
    }

    if (!json || !json.ok) {
      throw new Error((json && json.error) || 'Upload file lên Google Drive thất bại.');
    }

    return {
      driveFileId: json.fileId,
      fileName: json.name || file.name,
      mimeType: json.mimeType || file.type || 'application/octet-stream',
      sizeKB: Math.max(1, Math.round((Number(json.size) || file.size || 0) / 1024)),
      webViewLink: json.webViewLink || `https://drive.google.com/file/d/${json.fileId}/view`,
      thumbUrl: json.thumbUrl || `https://drive.google.com/thumbnail?id=${json.fileId}&sz=w600`,
      fullUrl: json.fullUrl || `https://lh3.googleusercontent.com/d/${json.fileId}`,
      downloadUrl: json.downloadUrl || `https://drive.google.com/uc?export=download&id=${json.fileId}`
    };
  }

  function deleteFromDrive(driveFileId, settings) {
    if (!driveFileId) return Promise.resolve();
    const cfg = getConfig(settings);
    if (!cfg.scriptUrl) return Promise.resolve();

    return fetch(cfg.scriptUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        action: 'delete',
        secret: cfg.secret,
        fileId: driveFileId
      })
    }).catch((err) => {
      console.warn('Không thể xóa file trên Google Drive:', err);
    });
  }

  return {
    getConfig,
    isConfigured,
    isImageMime,
    isPdfMime,
    getThumbUrl,
    getFullUrl,
    getFallbackFullUrl,
    getViewUrl,
    getDownloadUrl,
    uploadToDrive,
    deleteFromDrive
  };
})();
