(function (root) {
  'use strict';

  var PRESETS = [
    {
      id: 'guokao',
      name: '国考 / 省考严审',
      shortName: '国考严审',
      width: 295,
      height: 413,
      minKB: 15,
      maxKB: 28,
      defaultBg: '#2B6CB0',
      badge: '15–28 KB',
      hint: '精准锁定 15–28 KB（严丝合缝命中 >10KB 且 <30KB 审核线）'
    },
    {
      id: 'jiaozizheng',
      name: '教师资格证 (NTCE)',
      shortName: '教资报名',
      width: 295,
      height: 413,
      minKB: 20,
      maxKB: 150,
      defaultBg: '#FFFFFF',
      badge: '≤150 KB',
      hint: '295×413 px 免冠白底证件照 · 严格压入 150 KB 内'
    },
    {
      id: 'cet',
      name: '四六级 / 计算机等级',
      shortName: '四六级/NCRE',
      width: 144,
      height: 192,
      minKB: 5,
      maxKB: 19,
      defaultBg: '#2B6CB0',
      badge: '≤19 KB',
      hint: '144×192 px · 严格低于 20 KB 上限防报名拒收'
    },
    {
      id: 'one-inch',
      name: '标准一寸照',
      shortName: '标准一寸',
      width: 295,
      height: 413,
      minKB: 20,
      maxKB: 200,
      defaultBg: '#FFFFFF',
      badge: '295×413',
      hint: '25×35mm @ 300DPI · 简历、毕业证、普通资格证通用'
    },
    {
      id: 'small-one-inch',
      name: '小一寸 (驾驶证)',
      shortName: '小一寸',
      width: 260,
      height: 378,
      minKB: 20,
      maxKB: 200,
      defaultBg: '#FFFFFF',
      badge: '260×378',
      hint: '22×32mm @ 300DPI · 驾驶证与部分职业资格证'
    },
    {
      id: 'two-inch',
      name: '标准二寸照',
      shortName: '标准二寸',
      width: 413,
      height: 579,
      minKB: 30,
      maxKB: 300,
      defaultBg: '#FFFFFF',
      badge: '413×579',
      hint: '35×49mm @ 300DPI · 护照、考编体检、证书'
    },
    {
      id: 'us-visa',
      name: '美签 / 海外签证',
      shortName: '美签 600',
      width: 600,
      height: 600,
      minKB: 40,
      maxKB: 240,
      defaultBg: '#FFFFFF',
      badge: '600×600',
      hint: '2×2 英寸 @ 300DPI · DS-160 等纯白底正方证件照'
    },
    {
      id: 'custom',
      name: '自定义规格',
      shortName: '自定义',
      width: 295,
      height: 413,
      minKB: 15,
      maxKB: 50,
      defaultBg: 'keep',
      badge: '自定义',
      hint: '自由设定像素宽高与 [minKB, maxKB] 字节上下限'
    }
  ];

  var BG_OPTIONS = [
    { id: 'keep', label: '保留原底', hex: 'keep', rgb: null },
    { id: 'blue', label: '证件蓝', hex: '#2B6CB0', rgb: [43, 108, 176] },
    { id: 'white', label: '证件白', hex: '#FFFFFF', rgb: [255, 255, 255] },
    { id: 'red', label: '证件红', hex: '#C53030', rgb: [197, 48, 48] }
  ];

  function clamp(val, min, max) {
    if (val < min) return min;
    if (val > max) return max;
    return val;
  }

  function getPresetById(id) {
    for (var i = 0; i < PRESETS.length; i += 1) {
      if (PRESETS[i].id === id) {
        return Object.assign({}, PRESETS[i]);
      }
    }
    return Object.assign({}, PRESETS[0]);
  }

  function getBgOption(hexOrId) {
    for (var i = 0; i < BG_OPTIONS.length; i += 1) {
      if (BG_OPTIONS[i].id === hexOrId || BG_OPTIONS[i].hex === hexOrId) {
        return BG_OPTIONS[i];
      }
    }
    return BG_OPTIONS[0];
  }

  function normalizeSpec(spec) {
    var src = spec || {};
    var width = Math.round(Number(src.width) || 295);
    var height = Math.round(Number(src.height) || 413);
    width = clamp(width, 60, 2400);
    height = clamp(height, 60, 2400);

    var minKB = Number(src.minKB);
    var maxKB = Number(src.maxKB);
    if (!isFinite(minKB) || minKB < 1) minKB = 1;
    if (!isFinite(maxKB) || maxKB < 2) maxKB = 200;
    minKB = clamp(Math.round(minKB * 10) / 10, 1, 2048);
    maxKB = clamp(Math.round(maxKB * 10) / 10, 1, 4096);
    if (minKB > maxKB) {
      var tmp = minKB;
      minKB = maxKB;
      maxKB = tmp;
    }

    return {
      id: src.id || 'custom',
      name: src.name || '自定义规格',
      width: width,
      height: height,
      minKB: minKB,
      maxKB: maxKB
    };
  }

  function exactBytesFromDataUrl(dataUrl) {
    if (typeof dataUrl !== 'string') return 0;
    var commaIdx = dataUrl.indexOf(',');
    var b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    var len = b64.length;
    if (len === 0) return 0;
    var pad = 0;
    if (b64.charAt(len - 1) === '=') pad += 1;
    if (len > 1 && b64.charAt(len - 2) === '=') pad += 1;
    return Math.floor((len * 3) / 4) - pad;
  }

  function dataUrlToBytes(dataUrl) {
    var commaIdx = dataUrl.indexOf(',');
    var b64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    var binary = atob(b64);
    var len = binary.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function bytesToDataUrl(bytes, mime) {
    var m = mime || 'image/jpeg';
    var chunkSize = 8192;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunkSize) {
      var slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
      parts.push(String.fromCharCode.apply(null, slice));
    }
    return 'data:' + m + ';base64,' + btoa(parts.join(''));
  }

  function computeCoverScale(srcW, srcH, dstW, dstH) {
    if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return 1;
    return Math.max(dstW / srcW, dstH / srcH);
  }

  function redmeanDistance(r1, g1, b1, r2, g2, b2) {
    var rmean = (r1 + r2) * 0.5;
    var dr = r1 - r2;
    var dg = g1 - g2;
    var db = b1 - b2;
    var term = ((512 + rmean) * dr * dr) / 256 + 4 * dg * dg + ((767 - rmean) * db * db) / 256;
    return Math.sqrt(term) / 3;
  }

  function chromaAwareDistance(r1, g1, b1, r2, g2, b2) {
    var base = redmeanDistance(r1, g1, b1, r2, g2, b2);
    var dRG = Math.abs((r1 - g1) - (r2 - g2));
    var dRB = Math.abs((r1 - b1) - (r2 - b2));
    var dGB = Math.abs((g1 - b1) - (g2 - b2));
    return base + (dRG + dRB + dGB) * 0.35;
  }

  function estimatePerimeterBgColor(rgba, width, height) {
    var bins = {};
    var topLimit = Math.max(2, Math.floor(height * 0.08));
    var sideLimit = Math.floor(height * 0.65);
    var sideMargin = Math.max(2, Math.floor(width * 0.06));
    var samples = [];
    var x;
    var y;
    var idx;
    var r;
    var g;
    var b;
    var key;

    for (y = 0; y < topLimit; y += 1) {
      for (x = 0; x < width; x += 2) {
        idx = (y * width + x) * 4;
        if (rgba[idx + 3] < 128) continue;
        r = rgba[idx];
        g = rgba[idx + 1];
        b = rgba[idx + 2];
        key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
        bins[key] = (bins[key] || 0) + 1;
        samples.push([r, g, b, key]);
      }
    }

    for (y = topLimit; y < sideLimit; y += 2) {
      for (x = 0; x < sideMargin; x += 1) {
        idx = (y * width + x) * 4;
        if (rgba[idx + 3] >= 128) {
          r = rgba[idx];
          g = rgba[idx + 1];
          b = rgba[idx + 2];
          key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          bins[key] = (bins[key] || 0) + 1;
          samples.push([r, g, b, key]);
        }
        var rx = width - 1 - x;
        idx = (y * width + rx) * 4;
        if (rgba[idx + 3] >= 128) {
          r = rgba[idx];
          g = rgba[idx + 1];
          b = rgba[idx + 2];
          key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
          bins[key] = (bins[key] || 0) + 1;
          samples.push([r, g, b, key]);
        }
      }
    }

    if (samples.length === 0) {
      return [255, 255, 255];
    }

    var bestKey = samples[0][3];
    var bestCount = -1;
    var keys = Object.keys(bins);
    for (var k = 0; k < keys.length; k += 1) {
      var binKey = Number(keys[k]);
      if (bins[binKey] > bestCount) {
        bestCount = bins[binKey];
        bestKey = binKey;
      }
    }

    var seedR = ((bestKey >> 8) & 15) * 16 + 8;
    var seedG = ((bestKey >> 4) & 15) * 16 + 8;
    var seedB = (bestKey & 15) * 16 + 8;

    var sumR = 0;
    var sumG = 0;
    var sumB = 0;
    var count = 0;
    for (var s = 0; s < samples.length; s += 1) {
      var item = samples[s];
      if (redmeanDistance(item[0], item[1], item[2], seedR, seedG, seedB) <= 22) {
        sumR += item[0];
        sumG += item[1];
        sumB += item[2];
        count += 1;
      }
    }

    if (count === 0) {
      return [seedR, seedG, seedB];
    }
    return [Math.round(sumR / count), Math.round(sumG / count), Math.round(sumB / count)];
  }

  /**
   * Smart perimeter-connected perceptual color-distance background replacement.
   * Keeps interior clothing/eyes untouched and avoids blurring foreground details.
   */
  function replaceBackgroundPixels(rgba, width, height, targetRgb, options) {
    if (!targetRgb || targetRgb.length < 3) return rgba;
    var opts = options || {};
    var tolerance = clamp(Number(opts.tolerance !== undefined ? opts.tolerance : 34), 8, 85);
    var feather = clamp(Number(opts.feather !== undefined ? opts.feather : 1.4), 0, 3);
    var n = width * height;
    if (n === 0) return rgba;

    var bgColor = opts.bgColor || estimatePerimeterBgColor(rgba, width, height);
    var bgR = bgColor[0];
    var bgG = bgColor[1];
    var bgB = bgColor[2];
    var newR = targetRgb[0];
    var newG = targetRgb[1];
    var newB = targetRgb[2];

    var distMap = new Float32Array(n);
    var i;
    var p;
    for (i = 0; i < n; i += 1) {
      p = i * 4;
      if (rgba[p + 3] < 32) {
        distMap[i] = 0;
      } else {
        distMap[i] = chromaAwareDistance(rgba[p], rgba[p + 1], rgba[p + 2], bgR, bgG, bgB);
      }
    }

    var softMax = tolerance * 1.15 + 4;
    var outerMask = new Uint8Array(n);
    var queue = new Int32Array(n);
    var head = 0;
    var tail = 0;

    function trySeed(idx) {
      if (outerMask[idx] === 0 && distMap[idx] <= softMax) {
        outerMask[idx] = 1;
        queue[tail] = idx;
        tail += 1;
      }
    }

    var x;
    var y;
    for (x = 0; x < width; x += 1) {
      trySeed(x);
    }
    var sideMaxY = Math.floor(height * 0.88);
    for (y = 1; y < sideMaxY; y += 1) {
      trySeed(y * width);
      trySeed(y * width + (width - 1));
    }
    trySeed((height - 1) * width);
    trySeed((height - 1) * width + (width - 1));

    while (head < tail) {
      var cur = queue[head];
      head += 1;
      var cx = cur % width;
      var cy = (cur - cx) / width;
      if (cx > 0) trySeed(cur - 1);
      if (cx + 1 < width) trySeed(cur + 1);
      if (cy > 0) trySeed(cur - width);
      if (cy + 1 < height) trySeed(cur + width);
    }

    var edgeZone = new Uint8Array(n);
    for (y = 0; y < height; y += 1) {
      for (x = 0; x < width; x += 1) {
        var cIdx = y * width + x;
        if (outerMask[cIdx] === 1) {
          edgeZone[cIdx] = 1;
          continue;
        }
        if (
          (x > 0 && outerMask[cIdx - 1] === 1) ||
          (x + 1 < width && outerMask[cIdx + 1] === 1) ||
          (y > 0 && outerMask[cIdx - width] === 1) ||
          (y + 1 < height && outerMask[cIdx + width] === 1)
        ) {
          edgeZone[cIdx] = 1;
        }
      }
    }

    var hardThresh = Math.max(4, tolerance * 0.68);
    var softThresh = Math.max(hardThresh + 4, tolerance * 1.38 + 4);
    var alphaMap = new Float32Array(n);
    for (i = 0; i < n; i += 1) {
      if (edgeZone[i] === 0) {
        alphaMap[i] = 1;
      } else {
        var d = distMap[i];
        if (d <= hardThresh) {
          alphaMap[i] = 0;
        } else if (d >= softThresh) {
          alphaMap[i] = 1;
        } else {
          var t = (d - hardThresh) / (softThresh - hardThresh);
          alphaMap[i] = t * t * (3 - 2 * t);
        }
      }
    }

    if (feather > 0.05) {
      var blurredAlpha = new Float32Array(alphaMap);
      var blend = Math.min(1, feather / 2.2);
      for (y = 1; y < height - 1; y += 1) {
        for (x = 1; x < width - 1; x += 1) {
          var idx0 = y * width + x;
          var a0 = alphaMap[idx0];
          if (edgeZone[idx0] === 0 && a0 === 1) continue;
          var nearTransition =
            (a0 > 0.01 && a0 < 0.99) ||
            alphaMap[idx0 - 1] !== a0 ||
            alphaMap[idx0 + 1] !== a0 ||
            alphaMap[idx0 - width] !== a0 ||
            alphaMap[idx0 + width] !== a0;
          if (!nearTransition) continue;
          var avg =
            (alphaMap[idx0 - width - 1] +
              alphaMap[idx0 - width] * 2 +
              alphaMap[idx0 - width + 1] +
              alphaMap[idx0 - 1] * 2 +
              a0 * 4 +
              alphaMap[idx0 + 1] * 2 +
              alphaMap[idx0 + width - 1] +
              alphaMap[idx0 + width] * 2 +
              alphaMap[idx0 + width + 1]) /
            16;
          blurredAlpha[idx0] = a0 * (1 - blend) + avg * blend;
        }
      }
      alphaMap = blurredAlpha;
    }

    for (i = 0; i < n; i += 1) {
      p = i * 4;
      var origAlpha = rgba[p + 3] / 255;
      var a = alphaMap[i] * origAlpha;
      if (a <= 0.002) {
        rgba[p] = newR;
        rgba[p + 1] = newG;
        rgba[p + 2] = newB;
        rgba[p + 3] = 255;
      } else if (a < 0.998) {
        var r0 = rgba[p];
        var g0 = rgba[p + 1];
        var b0 = rgba[p + 2];
        var denom = Math.max(0.32, a);
        var fgR = clamp((r0 - (1 - a) * bgR * 0.72) / denom, 0, 255);
        var fgG = clamp((g0 - (1 - a) * bgG * 0.72) / denom, 0, 255);
        var fgB = clamp((b0 - (1 - a) * bgB * 0.72) / denom, 0, 255);
        rgba[p] = Math.round(fgR * a + newR * (1 - a));
        rgba[p + 1] = Math.round(fgG * a + newG * (1 - a));
        rgba[p + 2] = Math.round(fgB * a + newB * (1 - a));
        rgba[p + 3] = 255;
      } else {
        rgba[p + 3] = 255;
      }
    }

    return rgba;
  }

  /**
   * Subtle deterministic sensor micro-grain applied in-place on RGBA buffer
   * to lift entropy cleanly when ultra-clean portraits fall below minKB.
   */
  function applyMicroGrainPixels(rgba, width, height, amplitude) {
    var amp = clamp(Math.round(amplitude), 1, 24);
    var n = width * height;
    for (var i = 0; i < n; i += 1) {
      var p = i * 4;
      var h = (i * 1103515245 + 12345) >>> 16;
      var noise = ((h % (amp * 2 + 1)) - amp);
      rgba[p] = clamp(rgba[p] + noise, 0, 255);
      rgba[p + 1] = clamp(rgba[p + 1] + noise, 0, 255);
      rgba[p + 2] = clamp(rgba[p + 2] + noise, 0, 255);
    }
    return rgba;
  }

  /**
   * Inserts standard ITU-T T.81 JPEG COM (0xFF 0xFE) padding right after SOI (0xFF 0xD8)
   * so exact output byte size lands inside [minBytes, maxBytes] even on flat synthetic images.
   */
  function insertJpegComPadding(jpegBytes, targetTotalBytes) {
    if (!jpegBytes || jpegBytes.length < 4 || jpegBytes[0] !== 0xff || jpegBytes[1] !== 0xd8) {
      return jpegBytes;
    }
    var diff = targetTotalBytes - jpegBytes.length;
    if (diff <= 0) return jpegBytes;

    var segments = [];
    var remaining = diff;
    while (remaining > 0) {
      var segTotal = Math.min(remaining, 65533);
      if (remaining > 65533 && remaining - segTotal < 4) {
        segTotal = 65529;
      }
      if (segTotal < 4) {
        segTotal = 4;
      }
      var lengthField = segTotal - 2;
      var payloadLen = lengthField - 2;
      var seg = new Uint8Array(segTotal);
      seg[0] = 0xff;
      seg[1] = 0xfe;
      seg[2] = (lengthField >> 8) & 0xff;
      seg[3] = lengthField & 0xff;
      for (var j = 0; j < payloadLen; j += 1) {
        seg[4 + j] = 0x20;
      }
      segments.push(seg);
      remaining -= segTotal;
    }

    var totalAdd = 0;
    for (var s = 0; s < segments.length; s += 1) {
      totalAdd += segments[s].length;
    }
    var out = new Uint8Array(jpegBytes.length + totalAdd);
    out[0] = jpegBytes[0];
    out[1] = jpegBytes[1];
    var offset = 2;
    for (s = 0; s < segments.length; s += 1) {
      out.set(segments[s], offset);
      offset += segments[s].length;
    }
    out.set(jpegBytes.subarray(2), offset);
    return out;
  }

  function defaultCreateCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function defaultCloneCanvas(source) {
    var c = defaultCreateCanvas(source.width, source.height);
    var ctx = c.getContext('2d');
    ctx.drawImage(source, 0, 0);
    return c;
  }

  function defaultEncodeJpeg(canvas, quality) {
    var dataUrl = canvas.toDataURL('image/jpeg', clamp(quality, 0.01, 1.0));
    return {
      dataUrl: dataUrl,
      bytes: exactBytesFromDataUrl(dataUrl)
    };
  }

  function defaultApplyGrain(sourceCanvas, amplitude) {
    var cloned = defaultCloneCanvas(sourceCanvas);
    var ctx = cloned.getContext('2d');
    var imgData = ctx.getImageData(0, 0, cloned.width, cloned.height);
    applyMicroGrainPixels(imgData.data, cloned.width, cloned.height, amplitude);
    ctx.putImageData(imgData, 0, 0);
    return cloned;
  }

  function defaultResampleCanvas(sourceCanvas, scale, targetW, targetH) {
    var smallW = Math.max(32, Math.round(targetW * scale));
    var smallH = Math.max(32, Math.round(targetH * scale));
    var small = defaultCreateCanvas(smallW, smallH);
    var sCtx = small.getContext('2d');
    sCtx.imageSmoothingEnabled = true;
    sCtx.drawImage(sourceCanvas, 0, 0, smallW, smallH);

    var out = defaultCreateCanvas(targetW, targetH);
    var oCtx = out.getContext('2d');
    oCtx.imageSmoothingEnabled = true;
    oCtx.drawImage(small, 0, 0, targetW, targetH);
    return out;
  }

  function binarySearchQuality(canvas, minBytes, maxBytes, qLow, qHigh, iterations, encodeFn) {
    var lo = qLow;
    var hi = qHigh;
    var bestInRange = null;
    var lastRes = null;

    for (var i = 0; i < iterations; i += 1) {
      var mid = (lo + hi) / 2;
      var encoded = encodeFn(canvas, mid);
      lastRes = {
        dataUrl: encoded.dataUrl,
        bytes: encoded.bytes,
        quality: mid
      };

      if (encoded.bytes >= minBytes && encoded.bytes <= maxBytes) {
        if (!bestInRange || mid > bestInRange.quality) {
          bestInRange = lastRes;
        }
        lo = mid;
      } else if (encoded.bytes > maxBytes) {
        hi = mid;
      } else {
        lo = mid;
      }
    }

    return {
      bestInRange: bestInRange,
      lastRes: lastRes
    };
  }

  function applyComFallback(encodedResult, minBytes, maxBytes, padFn) {
    if (!encodedResult || !encodedResult.dataUrl) return null;
    var targetBytes = Math.floor((minBytes + maxBytes) / 2);
    if (targetBytes - encodedResult.bytes < 4) {
      targetBytes = minBytes + 4 <= maxBytes ? minBytes + 4 : minBytes;
    }
    var rawBytes = dataUrlToBytes(encodedResult.dataUrl);
    if (rawBytes.length >= 4 && rawBytes[0] === 0xff && rawBytes[1] === 0xd8) {
      var padded = padFn(rawBytes, targetBytes);
      var newDataUrl = bytesToDataUrl(padded, 'image/jpeg');
      var newByteLen = exactBytesFromDataUrl(newDataUrl);
      if (newByteLen >= minBytes && newByteLen <= maxBytes) {
        return {
          dataUrl: newDataUrl,
          bytes: newByteLen,
          quality: encodedResult.quality
        };
      }
    }
    return null;
  }

  /**
   * Compress canvas to hit [minKB, maxKB] strictly at exact target pixel size.
   */
  function compressToTargetKB(sourceCanvas, specInput, hooks) {
    var spec = normalizeSpec(specInput);
    var h = hooks || {};
    var encodeFn = h.encodeJpeg || defaultEncodeJpeg;
    var grainFn = h.applyGrain || defaultApplyGrain;
    var resampleFn = h.resample || defaultResampleCanvas;
    var padFn = h.padJpegCom || insertJpegComPadding;

    var minBytes = Math.round(spec.minKB * 1024);
    var maxBytes = Math.round(spec.maxKB * 1024);
    if (minBytes > maxBytes) minBytes = maxBytes;

    function buildResult(res, method, scale) {
      var kb = Math.round((res.bytes / 1024) * 10) / 10;
      return {
        dataUrl: res.dataUrl,
        bytes: res.bytes,
        kb: kb,
        width: spec.width,
        height: spec.height,
        minKB: spec.minKB,
        maxKB: spec.maxKB,
        quality: Math.round(res.quality * 100) / 100,
        scale: scale,
        method: method,
        withinTarget: res.bytes >= minBytes && res.bytes <= maxBytes
      };
    }

    var highInit = encodeFn(sourceCanvas, 0.96);
    if (highInit.bytes >= minBytes && highInit.bytes <= maxBytes) {
      var upperSearch = binarySearchQuality(sourceCanvas, minBytes, maxBytes, 0.95, 0.99, 6, encodeFn);
      if (upperSearch.bestInRange) {
        return buildResult(upperSearch.bestInRange, 'quality-binary-search', 1);
      }
      return buildResult(
        { dataUrl: highInit.dataUrl, bytes: highInit.bytes, quality: 0.96 },
        'quality-binary-search',
        1
      );
    }

    var lowInit = encodeFn(sourceCanvas, 0.12);
    if (lowInit.bytes >= minBytes && lowInit.bytes <= maxBytes) {
      var searchLow = binarySearchQuality(sourceCanvas, minBytes, maxBytes, 0.12, 0.96, 14, encodeFn);
      if (searchLow.bestInRange) {
        return buildResult(searchLow.bestInRange, 'quality-binary-search', 1);
      }
      return buildResult(
        { dataUrl: lowInit.dataUrl, bytes: lowInit.bytes, quality: 0.12 },
        'quality-binary-search',
        1
      );
    }

    if (highInit.bytes > maxBytes && lowInit.bytes < minBytes) {
      var mainSearch = binarySearchQuality(sourceCanvas, minBytes, maxBytes, 0.12, 0.96, 14, encodeFn);
      if (mainSearch.bestInRange) {
        return buildResult(mainSearch.bestInRange, 'quality-binary-search', 1);
      }
    }

    if (highInit.bytes < minBytes) {
      var ultraQSearch = binarySearchQuality(sourceCanvas, minBytes, maxBytes, 0.96, 1.0, 7, encodeFn);
      if (ultraQSearch.bestInRange) {
        return buildResult(ultraQSearch.bestInRange, 'high-quality-match', 1);
      }

      var maxNative = encodeFn(sourceCanvas, 1.0);
      if (maxNative.bytes >= minBytes && maxNative.bytes <= maxBytes) {
        return buildResult({ dataUrl: maxNative.dataUrl, bytes: maxNative.bytes, quality: 1.0 }, 'high-quality-match', 1);
      }

      var amps = [2, 4, 7, 11, 16];
      for (var a = 0; a < amps.length; a += 1) {
        var grained = grainFn(sourceCanvas, amps[a]);
        var gHigh = encodeFn(grained, 0.96);
        if (gHigh.bytes >= minBytes) {
          var gSearch = binarySearchQuality(grained, minBytes, maxBytes, 0.35, 0.96, 12, encodeFn);
          if (gSearch.bestInRange) {
            return buildResult(gSearch.bestInRange, 'micro-grain-dither', 1);
          }
          if (gHigh.bytes <= maxBytes) {
            return buildResult({ dataUrl: gHigh.dataUrl, bytes: gHigh.bytes, quality: 0.96 }, 'micro-grain-dither', 1);
          }
        }
      }

      var paddedBest = applyComFallback(
        { dataUrl: maxNative.dataUrl, bytes: maxNative.bytes, quality: 1.0 },
        minBytes,
        maxBytes,
        padFn
      );
      if (paddedBest) {
        return buildResult(paddedBest, 'jpeg-com-pad', 1);
      }
      return buildResult({ dataUrl: maxNative.dataUrl, bytes: maxNative.bytes, quality: 1.0 }, 'max-possible-clamped', 1);
    }

    var scales = [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
    var smallestSeen = { dataUrl: lowInit.dataUrl, bytes: lowInit.bytes, quality: 0.12, scale: 1 };

    for (var sIdx = 0; sIdx < scales.length; sIdx += 1) {
      var scale = scales[sIdx];
      var resampled = resampleFn(sourceCanvas, scale, spec.width, spec.height);
      var rLow = encodeFn(resampled, 0.12);
      if (rLow.bytes < smallestSeen.bytes) {
        smallestSeen = { dataUrl: rLow.dataUrl, bytes: rLow.bytes, quality: 0.12, scale: scale };
      }
      if (rLow.bytes <= maxBytes) {
        if (rLow.bytes >= minBytes) {
          var rSearch = binarySearchQuality(resampled, minBytes, maxBytes, 0.12, 0.94, 13, encodeFn);
          if (rSearch.bestInRange) {
            return buildResult(rSearch.bestInRange, 'resample-binary-search', scale);
          }
          return buildResult({ dataUrl: rLow.dataUrl, bytes: rLow.bytes, quality: 0.12 }, 'resample-binary-search', scale);
        }

        var rHigh = encodeFn(resampled, 0.96);
        if (rHigh.bytes >= minBytes) {
          var rSearch2 = binarySearchQuality(resampled, minBytes, maxBytes, 0.12, 0.96, 13, encodeFn);
          if (rSearch2.bestInRange) {
            return buildResult(rSearch2.bestInRange, 'resample-binary-search', scale);
          }
        } else {
          var paddedResampled = applyComFallback(
            { dataUrl: rHigh.dataUrl, bytes: rHigh.bytes, quality: 0.96 },
            minBytes,
            maxBytes,
            padFn
          );
          if (paddedResampled) {
            return buildResult(paddedResampled, 'resample-com-pad', scale);
          }
        }
      }
    }

    var lowestScaleCanvas = resampleFn(sourceCanvas, 0.3, spec.width, spec.height);
    var extremeSearch = binarySearchQuality(lowestScaleCanvas, minBytes, maxBytes, 0.03, 0.12, 6, encodeFn);
    if (extremeSearch.bestInRange) {
      return buildResult(extremeSearch.bestInRange, 'resample-binary-search', 0.3);
    }
    var extremeLow = encodeFn(lowestScaleCanvas, 0.03);
    if (extremeLow.bytes < smallestSeen.bytes) {
      smallestSeen = { dataUrl: extremeLow.dataUrl, bytes: extremeLow.bytes, quality: 0.03, scale: 0.3 };
    }
    return buildResult(smallestSeen, 'min-possible-clamped', smallestSeen.scale);
  }

  /**
   * Computes exact 300 DPI physical tiling on standard 6-inch (4x6" = 1800x1200 px) photo paper.
   */
  function computeSixInchSheetLayout(photoW, photoH) {
    var sheetW = 1800;
    var sheetH = 1200;
    var footerH = 44;
    var usableH = sheetH - footerH;

    if (photoW <= 310 && photoH <= 440) {
      return {
        sheetW: sheetW,
        sheetH: sheetH,
        cols: 4,
        rows: 2,
        count: 8,
        rotated: false,
        cellW: photoW,
        cellH: photoH,
        footerH: footerH,
        label: '6寸相纸 8 连排 (4×2 · 300DPI物理等比)'
      };
    }

    if (photoW <= 440 && photoH <= 600) {
      return {
        sheetW: sheetW,
        sheetH: sheetH,
        cols: 3,
        rows: 2,
        count: 6,
        rotated: true,
        cellW: photoH,
        cellH: photoW,
        footerH: footerH,
        label: '6寸相纸 6 连排 (二寸横排 · 300DPI物理等比)'
      };
    }

    return {
      sheetW: sheetW,
      sheetH: sheetH,
      cols: 2,
      rows: 1,
      count: 2,
      rotated: false,
      cellW: Math.min(photoW, 760),
      cellH: Math.min(photoH, 960),
      footerH: footerH,
      label: '6寸相纸 2 连排 (大寸/签证 · 300DPI)'
    };
  }

  function renderSixInchSheetCanvas(photoCanvas, specInput, options) {
    var opts = options || {};
    var spec = normalizeSpec(specInput);
    var layout = computeSixInchSheetLayout(spec.width, spec.height);
    var sheet = defaultCreateCanvas(layout.sheetW, layout.sheetH);
    var ctx = sheet.getContext('2d');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, layout.sheetW, layout.sheetH);

    var gapX = Math.max(12, Math.floor((layout.sheetW - layout.cols * layout.cellW) / (layout.cols + 1)));
    var gapY = Math.max(18, Math.floor(((layout.sheetH - layout.footerH) - layout.rows * layout.cellH) / (layout.rows + 1)));
    var totalGridW = layout.cols * layout.cellW + (layout.cols - 1) * gapX;
    var totalGridH = layout.rows * layout.cellH + (layout.rows - 1) * gapY;
    var startX = Math.floor((layout.sheetW - totalGridW) / 2);
    var startY = Math.floor(((layout.sheetH - layout.footerH) - totalGridH) / 2);

    for (var r = 0; r < layout.rows; r += 1) {
      for (var c = 0; c < layout.cols; c += 1) {
        var x = startX + c * (layout.cellW + gapX);
        var y = startY + r * (layout.cellH + gapY);

        if (layout.rotated) {
          ctx.save();
          ctx.translate(x + layout.cellW / 2, y + layout.cellH / 2);
          ctx.rotate(-Math.PI / 2);
          ctx.drawImage(photoCanvas, -layout.cellH / 2, -layout.cellW / 2, layout.cellH, layout.cellW);
          ctx.restore();
        } else {
          ctx.drawImage(photoCanvas, x, y, layout.cellW, layout.cellH);
        }

        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - 0.5, y - 0.5, layout.cellW + 1, layout.cellH + 1);

        var tick = 10;
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x - tick, y);
        ctx.lineTo(x - 2, y);
        ctx.moveTo(x, y - tick);
        ctx.lineTo(x, y - 2);
        ctx.moveTo(x + layout.cellW + 2, y);
        ctx.lineTo(x + layout.cellW + tick, y);
        ctx.moveTo(x + layout.cellW, y - tick);
        ctx.lineTo(x + layout.cellW, y - 2);
        ctx.moveTo(x - tick, y + layout.cellH);
        ctx.lineTo(x - 2, y + layout.cellH);
        ctx.moveTo(x, y + layout.cellH + 2);
        ctx.lineTo(x, y + layout.cellH + tick);
        ctx.moveTo(x + layout.cellW + 2, y + layout.cellH);
        ctx.lineTo(x + layout.cellW + tick, y + layout.cellH);
        ctx.moveTo(x + layout.cellW, y + layout.cellH + 2);
        ctx.lineTo(x + layout.cellW, y + layout.cellH + tick);
        ctx.stroke();
      }
    }

    ctx.fillStyle = '#475569';
    ctx.font = '500 22px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      layout.label + ' · 单张 ' + spec.width + '×' + spec.height + 'px · 打印店选「6寸(4R)满幅无缩放」洗出',
      layout.sheetW / 2,
      layout.sheetH - 16
    );

    if (opts.watermark) {
      ctx.save();
      ctx.translate(layout.sheetW / 2, layout.sheetH / 2);
      ctx.rotate(-Math.PI / 6);
      ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
      ctx.font = '700 44px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      for (var wy = -600; wy <= 600; wy += 210) {
        for (var wx = -900; wx <= 900; wx += 580) {
          ctx.fillText('寸照精压 样张 · 解锁 ¥9.9 去水印', wx, wy);
        }
      }
      ctx.restore();
    }

    return {
      canvas: sheet,
      layout: layout,
      dataUrl: sheet.toDataURL('image/jpeg', 0.94)
    };
  }

  var api = {
    PRESETS: PRESETS,
    BG_OPTIONS: BG_OPTIONS,
    clamp: clamp,
    getPresetById: getPresetById,
    getBgOption: getBgOption,
    normalizeSpec: normalizeSpec,
    exactBytesFromDataUrl: exactBytesFromDataUrl,
    dataUrlToBytes: dataUrlToBytes,
    bytesToDataUrl: bytesToDataUrl,
    computeCoverScale: computeCoverScale,
    redmeanDistance: redmeanDistance,
    estimatePerimeterBgColor: estimatePerimeterBgColor,
    replaceBackgroundPixels: replaceBackgroundPixels,
    applyMicroGrainPixels: applyMicroGrainPixels,
    insertJpegComPadding: insertJpegComPadding,
    compressToTargetKB: compressToTargetKB,
    computeSixInchSheetLayout: computeSixInchSheetLayout,
    renderSixInchSheetCanvas: renderSixInchSheetCanvas
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.IdPhotoKBEngine = api;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {}));
