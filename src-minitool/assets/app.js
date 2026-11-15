(function () {
  'use strict';

  var Engine = window.IdPhotoKBEngine;
  if (!Engine) return;

  function supportsFlexGap() {
    if (!document.body) return false;
    var flex = document.createElement('div');
    flex.style.position = 'absolute';
    flex.style.visibility = 'hidden';
    flex.style.display = 'flex';
    flex.style.flexDirection = 'column';
    flex.style.rowGap = '1px';
    flex.appendChild(document.createElement('div'));
    flex.appendChild(document.createElement('div'));
    document.body.appendChild(flex);
    var supported = flex.scrollHeight === 1;
    if (flex.parentNode) {
      flex.parentNode.removeChild(flex);
    }
    return supported;
  }

  if (supportsFlexGap()) {
    document.documentElement.classList.add('supports-flex-gap');
  }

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
    lastSheetLayout: null,
    buildVersion: 0,
    followStatus: -1,
    followPending: false
  };

  var dom = {
    appHeader: document.getElementById('appHeader'),
    followBtn: document.getElementById('followBtn'),
    presetGrid: document.getElementById('presetGrid'),
    specActiveBadge: document.getElementById('specActiveBadge'),
    specHint: document.getElementById('specHint'),
    customSpecPanel: document.getElementById('customSpecPanel'),
    customW: document.getElementById('customW'),
    customH: document.getElementById('customH'),
    customMinKB: document.getElementById('customMinKB'),
    customMaxKB: document.getElementById('customMaxKB'),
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
    exportBtn: document.getElementById('exportBtn'),
    resultBox: document.getElementById('resultBox'),
    receiptBanner: document.getElementById('receiptBanner'),
    resultImg: document.getElementById('resultImg'),
    metricDim: document.getElementById('metricDim'),
    metricKB: document.getElementById('metricKB'),
    metricTarget: document.getElementById('metricTarget'),
    metricMethod: document.getElementById('metricMethod'),
    saveHintText: document.getElementById('saveHintText'),
    saveSingleBtn: document.getElementById('saveSingleBtn'),
    genSheetBtn: document.getElementById('genSheetBtn'),
    sheetBox: document.getElementById('sheetBox'),
    sheetTitle: document.getElementById('sheetTitle'),
    sheetImg: document.getElementById('sheetImg'),
    saveSheetBtn: document.getElementById('saveSheetBtn'),
    xhsShareRow: document.getElementById('xhsShareRow'),
    postNoteBtn: document.getElementById('postNoteBtn'),
    shareToolBtn: document.getElementById('shareToolBtn'),
    toastBanner: document.getElementById('toastBanner')
  };

  var toastTimer = null;
  function showToast(msg) {
    if (!dom.toastBanner) return;
    dom.toastBanner.textContent = msg;
    dom.toastBanner.classList.add('is-visible');
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(function () {
      dom.toastBanner.classList.remove('is-visible');
    }, 2600);
  }

  function getMiniTool() {
    if (window.xhs && window.xhs.miniTool) {
      return window.xhs.miniTool;
    }
    return null;
  }

  function getClientVersion(buildVersion) {
    return Math.floor((Number(buildVersion) || 0) / 1000);
  }

  function isClientVersionAtLeast(buildVersion, minVer) {
    return getClientVersion(buildVersion) >= minVer;
  }

  function readBuildVersionFromOptions(opts) {
    var env = opts && opts.miniToolEnv;
    return Number(env && env.buildVersion) || 0;
  }

  async function detectBuildVersion() {
    var xhs = window.xhs;
    var syncVer = readBuildVersionFromOptions(xhs && xhs.launchOptions);
    if (syncVer) return syncVer;
    var miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.getLaunchOptions !== 'function') return 0;
    try {
      var opts = await miniTool.getLaunchOptions();
      return readBuildVersionFromOptions(opts);
    } catch (err) {
      return 0;
    }
  }

  async function triggerHaptic() {
    var miniTool = getMiniTool();
    if (
      miniTool &&
      isClientVersionAtLeast(state.buildVersion, 9500) &&
      typeof miniTool.vibrateShort === 'function'
    ) {
      try {
        await miniTool.vibrateShort({ type: 'medium' });
      } catch (err) {
        /* ignore unsupported hardware */
      }
    }
  }

  async function adjustTopClearance() {
    var miniTool = getMiniTool();
    if (
      !miniTool ||
      !isClientVersionAtLeast(state.buildVersion, 9490) ||
      typeof miniTool.getWindowInfo !== 'function'
    ) {
      return;
    }
    try {
      var info = await miniTool.getWindowInfo();
      if (!info || !info.menuButtons) return;
      var maxBottom = 0;
      var keys = ['back', 'me', 'share'];
      for (var i = 0; i < keys.length; i += 1) {
        var btnRect = info.menuButtons[keys[i]];
        if (btnRect && typeof btnRect.bottom === 'number' && btnRect.bottom > maxBottom) {
          maxBottom = btnRect.bottom;
        }
      }
      var safeTop = (info.safeArea && typeof info.safeArea.top === 'number') ? info.safeArea.top : 0;
      var extraTop = Math.max(0, maxBottom - safeTop);
      if (extraTop > 0 && dom.appHeader) {
        dom.appHeader.style.marginTop = Math.min(64, Math.round(extraTop + 8)) + 'px';
      }
    } catch (err) {
      /* ignore */
    }
  }

  function renderFollowButton() {
    if (!dom.followBtn) return;
    if (state.followStatus === 1) {
      dom.followBtn.textContent = '已关注作者';
      dom.followBtn.classList.add('is-followed');
      dom.followBtn.classList.remove('is-hidden');
    } else if (state.followStatus === 0) {
      dom.followBtn.textContent = '+ 关注作者';
      dom.followBtn.classList.remove('is-followed');
      dom.followBtn.classList.remove('is-hidden');
    } else if (state.followStatus === 2) {
      dom.followBtn.classList.add('is-hidden');
    }
  }

  async function initXhsCapabilities() {
    state.buildVersion = await detectBuildVersion();
    var miniTool = getMiniTool();
    if (!miniTool) return;

    adjustTopClearance();

    if (typeof miniTool.postNote === 'function') {
      dom.xhsShareRow.classList.remove('is-hidden');
    }
    if (
      isClientVersionAtLeast(state.buildVersion, 9530) &&
      typeof miniTool.share === 'function'
    ) {
      dom.xhsShareRow.classList.remove('is-hidden');
      dom.shareToolBtn.classList.remove('is-hidden');
    }

    if (
      isClientVersionAtLeast(state.buildVersion, 9510) &&
      typeof miniTool.getFollowStatus === 'function' &&
      typeof miniTool.followAuthor === 'function'
    ) {
      try {
        var res = await miniTool.getFollowStatus();
        if (res && typeof res.follow_status === 'number') {
          state.followStatus = res.follow_status;
          if (state.followStatus === -1) {
            state.followStatus = 0;
          }
          renderFollowButton();
        }
      } catch (err) {
        /* hide follow button on error */
      }
    }

    if (typeof miniTool.saveImageToPhotosAlbum === 'function') {
      dom.saveHintText.textContent = '已检测到小红书容器端能力：点击按钮直接保存原图至系统相册。';
    }
  }

  /**
   * Builds a crisp procedural demo headshot on canvas so zero external assets are needed
   * and users immediately see biometric guides + live background swap on first screen.
   */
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

    // Subtle suit shoulders
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(48, h);
    ctx.quadraticCurveTo(96, 610, 224, 588);
    ctx.lineTo(366, 588);
    ctx.quadraticCurveTo(494, 610, 542, h);
    ctx.closePath();
    ctx.fill();

    // Crisp white shirt collar
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(222, 588);
    ctx.lineTo(295, 725);
    ctx.lineTo(368, 588);
    ctx.closePath();
    ctx.fill();

    // Tie
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.moveTo(282, 622);
    ctx.lineTo(308, 622);
    ctx.lineTo(316, 750);
    ctx.lineTo(295, 790);
    ctx.lineTo(274, 750);
    ctx.closePath();
    ctx.fill();

    // Neck
    ctx.fillStyle = '#ECC5A8';
    ctx.fillRect(245, 480, 100, 130);
    ctx.fillStyle = 'rgba(180, 110, 72, 0.22)';
    ctx.beginPath();
    ctx.ellipse(295, 515, 50, 26, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.fillStyle = '#EECCB0';
    ctx.beginPath();
    ctx.ellipse(174, 365, 16, 34, -0.1, 0, Math.PI * 2);
    ctx.ellipse(416, 365, 16, 34, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Hair back silhouette
    ctx.fillStyle = '#1F242D';
    ctx.beginPath();
    ctx.ellipse(295, 290, 132, 162, 0, 0, Math.PI * 2);
    ctx.fill();

    // Face oval
    ctx.fillStyle = '#F5D6BE';
    ctx.beginPath();
    ctx.ellipse(295, 355, 115, 152, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair bangs & top
    ctx.fillStyle = '#1F242D';
    ctx.beginPath();
    ctx.moveTo(176, 315);
    ctx.quadraticCurveTo(180, 145, 295, 138);
    ctx.quadraticCurveTo(410, 145, 414, 315);
    ctx.quadraticCurveTo(385, 226, 295, 232);
    ctx.quadraticCurveTo(212, 228, 176, 315);
    ctx.closePath();
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = '#2B2F3A';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(222, 304);
    ctx.quadraticCurveTo(246, 294, 270, 302);
    ctx.moveTo(320, 302);
    ctx.quadraticCurveTo(344, 294, 368, 304);
    ctx.stroke();

    // Eyes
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

    // Nose & gentle smile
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
    var htmlParts = [];
    for (var i = 0; i < Engine.PRESETS.length; i += 1) {
      var p = Engine.PRESETS[i];
      var activeClass = p.id === state.presetId ? ' is-active' : '';
      var meta = p.id === 'custom' ? '自定义尺寸/KB' : (p.width + '×' + p.height + ' · ' + p.badge);
      htmlParts.push(
        '<button type="button" class="preset-btn' + activeClass + '" data-preset="' + p.id + '">' +
        '<span class="preset-name">' + p.shortName + '</span>' +
        '<span class="preset-meta">' + meta + '</span>' +
        '</button>'
      );
    }
    dom.presetGrid.innerHTML = htmlParts.join('');
  }

  function renderBgSwatches() {
    var htmlParts = [];
    for (var i = 0; i < Engine.BG_OPTIONS.length; i += 1) {
      var opt = Engine.BG_OPTIONS[i];
      var activeClass = opt.hex === state.bgHex ? ' is-active' : '';
      var dotClass = opt.id === 'keep' ? 'swatch-dot is-keep' : 'swatch-dot';
      var dotStyle = opt.id === 'keep' ? '' : ' style="background:' + opt.hex + ';"';
      htmlParts.push(
        '<button type="button" class="swatch-btn' + activeClass + '" data-bg="' + opt.hex + '">' +
        '<span class="' + dotClass + '"' + dotStyle + '></span>' +
        '<span>' + opt.label + '</span>' +
        '</button>'
      );
    }
    dom.bgSwatchRow.innerHTML = htmlParts.join('');
    if (state.bgHex === 'keep') {
      dom.mattingControls.classList.add('is-hidden');
    } else {
      dom.mattingControls.classList.remove('is-hidden');
    }
  }

  function syncSpecUI() {
    var spec = Engine.normalizeSpec(state.spec);
    state.spec = spec;
    dom.specActiveBadge.textContent = spec.width + '×' + spec.height + ' · ' + spec.minKB + '–' + spec.maxKB + ' KB';

    var ratioPct = (spec.height / spec.width) * 100;
    dom.cropSizer.style.paddingTop = ratioPct.toFixed(4) + '%';

    var preset = Engine.getPresetById(state.presetId);
    dom.specHint.textContent = preset.hint;

    if (state.presetId === 'custom') {
      dom.customSpecPanel.classList.remove('is-hidden');
    } else {
      dom.customSpecPanel.classList.add('is-hidden');
    }
  }

  /**
   * Renders the cropped, rotated, background-replaced image onto a target canvas.
   */
  function renderCroppedPhoto(targetW, targetH, applyMatting) {
    var canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    var ctx = canvas.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);

    if (!state.sourceDrawable || !state.sourceW || !state.sourceH) {
      return canvas;
    }

    var rot = ((state.rotationDeg % 360) + 360) % 360;
    var rotatedSwap = (rot === 90 || rot === 270);
    var effW = rotatedSwap ? state.sourceH : state.sourceW;
    var effH = rotatedSwap ? state.sourceW : state.sourceH;

    var baseScale = Engine.computeCoverScale(effW, effH, targetW, targetH);
    var scale = baseScale * state.zoom;

    var offsetScaleX = targetW / 270;
    var offsetScaleY = targetH / (270 * (state.spec.height / state.spec.width));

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

  var previewRafId = null;
  function schedulePreviewRender() {
    if (previewRafId !== null) return;
    previewRafId = requestAnimationFrame(function () {
      previewRafId = null;
      renderLivePreview();
    });
  }

  function renderLivePreview() {
    var spec = state.spec;
    var maxPreviewSide = 360;
    var previewW = spec.width;
    var previewH = spec.height;
    if (Math.max(previewW, previewH) > maxPreviewSide) {
      var factor = maxPreviewSide / Math.max(previewW, previewH);
      previewW = Math.max(96, Math.round(previewW * factor));
      previewH = Math.max(96, Math.round(previewH * factor));
    }
    var rendered = renderCroppedPhoto(previewW, previewH, true);
    dom.previewCanvas.width = previewW;
    dom.previewCanvas.height = previewH;
    var pCtx = dom.previewCanvas.getContext('2d');
    pCtx.drawImage(rendered, 0, 0);
  }

  function selectPreset(presetId) {
    state.presetId = presetId;
    var preset = Engine.getPresetById(presetId);
    if (presetId === 'custom') {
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
      if (preset.defaultBg) {
        state.bgHex = preset.defaultBg;
      }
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

    function applyLoadedImage(img, revokeUrl) {
      var maxSide = 1600;
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (Math.max(w, h) > maxSide) {
        var ratio = maxSide / Math.max(w, h);
        var dw = Math.round(w * ratio);
        var dh = Math.round(h * ratio);
        var tmp = document.createElement('canvas');
        tmp.width = dw;
        tmp.height = dh;
        var tCtx = tmp.getContext('2d');
        tCtx.imageSmoothingEnabled = true;
        tCtx.drawImage(img, 0, 0, dw, dh);
        state.sourceDrawable = tmp;
        state.sourceW = dw;
        state.sourceH = dh;
      } else {
        state.sourceDrawable = img;
        state.sourceW = w;
        state.sourceH = h;
      }

      if (revokeUrl) {
        URL.revokeObjectURL(revokeUrl);
        state.objectUrlToRevoke = null;
      }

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
      dom.sheetBox.classList.add('is-hidden');
      schedulePreviewRender();
      showToast('照片已载入，可拖拽或双指缩放调整构图');
    }

    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      var objUrl = URL.createObjectURL(file);
      state.objectUrlToRevoke = objUrl;
      var img = new Image();
      img.onload = function () {
        applyLoadedImage(img, objUrl);
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        state.objectUrlToRevoke = null;
        readWithFileReader(file, applyLoadedImage);
      };
      img.src = objUrl;
    } else {
      readWithFileReader(file, applyLoadedImage);
    }
  }

  function readWithFileReader(file, onDone) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        onDone(img, null);
      };
      img.onerror = function () {
        showToast('图片解码失败，请换一张 JPG/PNG 照片');
      };
      img.src = ev.target.result;
    };
    reader.onerror = function () {
      showToast('读取照片失败，请重试');
    };
    reader.readAsDataURL(file);
  }

  function loadSamplePortrait() {
    var sample = createSamplePortraitCanvas();
    state.sourceDrawable = sample;
    state.sourceW = sample.width;
    state.sourceH = sample.height;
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
    if (method === 'quality-binary-search' || method === 'high-quality-match') {
      return '画质二分最优';
    }
    if (method === 'micro-grain-dither') {
      return '无损增熵卡下限';
    }
    if (method === 'resample-binary-search') {
      return '抗锯齿降维压体积';
    }
    if (method === 'jpeg-com-pad' || method === 'resample-com-pad') {
      return '标准段对齐卡下限';
    }
    return '极限体积逼近';
  }

  function runExportSingle() {
    var spec = Engine.normalizeSpec(state.spec);
    state.spec = spec;
    var exactCanvas = renderCroppedPhoto(spec.width, spec.height, true);
    var res = Engine.compressToTargetKB(exactCanvas, spec);

    state.lastSingleCanvas = exactCanvas;
    state.lastSingleResult = res;
    state.lastSheetDataUrl = null;
    dom.sheetBox.classList.add('is-hidden');

    dom.resultImg.src = res.dataUrl;
    dom.metricDim.textContent = res.width + ' × ' + res.height + ' px';
    dom.metricKB.textContent = res.kb.toFixed(1) + ' KB (' + res.bytes + ' B)';
    dom.metricTarget.textContent = res.minKB + '–' + res.maxKB + ' KB';
    dom.metricMethod.textContent = formatMethodLabel(res.method) + ' (q=' + res.quality + ')';

    if (res.withinTarget) {
      dom.receiptBanner.className = 'receipt-banner is-pass';
      dom.receiptBanner.textContent =
        '体检合格 · 输出 ' + res.kb.toFixed(1) + ' KB，严丝合缝命中 ' + res.minKB + '–' + res.maxKB + ' KB 审核区';
    } else {
      dom.receiptBanner.className = 'receipt-banner is-warn';
      dom.receiptBanner.textContent =
        '已压至极限 ' + res.kb.toFixed(1) + ' KB（当前规格下限/上限较极端，建议放宽范围）';
    }

    dom.resultBox.classList.remove('is-hidden');
    triggerHaptic();
    showToast('合规寸照生成完成：' + res.kb.toFixed(1) + ' KB');
  }

  function runGenerateSheet() {
    if (!state.lastSingleCanvas) {
      runExportSingle();
    }
    var sheetOut = Engine.renderSixInchSheetCanvas(state.lastSingleCanvas, state.spec, {
      watermark: false
    });
    state.lastSheetDataUrl = sheetOut.dataUrl;
    state.lastSheetLayout = sheetOut.layout;

    dom.sheetTitle.textContent = sheetOut.layout.label;
    dom.sheetImg.src = sheetOut.dataUrl;
    dom.sheetBox.classList.remove('is-hidden');
    triggerHaptic();
    showToast('已生成 ' + sheetOut.layout.count + ' 连排 6 寸冲印相纸图');
  }

  async function saveImageWithXhsOrFallback(dataUrl, label) {
    if (!dataUrl) {
      showToast('请先生成图片');
      return;
    }
    var miniTool = getMiniTool();
    if (miniTool && typeof miniTool.saveImageToPhotosAlbum === 'function') {
      try {
        if (typeof miniTool.writeTempFile === 'function') {
          var tmp = await miniTool.writeTempFile({ data: dataUrl });
          if (tmp && tmp.filePath) {
            await miniTool.saveImageToPhotosAlbum({ filePath: tmp.filePath });
            showToast(label + '已保存至系统相册');
            return;
          }
        }
      } catch (err) {
        /* fallback to direct dataUrl saveImageToPhotosAlbum */
      }
      try {
        await miniTool.saveImageToPhotosAlbum({ filePath: dataUrl });
        showToast(label + '已保存至系统相册');
        return;
      } catch (err2) {
        showToast('保存相册未授权，请允许相册权限或长按图片保存');
        return;
      }
    }

    showToast('浏览器预览模式：请长按上方' + label + '保存至手机相册');
  }

  function buildPrivacySafeGuidePosterDataUrl() {
    var c = document.createElement('canvas');
    c.width = 900;
    c.height = 1200;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, 900, 1200);

    ctx.fillStyle = '#2563EB';
    ctx.fillRect(0, 0, 900, 230);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 48px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('公考 / 教资 / 签证寸照避坑卡', 56, 108);
    ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = '#DBEAFE';
    ctx.fillText('寸照精压 · 本地精准卡字节 · 拒绝包周自动扣费', 56, 166);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(48, 270, 804, 860);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 270, 804, 860);

    var spec = state.spec;
    var achieved = state.lastSingleResult ? state.lastSingleResult.kb.toFixed(1) + ' KB' : '精准达标';

    ctx.fillStyle = '#059669';
    ctx.font = '700 34px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('本次实测规格回执：' + spec.name, 88, 345);

    ctx.fillStyle = '#0F172A';
    ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('像素尺寸：' + spec.width + ' × ' + spec.height + ' px', 88, 425);
    ctx.fillText('字节要求：' + spec.minKB + '–' + spec.maxKB + ' KB', 88, 485);
    ctx.fillText('实测输出：' + achieved + '（一次过审）', 88, 545);

    ctx.strokeStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(88, 600);
    ctx.lineTo(812, 600);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.font = '700 32px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('报名上传 3 条硬核避坑：', 88, 670);

    ctx.fillStyle = '#334155';
    ctx.font = '500 27px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('1. 国考必须卡在 10–30KB，低于 10KB 同样会被退回', 88, 745);
    ctx.fillText('2. 教资 295×413 白底免冠，露双耳不戴首饰、压进 150KB', 88, 815);
    ctx.fillText('3. 6 寸相纸 8 连排版拿去打印店选「无缩放」，只要 1–2 元', 88, 885);

    ctx.fillStyle = '#EFF6FF';
    ctx.fillRect(88, 955, 724, 120);
    ctx.fillStyle = '#1D4ED8';
    ctx.font = '700 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillText('纯本地处理不上传原图 · 隐私零泄漏（本攻略卡不含个人人脸）', 112, 1026);

    return c.toDataURL('image/png');
  }

  async function handlePostNote() {
    var miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.postNote !== 'function') {
      showToast('请在小红书 App 内使用发笔记功能');
      return;
    }
    var posterDataUrl = buildPrivacySafeGuidePosterDataUrl();
    var mediaUrl = posterDataUrl;
    try {
      if (typeof miniTool.writeTempFile === 'function') {
        var tmp = await miniTool.writeTempFile({ data: posterDataUrl });
        if (tmp && tmp.filePath) {
          mediaUrl = tmp.filePath;
        }
      }
    } catch (err) {
      /* fallback to data URI */
    }

    try {
      await miniTool.postNote({
        title: '国考/教资寸照精准卡KB一次过！',
        content: '刚用小工具调好 ' + state.spec.width + '×' + state.spec.height + 'px 证件照，纯本地换底+二分卡字节，还排好了6寸8连排去打印店只要1块钱！ #公考证件照 #教师资格证 #证件照排版',
        pageType: 'photo_publish',
        mediaInfo: {
          image_resources: [{ url: mediaUrl }]
        }
      });
    } catch (err2) {
      showToast('已取消或暂时无法拉起发布页');
    }
  }

  async function handleShareTool() {
    var miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.share !== 'function') {
      showToast('当前版本暂不支持快捷分享');
      return;
    }
    try {
      await miniTool.share({ type: 'card' });
    } catch (err) {
      /* ignore cancel */
    }
  }

  async function handleFollowAuthor() {
    var miniTool = getMiniTool();
    if (!miniTool || typeof miniTool.followAuthor !== 'function' || state.followPending) return;
    state.followPending = true;
    try {
      var res = await miniTool.followAuthor();
      if (res && typeof res.follow_status === 'number' && res.follow_status !== -1) {
        state.followStatus = res.follow_status;
        renderFollowButton();
        if (res.follow_status === 1) {
          showToast('已关注作者，下次考期随时打开用');
        }
      }
    } catch (err) {
      showToast('关注操作未完成');
    } finally {
      state.followPending = false;
    }
  }

  // Unified pointer + touch pan & pinch-zoom interaction on cropStage
  var gesture = {
    mode: 'none',
    startX: 0,
    startY: 0,
    baseOffsetX: 0,
    baseOffsetY: 0,
    startPinchDist: 0,
    baseZoom: 1
  };

  function getTouchDistance(t1, t2) {
    var dx = t1.clientX - t2.clientX;
    var dy = t1.clientY - t2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  function bindCropGestures() {
    var stage = dom.cropStage;
    if (!stage) return;

    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length === 1) {
        gesture.mode = 'pan';
        gesture.startX = e.touches[0].clientX;
        gesture.startY = e.touches[0].clientY;
        gesture.baseOffsetX = state.offsetX;
        gesture.baseOffsetY = state.offsetY;
      } else if (e.touches.length >= 2) {
        gesture.mode = 'pinch';
        gesture.startPinchDist = getTouchDistance(e.touches[0], e.touches[1]);
        gesture.baseZoom = state.zoom;
      }
    }, { passive: true });

    stage.addEventListener('touchmove', function (e) {
      if (gesture.mode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        state.offsetX = Engine.clamp(gesture.baseOffsetX + (e.touches[0].clientX - gesture.startX), -220, 220);
        state.offsetY = Engine.clamp(gesture.baseOffsetY + (e.touches[0].clientY - gesture.startY), -260, 260);
        schedulePreviewRender();
      } else if (gesture.mode === 'pinch' && e.touches.length >= 2 && gesture.startPinchDist > 5) {
        e.preventDefault();
        var dist = getTouchDistance(e.touches[0], e.touches[1]);
        var nextZoom = Engine.clamp(gesture.baseZoom * (dist / gesture.startPinchDist), 0.6, 3.0);
        state.zoom = Math.round(nextZoom * 100) / 100;
        dom.zoomRange.value = String(state.zoom);
        dom.zoomValue.textContent = state.zoom.toFixed(2) + 'x';
        schedulePreviewRender();
      }
    }, { passive: false });

    stage.addEventListener('touchend', function (e) {
      if (e.touches.length === 0) {
        gesture.mode = 'none';
      }
    });

    stage.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      gesture.mode = 'mouse-pan';
      gesture.startX = e.clientX;
      gesture.startY = e.clientY;
      gesture.baseOffsetX = state.offsetX;
      gesture.baseOffsetY = state.offsetY;
    });

    window.addEventListener('mousemove', function (e) {
      if (gesture.mode !== 'mouse-pan') return;
      state.offsetX = Engine.clamp(gesture.baseOffsetX + (e.clientX - gesture.startX), -220, 220);
      state.offsetY = Engine.clamp(gesture.baseOffsetY + (e.clientY - gesture.startY), -260, 260);
      schedulePreviewRender();
    });

    window.addEventListener('mouseup', function () {
      if (gesture.mode === 'mouse-pan') {
        gesture.mode = 'none';
      }
    });
  }

  function bindEvents() {
    dom.presetGrid.addEventListener('click', function (e) {
      var target = e.target;
      while (target && target !== dom.presetGrid) {
        if (target.getAttribute && target.getAttribute('data-preset')) {
          selectPreset(target.getAttribute('data-preset'));
          return;
        }
        target = target.parentNode;
      }
    });

    var customInputs = [dom.customW, dom.customH, dom.customMinKB, dom.customMaxKB];
    for (var i = 0; i < customInputs.length; i += 1) {
      customInputs[i].addEventListener('input', function () {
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
    }

    dom.toggleGuidesBtn.addEventListener('click', function () {
      state.showGuides = !state.showGuides;
      if (state.showGuides) {
        dom.guideOverlay.classList.remove('is-hidden');
        dom.toggleGuidesBtn.classList.add('is-active');
        dom.toggleGuidesBtn.textContent = '对齐线: 开';
      } else {
        dom.guideOverlay.classList.add('is-hidden');
        dom.toggleGuidesBtn.classList.remove('is-active');
        dom.toggleGuidesBtn.textContent = '对齐线: 关';
      }
    });

    dom.photoFileInput.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (file) {
        loadUserPhotoFile(file);
      }
      e.target.value = '';
    });

    dom.useSampleBtn.addEventListener('click', function () {
      loadSamplePortrait();
    });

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
      var target = e.target;
      while (target && target !== dom.bgSwatchRow) {
        if (target.getAttribute && target.getAttribute('data-bg')) {
          state.bgHex = target.getAttribute('data-bg');
          renderBgSwatches();
          schedulePreviewRender();
          return;
        }
        target = target.parentNode;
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
    dom.genSheetBtn.addEventListener('click', runGenerateSheet);
    dom.saveSingleBtn.addEventListener('click', function () {
      var url = state.lastSingleResult ? state.lastSingleResult.dataUrl : null;
      saveImageWithXhsOrFallback(url, '标准寸照');
    });
    dom.saveSheetBtn.addEventListener('click', function () {
      saveImageWithXhsOrFallback(state.lastSheetDataUrl, '6寸排版图');
    });
    dom.postNoteBtn.addEventListener('click', handlePostNote);
    dom.shareToolBtn.addEventListener('click', handleShareTool);
    dom.followBtn.addEventListener('click', handleFollowAuthor);

    bindCropGestures();
  }

  function bootstrap() {
    renderPresetButtons();
    renderBgSwatches();
    syncSpecUI();
    loadSamplePortrait();
    bindEvents();
    initXhsCapabilities();
  }

  bootstrap();
})();
