(function () {
  'use strict';

  var Engine = window.IdPhotoKBEngine;
  var License = window.OpcLicenseClient;
  if (!Engine) return;

  var state = {
    presetId: 'guokao',
    spec: Engine.getPresetById('guokao'),
    isSample: true,
    sourceDrawable: null,
    sourceW: 0,
    sourceH: 0,
    objectUrlToRevoke: null,
    zoom: 1.0,
    offsetX: 0,
    offsetY: 0,
    rotationDeg: 0,
    showGuides: true,
    bgHex: '#2B6CB0',
    tolerance: 34,
    feather: 1.4,
    lastSingleCanvas: null,
    lastSingleResult: null,
    lastSheetDataUrl: null,
    unlocked: false,
    licensePayload: null
  };

  var dom = {
    openUnlockTopBtn: document.getElementById('openUnlockTopBtn'),
    proStatusTag: document.getElementById('proStatusTag'),
    toggleGuidesBtn: document.getElementById('toggleGuidesBtn'),
    cropStage: document.getElementById('cropStage'),
    cropSizer: document.getElementById('cropSizer'),
    previewCanvas: document.getElementById('previewCanvas'),
    guideOverlay: document.getElementById('guideOverlay'),
    sampleBadge: document.getElementById('sampleBadge'),
    photoFileInput: document.getElementById('photoFileInput'),
    useSampleBtn: document.getElementById('useSampleBtn'),
    zoomRange: document.getElementById('zoomRange'),
    zoomValue: document.getElementById('zoomValue'),
    rotateLeftBtn: document.getElementById('rotateLeftBtn'),
    rotateRightBtn: document.getElementById('rotateRightBtn'),
    resetCropBtn: document.getElementById('resetCropBtn'),
    bgSwatchRow: document.getElementById('bgSwatchRow'),
    mattingControls: document.getElementById('mattingControls'),
    toleranceRange: document.getElementById('toleranceRange'),
    toleranceValue: document.getElementById('toleranceValue'),
    featherRange: document.getElementById('featherRange'),
    featherValue: document.getElementById('featherValue'),
    specActiveBadge: document.getElementById('specActiveBadge'),
    presetGrid: document.getElementById('presetGrid'),
    specHint: document.getElementById('specHint'),
    customSpecPanel: document.getElementById('customSpecPanel'),
    customW: document.getElementById('customW'),
    customH: document.getElementById('customH'),
    customMinKB: document.getElementById('customMinKB'),
    customMaxKB: document.getElementById('customMaxKB'),
    exportBtn: document.getElementById('exportBtn'),
    resultBox: document.getElementById('resultBox'),
    receiptBanner: document.getElementById('receiptBanner'),
    resultImg: document.getElementById('resultImg'),
    metricDim: document.getElementById('metricDim'),
    metricKB: document.getElementById('metricKB'),
    metricTarget: document.getElementById('metricTarget'),
    metricMethod: document.getElementById('metricMethod'),
    downloadSingleBtn: document.getElementById('downloadSingleBtn'),
    genSheetBtn: document.getElementById('genSheetBtn'),
    batchExamBtn: document.getElementById('batchExamBtn'),
    sheetBox: document.getElementById('sheetBox'),
    sheetTitle: document.getElementById('sheetTitle'),
    sheetImg: document.getElementById('sheetImg'),
    downloadSheetBtn: document.getElementById('downloadSheetBtn'),
    batchBox: document.getElementById('batchBox'),
    batchList: document.getElementById('batchList'),
    paywallModal: document.getElementById('paywallModal'),
    closeModalBtn: document.getElementById('closeModalBtn'),
    openUnlockFooterBtn: document.getElementById('openUnlockFooterBtn'),
    planSingleBtn: document.getElementById('planSingleBtn'),
    planBundleBtn: document.getElementById('planBundleBtn'),
    orderCmdText: document.getElementById('orderCmdText'),
    copyOrderCmdBtn: document.getElementById('copyOrderCmdBtn'),
    copyQqIdBtn: document.getElementById('copyQqIdBtn'),
    copyQqBtn: document.getElementById('copyQqBtn'),
    copyGmailBtn: document.getElementById('copyGmailBtn'),
    fallbackMailtoLink: document.getElementById('fallbackMailtoLink'),
    licenseInput: document.getElementById('licenseInput'),
    licenseStatus: document.getElementById('licenseStatus'),
    verifyLicenseBtn: document.getElementById('verifyLicenseBtn'),
    clearLicenseBtn: document.getElementById('clearLicenseBtn'),
    toastBanner: document.getElementById('toastBanner')
  };

  var toastTimer = null;
  function showToast(msg) {
    if (!dom.toastBanner) return;
    dom.toastBanner.textContent = msg;
    dom.toastBanner.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toastBanner.classList.remove('is-visible');
    }, 2600);
  }

  function downloadDataUrlAsJpg(dataUrl, filename) {
    if (!dataUrl) return;
    var bytes = Engine.dataUrlToBytes(dataUrl);
    var blob = new Blob([bytes], { type: 'image/jpeg' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1500);
  }

  function createSamplePortraitCanvas() {
    var w = 590;
    var h = 826;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    var grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#DCE7F5');
    grad.addColorStop(1, '#CBD8EB');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(48, h);
    ctx.quadraticCurveTo(96, 610, 224, 588);
    ctx.lineTo(366, 588);
    ctx.quadraticCurveTo(494, 610, 542, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(222, 588);
    ctx.lineTo(295, 725);
    ctx.lineTo(368, 588);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.moveTo(282, 622);
    ctx.lineTo(308, 622);
    ctx.lineTo(316, 750);
    ctx.lineTo(295, 790);
    ctx.lineTo(274, 750);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ECC5A8';
    ctx.fillRect(245, 480, 100, 130);
    ctx.fillStyle = 'rgba(180, 110, 72, 0.22)';
    ctx.beginPath();
    ctx.ellipse(295, 515, 50, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EECCB0';
    ctx.beginPath();
    ctx.ellipse(174, 365, 16, 34, -0.1, 0, Math.PI * 2);
    ctx.ellipse(416, 365, 16, 34, 0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1F242D';
    ctx.beginPath();
    ctx.ellipse(295, 290, 132, 162, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F5D6BE';
    ctx.beginPath();
    ctx.ellipse(295, 355, 115, 152, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1F242D';
    ctx.beginPath();
    ctx.moveTo(176, 315);
    ctx.quadraticCurveTo(180, 145, 295, 138);
    ctx.quadraticCurveTo(410, 145, 414, 315);
    ctx.quadraticCurveTo(385, 226, 295, 232);
    ctx.quadraticCurveTo(212, 228, 176, 315);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2B2F3A';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(222, 304);
    ctx.quadraticCurveTo(246, 294, 270, 302);
    ctx.moveTo(320, 302);
    ctx.quadraticCurveTo(344, 294, 368, 304);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(246, 338, 12, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(344, 338, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(242, 335, 3, 0, Math.PI * 2);
    ctx.arc(340, 335, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#C99674';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(295, 344);
    ctx.lineTo(292, 396);
    ctx.quadraticCurveTo(295, 405, 304, 401);
    ctx.stroke();

    ctx.strokeStyle = '#B86E62';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(264, 438);
    ctx.quadraticCurveTo(295, 454, 326, 438);
    ctx.stroke();

    return c;
  }

  function renderPresetButtons() {
    var html = [];
    for (var i = 0; i < Engine.PRESETS.length; i += 1) {
      var p = Engine.PRESETS[i];
      var cls = p.id === state.presetId ? ' is-active' : '';
      var meta = p.id === 'custom' ? '自定义尺寸/KB' : (p.width + '×' + p.height + ' · ' + p.badge);
      html.push(
        '<button type="button" class="preset-btn' + cls + '" data-preset="' + p.id + '">' +
        '<span class="preset-name">' + p.shortName + '</span>' +
        '<span class="preset-meta">' + meta + '</span>' +
        '</button>'
      );
    }
    dom.presetGrid.innerHTML = html.join('');
  }

  function renderBgSwatches() {
    var html = [];
    for (var i = 0; i < Engine.BG_OPTIONS.length; i += 1) {
      var opt = Engine.BG_OPTIONS[i];
      var cls = opt.hex === state.bgHex ? ' is-active' : '';
      var dotCls = opt.id === 'keep' ? 'swatch-dot is-keep' : 'swatch-dot';
      var dotStyle = opt.id === 'keep' ? '' : ' style="background:' + opt.hex + ';"';
      html.push(
        '<button type="button" class="swatch-btn' + cls + '" data-bg="' + opt.hex + '">' +
        '<span class="' + dotCls + '"' + dotStyle + '></span>' +
        '<span>' + opt.label + '</span>' +
        '</button>'
      );
    }
    dom.bgSwatchRow.innerHTML = html.join('');
    dom.mattingControls.classList.toggle('is-hidden', state.bgHex === 'keep');
  }

  function syncSpecUI() {
    state.spec = Engine.normalizeSpec(state.spec);
    dom.specActiveBadge.textContent = state.spec.width + '×' + state.spec.height + ' · ' + state.spec.minKB + '–' + state.spec.maxKB + ' KB';
    dom.cropSizer.style.paddingTop = ((state.spec.height / state.spec.width) * 100).toFixed(4) + '%';
    dom.specHint.textContent = Engine.getPresetById(state.presetId).hint;
    dom.customSpecPanel.classList.toggle('is-hidden', state.presetId !== 'custom');
  }

  function renderCroppedPhoto(targetW, targetH, applyMatting, specOverride) {
    var activeSpec = specOverride || state.spec;
    var canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);

    if (!state.sourceDrawable || !state.sourceW || !state.sourceH) return canvas;

    var rot = ((state.rotationDeg % 360) + 360) % 360;
    var swapped = rot === 90 || rot === 270;
    var effW = swapped ? state.sourceH : state.sourceW;
    var effH = swapped ? state.sourceW : state.sourceH;

    var baseScale = Engine.computeCoverScale(effW, effH, targetW, targetH);
    var scale = baseScale * state.zoom;
    var offsetScaleX = targetW / 290;
    var offsetScaleY = targetH / (290 * (activeSpec.height / activeSpec.width));

    ctx.save();
    ctx.translate(targetW / 2 + state.offsetX * offsetScaleX, targetH / 2 + state.offsetY * offsetScaleY);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(scale, scale);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(state.sourceDrawable, -state.sourceW / 2, -state.sourceH / 2, state.sourceW, state.sourceH);
    ctx.restore();

    if (applyMatting && state.bgHex !== 'keep') {
      var bgOpt = Engine.getBgOption(state.bgHex);
      if (bgOpt && bgOpt.rgb) {
        var imgData = ctx.getImageData(0, 0, targetW, targetH);
        Engine.replaceBackgroundPixels(imgData.data, targetW, targetH, bgOpt.rgb, {
          tolerance: state.tolerance,
          feather: state.feather
        });
        ctx.putImageData(imgData, 0, 0);
      }
    }
    return canvas;
  }

  var rafId = null;
  function schedulePreviewRender() {
    if (rafId !== null) return;
    rafId = requestAnimationFrame(function () {
      rafId = null;
      var spec = state.spec;
      var maxSide = 360;
      var pw = spec.width;
      var ph = spec.height;
      if (Math.max(pw, ph) > maxSide) {
        var k = maxSide / Math.max(pw, ph);
        pw = Math.max(96, Math.round(pw * k));
        ph = Math.max(96, Math.round(ph * k));
      }
      var rendered = renderCroppedPhoto(pw, ph, true);
      dom.previewCanvas.width = pw;
      dom.previewCanvas.height = ph;
      dom.previewCanvas.getContext('2d').drawImage(rendered, 0, 0);
    });
  }

  function selectPreset(id) {
    state.presetId = id;
    var preset = Engine.getPresetById(id);
    if (id === 'custom') {
      state.spec = Engine.normalizeSpec({
        id: 'custom',
        name: '自定义规格',
        width: dom.customW.value,
        height: dom.customH.value,
        minKB: dom.customMinKB.value,
        maxKB: dom.customMaxKB.value
      });
    } else {
      state.spec = Engine.normalizeSpec(preset);
      if (preset.defaultBg) state.bgHex = preset.defaultBg;
    }
    renderPresetButtons();
    renderBgSwatches();
    syncSpecUI();
    schedulePreviewRender();
  }

  function loadUserPhotoFile(file) {
    if (!file) return;
    if (state.objectUrlToRevoke) {
      URL.revokeObjectURL(state.objectUrlToRevoke);
      state.objectUrlToRevoke = null;
    }
    var objUrl = URL.createObjectURL(file);
    state.objectUrlToRevoke = objUrl;
    var img = new Image();
    img.onload = function () {
      var maxSide = 1600;
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (Math.max(w, h) > maxSide) {
        var r = maxSide / Math.max(w, h);
        var c = document.createElement('canvas');
        c.width = Math.round(w * r);
        c.height = Math.round(h * r);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        state.sourceDrawable = c;
        state.sourceW = c.width;
        state.sourceH = c.height;
      } else {
        state.sourceDrawable = img;
        state.sourceW = w;
        state.sourceH = h;
      }
      URL.revokeObjectURL(objUrl);
      state.objectUrlToRevoke = null;
      state.isSample = false;
      state.zoom = 1.0;
      state.offsetX = 0;
      state.offsetY = 0;
      state.rotationDeg = 0;
      dom.zoomRange.value = '1.0';
      dom.zoomValue.textContent = '1.00x';
      dom.sampleBadge.classList.add('is-hidden');
      dom.useSampleBtn.classList.remove('is-hidden');
      dom.resultBox.classList.add('is-hidden');
      schedulePreviewRender();
      showToast('照片已载入本地画布');
    };
    img.onerror = function () {
      URL.revokeObjectURL(objUrl);
      state.objectUrlToRevoke = null;
      showToast('图片解析失败，请更换 JPG / PNG 照片');
    };
    img.src = objUrl;
  }

  function loadSamplePortrait() {
    var c = createSamplePortraitCanvas();
    state.sourceDrawable = c;
    state.sourceW = c.width;
    state.sourceH = c.height;
    state.isSample = true;
    state.zoom = 1.0;
    state.offsetX = 0;
    state.offsetY = 0;
    state.rotationDeg = 0;
    dom.zoomRange.value = '1.0';
    dom.zoomValue.textContent = '1.00x';
    dom.sampleBadge.classList.remove('is-hidden');
    dom.useSampleBtn.classList.add('is-hidden');
    schedulePreviewRender();
  }

  function formatMethodLabel(method) {
    if (method === 'quality-binary-search' || method === 'high-quality-match') return '画质二分最优';
    if (method === 'micro-grain-dither') return '无损增熵卡下限';
    if (method === 'resample-binary-search') return '抗锯齿降维压体积';
    if (method === 'jpeg-com-pad' || method === 'resample-com-pad') return '标准段对齐卡下限';
    return '极限体积逼近';
  }

  function runExportSingle() {
    var spec = Engine.normalizeSpec(state.spec);
    state.spec = spec;
    var exactCanvas = renderCroppedPhoto(spec.width, spec.height, true);
    var res = Engine.compressToTargetKB(exactCanvas, spec);

    state.lastSingleCanvas = exactCanvas;
    state.lastSingleResult = res;
    dom.resultImg.src = res.dataUrl;
    dom.metricDim.textContent = res.width + ' × ' + res.height + ' px';
    dom.metricKB.textContent = res.kb.toFixed(1) + ' KB (' + res.bytes + ' B)';
    dom.metricTarget.textContent = res.minKB + '–' + res.maxKB + ' KB';
    dom.metricMethod.textContent = formatMethodLabel(res.method) + ' (q=' + res.quality + ')';

    if (res.withinTarget) {
      dom.receiptBanner.className = 'receipt-banner is-pass';
      dom.receiptBanner.textContent = '体检合格 · 输出 ' + res.kb.toFixed(1) + ' KB，严丝合缝命中 ' + res.minKB + '–' + res.maxKB + ' KB 审核线';
    } else {
      dom.receiptBanner.className = 'receipt-banner is-warn';
      dom.receiptBanner.textContent = '已压至极限 ' + res.kb.toFixed(1) + ' KB（当前规格较极端，建议放宽范围）';
    }
    dom.resultBox.classList.remove('is-hidden');
    showToast('合规寸照已就绪：' + res.kb.toFixed(1) + ' KB');
  }

  function renderPrintSheetPreview() {
    if (!state.lastSingleCanvas) {
      runExportSingle();
    }
    var sheetOut = Engine.renderSixInchSheetCanvas(state.lastSingleCanvas, state.spec, {
      watermark: !state.unlocked
    });
    state.lastSheetDataUrl = sheetOut.dataUrl;
    dom.sheetTitle.textContent = sheetOut.layout.label + (state.unlocked ? ' · 已解锁无水印原图' : ' · 样张预览（含防伪水印）');
    dom.sheetImg.src = sheetOut.dataUrl;
    dom.downloadSheetBtn.textContent = state.unlocked
      ? '立即下载无水印 6 寸打印原图 (.jpg)'
      : '下载无水印 6 寸打印原图（¥9.9 永久买断）';
    dom.sheetBox.classList.remove('is-hidden');
  }

  function renderBatchExamPack() {
    var packIds = ['guokao', 'jiaozizheng', 'cet', 'two-inch'];
    var html = [];
    var items = [];
    for (var i = 0; i < packIds.length; i += 1) {
      var p = Engine.getPresetById(packIds[i]);
      var c = renderCroppedPhoto(p.width, p.height, true, p);
      var r = Engine.compressToTargetKB(c, p);
      items.push({ preset: p, result: r });
      html.push(
        '<div class="batch-item">' +
        '<div class="batch-item-info">' +
        '<strong>' + p.name + '</strong>' +
        '<span>' + r.width + '×' + r.height + ' px · ' + r.kb.toFixed(1) + ' KB (目标 ' + r.minKB + '–' + r.maxKB + ' KB)</span>' +
        '</div>' +
        '<button type="button" class="btn-mini-inline" data-batch-idx="' + i + '">' +
        (state.unlocked ? '下载 JPG' : '¥9.9 解锁下载') +
        '</button>' +
        '</div>'
      );
    }
    state.lastBatchItems = items;
    dom.batchList.innerHTML = html.join('');
    dom.batchBox.classList.remove('is-hidden');
  }

  function updateUnlockUI() {
    if (state.unlocked) {
      var email = (state.licensePayload && state.licensePayload.e) || 'Pro 用户';
      dom.openUnlockTopBtn.textContent = 'Pro 已解锁 · ' + email;
      dom.openUnlockTopBtn.classList.add('is-unlocked');
      dom.proStatusTag.textContent = 'Pro 永久版已激活';
      dom.proStatusTag.classList.add('is-unlocked');
      dom.clearLicenseBtn.classList.remove('is-hidden');
      dom.licenseStatus.className = 'license-status is-ok';
      dom.licenseStatus.textContent = '离线 Ed25519 验签通过：已授权 ' + email + '（永久有效）';
    } else {
      dom.openUnlockTopBtn.textContent = '解锁 6 寸无水印原图 ¥9.9 买断';
      dom.openUnlockTopBtn.classList.remove('is-unlocked');
      dom.proStatusTag.textContent = '免费预览样张';
      dom.proStatusTag.classList.remove('is-unlocked');
      dom.clearLicenseBtn.classList.add('is-hidden');
    }

    if (!dom.sheetBox.classList.contains('is-hidden')) {
      renderPrintSheetPreview();
    }
    if (!dom.batchBox.classList.contains('is-hidden')) {
      renderBatchExamPack();
    }
  }

  var modalPlan = 'single';
  var modalOrderId = '';

  function makeOrderId() {
    var d = new Date();
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    var rand = Math.random().toString(36).slice(2, 6).toUpperCase();
    return 'IDP-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '-' + rand;
  }

  function refreshOrderCommand() {
    if (dom.planSingleBtn) dom.planSingleBtn.classList.toggle('is-active', modalPlan === 'single');
    if (dom.planBundleBtn) dom.planBundleBtn.classList.toggle('is-active', modalPlan === 'bundle');
    var title = modalPlan === 'bundle'
      ? 'OPC All-Access 全站 14 款微工具通票 (p="*")'
      : '寸照精压 IDPhoto KB Pro 永久买断 (slug: idphoto-kb)';
    var price = modalPlan === 'bundle' ? '¥39 / $14.99' : '¥9.9';
    var cmd = [
      '【OPC 订单口令】' + modalOrderId,
      '【选购商品】' + title,
      '【订单价格】' + price,
      '【当前规格】' + state.spec.width + '×' + state.spec.height + 'px (' + state.spec.minKB + '–' + state.spec.maxKB + 'KB)',
      '【发货请求】请签发对应 OPC1. 离线激活码'
    ].join('\n');
    if (dom.orderCmdText) dom.orderCmdText.textContent = cmd;
    if (dom.fallbackMailtoLink) {
      var subj = encodeURIComponent('[OPC 订单 ' + modalOrderId + '] ' + title + ' (' + price + ')');
      var body = encodeURIComponent(cmd + '\n【接收邮箱】：');
      dom.fallbackMailtoLink.href = 'mailto:3152557994@qq.com?cc=a3152557994@gmail.com&subject=' + subj + '&body=' + body;
    }
  }

  function openModal() {
    modalOrderId = makeOrderId();
    refreshOrderCommand();
    dom.paywallModal.classList.remove('is-hidden');
  }

  function closeModal() {
    dom.paywallModal.classList.add('is-hidden');
  }

  async function verifyAndApplyToken(token, silent) {
    if (!License) return false;
    var res = await License.verifyOpcLicense(token, License.PRODUCT_ID);
    if (res.valid) {
      License.saveToken(res.token);
      if (res.payload && res.payload.p === '*') {
        try { localStorage.setItem('opc_global_license_v1', res.token); } catch (e) {}
      }
      state.unlocked = true;
      state.licensePayload = res.payload;
      updateUnlockUI();
      if (!silent) {
        showToast('Ed25519 验签成功，已永久解锁 6 寸无水印原图与考期批量导出！');
        closeModal();
      }
      return true;
    }
    if (!silent) {
      dom.licenseStatus.className = 'license-status is-err';
      dom.licenseStatus.textContent = '激活码无效：' + res.reason + '（支持 idphoto-kb 单品码或 p="*" 全站通票）';
    }
    return false;
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('已复制 ' + label + '：' + text);
        return;
      }
    } catch (err) {
      /* fallback */
    }
    showToast('请手动复制：' + text);
  }

  // Drag & pinch gestures
  var gesture = { mode: 'none', startX: 0, startY: 0, baseX: 0, baseY: 0, pinchDist: 0, baseZoom: 1 };
  function touchDist(t1, t2) {
    var dx = t1.clientX - t2.clientX;
    var dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function bindEvents() {
    dom.presetGrid.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== dom.presetGrid) {
        if (t.getAttribute && t.getAttribute('data-preset')) {
          selectPreset(t.getAttribute('data-preset'));
          return;
        }
        t = t.parentNode;
      }
    });

    [dom.customW, dom.customH, dom.customMinKB, dom.customMaxKB].forEach(function (el) {
      el.addEventListener('input', function () {
        if (state.presetId !== 'custom') return;
        state.spec = Engine.normalizeSpec({
          id: 'custom',
          name: '自定义规格',
          width: dom.customW.value,
          height: dom.customH.value,
          minKB: dom.customMinKB.value,
          maxKB: dom.customMaxKB.value
        });
        syncSpecUI();
        schedulePreviewRender();
      });
    });

    dom.toggleGuidesBtn.addEventListener('click', function () {
      state.showGuides = !state.showGuides;
      dom.guideOverlay.classList.toggle('is-hidden', !state.showGuides);
      dom.toggleGuidesBtn.classList.toggle('is-active', state.showGuides);
      dom.toggleGuidesBtn.textContent = state.showGuides ? '辅助线：开' : '辅助线：关';
    });

    dom.photoFileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) loadUserPhotoFile(file);
      e.target.value = '';
    });

    dom.useSampleBtn.addEventListener('click', loadSamplePortrait);

    dom.zoomRange.addEventListener('input', function () {
      state.zoom = Number(dom.zoomRange.value) || 1.0;
      dom.zoomValue.textContent = state.zoom.toFixed(2) + 'x';
      schedulePreviewRender();
    });

    dom.rotateLeftBtn.addEventListener('click', function () {
      state.rotationDeg = (state.rotationDeg - 90 + 360) % 360;
      schedulePreviewRender();
    });

    dom.rotateRightBtn.addEventListener('click', function () {
      state.rotationDeg = (state.rotationDeg + 90) % 360;
      schedulePreviewRender();
    });

    dom.resetCropBtn.addEventListener('click', function () {
      state.zoom = 1.0;
      state.offsetX = 0;
      state.offsetY = 0;
      state.rotationDeg = 0;
      dom.zoomRange.value = '1.0';
      dom.zoomValue.textContent = '1.00x';
      schedulePreviewRender();
    });

    dom.bgSwatchRow.addEventListener('click', function (e) {
      var t = e.target;
      while (t && t !== dom.bgSwatchRow) {
        if (t.getAttribute && t.getAttribute('data-bg')) {
          state.bgHex = t.getAttribute('data-bg');
          renderBgSwatches();
          schedulePreviewRender();
          return;
        }
        t = t.parentNode;
      }
    });

    dom.toleranceRange.addEventListener('input', function () {
      state.tolerance = Number(dom.toleranceRange.value) || 34;
      dom.toleranceValue.textContent = String(state.tolerance);
      schedulePreviewRender();
    });

    dom.featherRange.addEventListener('input', function () {
      state.feather = Number(dom.featherRange.value) || 0;
      dom.featherValue.textContent = state.feather.toFixed(1);
      schedulePreviewRender();
    });

    dom.exportBtn.addEventListener('click', runExportSingle);

    dom.downloadSingleBtn.addEventListener('click', function () {
      if (!state.lastSingleResult) runExportSingle();
      var r = state.lastSingleResult;
      downloadDataUrlAsJpg(
        r.dataUrl,
        'idphoto-' + state.spec.id + '-' + r.width + 'x' + r.height + '-' + r.kb.toFixed(1) + 'kb.jpg'
      );
      showToast('标准寸照已开始下载');
    });

    dom.genSheetBtn.addEventListener('click', renderPrintSheetPreview);

    dom.downloadSheetBtn.addEventListener('click', function () {
      if (!state.unlocked) {
        openModal();
        return;
      }
      renderPrintSheetPreview();
      downloadDataUrlAsJpg(state.lastSheetDataUrl, 'idphoto-6inch-print-sheet-' + state.spec.id + '.jpg');
      showToast('无水印 6 寸冲印原图已开始下载');
    });

    dom.batchExamBtn.addEventListener('click', renderBatchExamPack);

    dom.batchList.addEventListener('click', function (e) {
      var btn = e.target;
      if (!btn || !btn.getAttribute) return;
      var idxStr = btn.getAttribute('data-batch-idx');
      if (idxStr === null) return;
      if (!state.unlocked) {
        openModal();
        return;
      }
      var item = state.lastBatchItems && state.lastBatchItems[Number(idxStr)];
      if (item) {
        downloadDataUrlAsJpg(
          item.result.dataUrl,
          'idphoto-' + item.preset.id + '-' + item.result.width + 'x' + item.result.height + '-' + item.result.kb.toFixed(1) + 'kb.jpg'
        );
        showToast('已下载 ' + item.preset.shortName);
      }
    });

    dom.openUnlockTopBtn.addEventListener('click', openModal);
    if (dom.openUnlockFooterBtn) dom.openUnlockFooterBtn.addEventListener('click', openModal);
    dom.closeModalBtn.addEventListener('click', closeModal);
    dom.paywallModal.addEventListener('click', function (e) {
      if (e.target === dom.paywallModal) closeModal();
    });

    if (dom.planSingleBtn) {
      dom.planSingleBtn.addEventListener('click', function () {
        modalPlan = 'single';
        refreshOrderCommand();
      });
    }
    if (dom.planBundleBtn) {
      dom.planBundleBtn.addEventListener('click', function () {
        modalPlan = 'bundle';
        refreshOrderCommand();
      });
    }
    if (dom.copyOrderCmdBtn) {
      dom.copyOrderCmdBtn.addEventListener('click', function () {
        var txt = dom.orderCmdText ? dom.orderCmdText.textContent : '';
        copyText(txt, '订单口令');
        dom.copyOrderCmdBtn.textContent = '✅ 已复制订单口令！请发给客服 3152557994';
        setTimeout(function () {
          dom.copyOrderCmdBtn.textContent = '📋 一键复制订单口令';
        }, 1800);
      });
    }
    if (dom.copyQqIdBtn) {
      dom.copyQqIdBtn.addEventListener('click', function () {
        copyText('3152557994', '客服 QQ/微信号');
      });
    }

    dom.copyQqBtn.addEventListener('click', function () {
      copyText('3152557994@qq.com', 'QQ 接单邮箱');
    });

    dom.copyGmailBtn.addEventListener('click', function () {
      copyText('a3152557994@gmail.com', 'Gmail 接单邮箱');
    });

    dom.verifyLicenseBtn.addEventListener('click', function () {
      verifyAndApplyToken(dom.licenseInput.value, false);
    });

    dom.clearLicenseBtn.addEventListener('click', function () {
      if (License) License.clearSavedToken();
      state.unlocked = false;
      state.licensePayload = null;
      dom.licenseInput.value = '';
      dom.licenseStatus.textContent = '';
      updateUnlockUI();
      showToast('已清除本地激活授权');
    });

    dom.cropStage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        gesture.mode = 'pan';
        gesture.startX = e.touches[0].clientX;
        gesture.startY = e.touches[0].clientY;
        gesture.baseX = state.offsetX;
        gesture.baseY = state.offsetY;
      } else if (e.touches.length >= 2) {
        gesture.mode = 'pinch';
        gesture.pinchDist = touchDist(e.touches[0], e.touches[1]);
        gesture.baseZoom = state.zoom;
      }
    }, { passive: true });

    dom.cropStage.addEventListener('touchmove', function (e) {
      if (gesture.mode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        state.offsetX = Engine.clamp(gesture.baseX + (e.touches[0].clientX - gesture.startX), -220, 220);
        state.offsetY = Engine.clamp(gesture.baseY + (e.touches[0].clientY - gesture.startY), -260, 260);
        schedulePreviewRender();
      } else if (gesture.mode === 'pinch' && e.touches.length >= 2 && gesture.pinchDist > 5) {
        e.preventDefault();
        var nextZ = Engine.clamp(gesture.baseZoom * (touchDist(e.touches[0], e.touches[1]) / gesture.pinchDist), 0.6, 3.0);
        state.zoom = Math.round(nextZ * 100) / 100;
        dom.zoomRange.value = String(state.zoom);
        dom.zoomValue.textContent = state.zoom.toFixed(2) + 'x';
        schedulePreviewRender();
      }
    }, { passive: false });

    dom.cropStage.addEventListener('touchend', function (e) {
      if (e.touches.length === 0) gesture.mode = 'none';
    });

    dom.cropStage.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      gesture.mode = 'mouse-pan';
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.baseX = state.offsetX;
      gesture.baseY = state.offsetY;
    });

    window.addEventListener('mousemove', function (e) {
      if (gesture.mode !== 'mouse-pan') return;
      state.offsetX = Engine.clamp(gesture.baseX + (e.clientX - gesture.startX), -220, 220);
      state.offsetY = Engine.clamp(gesture.baseY + (e.clientY - gesture.startY), -260, 260);
      schedulePreviewRender();
    });

    window.addEventListener('mouseup', function () {
      if (gesture.mode === 'mouse-pan') gesture.mode = 'none';
    });
  }

  async function init() {
    renderPresetButtons();
    renderBgSwatches();
    syncSpecUI();
    loadSamplePortrait();
    bindEvents();

    if (License) {
      var saved = License.loadSavedToken();
      if (!saved) {
        try { saved = localStorage.getItem('opc_global_license_v1') || ''; } catch (e) {}
      }
      if (saved) {
        dom.licenseInput.value = saved;
        await verifyAndApplyToken(saved, true);
      }
    }
  }

  init();
})();
