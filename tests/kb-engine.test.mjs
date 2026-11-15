import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');

const Engine = require(path.join(PROJECT_ROOT, 'src-minitool/assets/kb-engine.js'));
const License = require(path.join(PROJECT_ROOT, 'docs/assets/license.js'));

function makeFakeJpegDataUrl(totalBytes) {
  const size = Math.max(8, Math.round(totalBytes));
  const buf = Buffer.alloc(size, 0x33);
  buf[0] = 0xff;
  buf[1] = 0xd8;
  buf[2] = 0xff;
  buf[3] = 0xe0;
  buf[size - 2] = 0xff;
  buf[size - 1] = 0xd9;
  return 'data:image/jpeg;base64,' + buf.toString('base64');
}

test('preset specs match exam and visa audit windows', () => {
  const guokao = Engine.getPresetById('guokao');
  assert.equal(guokao.width, 295);
  assert.equal(guokao.height, 413);
  assert.equal(guokao.minKB, 15);
  assert.equal(guokao.maxKB, 28);
  assert.ok(guokao.minKB > 10 && guokao.maxKB < 30);

  const jiaozizheng = Engine.getPresetById('jiaozizheng');
  assert.equal(jiaozizheng.width, 295);
  assert.equal(jiaozizheng.height, 413);
  assert.ok(jiaozizheng.maxKB <= 150);

  const cet = Engine.getPresetById('cet');
  assert.equal(cet.width, 144);
  assert.equal(cet.height, 192);
  assert.ok(cet.maxKB <= 19);

  const usVisa = Engine.getPresetById('us-visa');
  assert.equal(usVisa.width, 600);
  assert.equal(usVisa.height, 600);
});

test('replaceBackgroundPixels replaces outer perimeter color while protecting enclosed white collar and face', () => {
  const w = 48;
  const h = 64;
  const rgba = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const p = (y * w + x) * 4;
      // Outer studio light blue-gray background with subtle shading
      rgba[p] = 205 + (x % 4);
      rgba[p + 1] = 218 + (y % 4);
      rgba[p + 2] = 235;
      rgba[p + 3] = 255;

      // Dark head + shoulders silhouette
      const inHead = Math.pow(x - 24, 2) / (11 * 11) + Math.pow(y - 24, 2) / (14 * 14) <= 1;
      const inBody = y >= 38 && Math.abs(x - 24) <= 17;
      if (inHead) {
        // Skin tone face center
        rgba[p] = 235;
        rgba[p + 1] = 195;
        rgba[p + 2] = 170;
      } else if (inBody) {
        // Dark suit
        rgba[p] = 30;
        rgba[p + 1] = 40;
        rgba[p + 2] = 58;
        // Enclosed bright shirt collar inside dark suit (must NOT be punched out!)
        if (y >= 44 && y <= 54 && Math.abs(x - 24) <= 5) {
          rgba[p] = 248;
          rgba[p + 1] = 248;
          rgba[p + 2] = 250;
        }
      }
    }
  }

  // Replace background with red [197, 48, 48]
  Engine.replaceBackgroundPixels(rgba, w, h, [197, 48, 48], { tolerance: 34, feather: 1.2 });

  // Top-left background pixel must become red
  assert.ok(rgba[0] > 185 && rgba[1] < 60 && rgba[2] < 60, 'top-left pixel should become red');
  // Center face pixel (24, 24) must stay untouched skin tone
  const faceIdx = (24 * w + 24) * 4;
  assert.equal(rgba[faceIdx], 235);
  assert.equal(rgba[faceIdx + 1], 195);
  assert.equal(rgba[faceIdx + 2], 170);
  // Enclosed white shirt collar (24, 48) must stay white
  const collarIdx = (48 * w + 24) * 4;
  assert.ok(rgba[collarIdx] > 240 && rgba[collarIdx + 1] > 240 && rgba[collarIdx + 2] > 240, 'enclosed white collar should remain untouched');
});

test('compressToTargetKB hits [15, 28] KB via quality binary search and maximizes quality', () => {
  const spec = Engine.getPresetById('guokao');
  const fakeCanvas = { width: 295, height: 413, grain: 0, scale: 1 };
  const res = Engine.compressToTargetKB(fakeCanvas, spec, {
    encodeJpeg(canvas, q) {
      const bytes = Math.round(7000 + Math.pow(q, 1.4) * 38000);
      return { dataUrl: makeFakeJpegDataUrl(bytes), bytes };
    },
    applyGrain(c, amp) {
      return { width: c.width, height: c.height, grain: amp, scale: c.scale };
    },
    resample(c, scale, w, h) {
      return { width: w, height: h, grain: c.grain, scale };
    }
  });

  assert.equal(res.withinTarget, true);
  assert.equal(res.width, 295);
  assert.equal(res.height, 413);
  assert.ok(res.bytes >= 15 * 1024 && res.bytes <= 28 * 1024, `bytes ${res.bytes} out of [15KB, 28KB]`);
  assert.equal(res.method, 'quality-binary-search');
  assert.ok(res.quality > 0.55, 'should select highest valid quality near upper bound');
});

test('compressToTargetKB lifts ultra-small white-background photos into [minKB, maxKB] via micro-grain or COM pad', () => {
  const spec = Engine.getPresetById('guokao');
  const fakeCanvas = { width: 295, height: 413, grain: 0, scale: 1 };

  // Case A: grain lifts size into target window
  const resGrain = Engine.compressToTargetKB(fakeCanvas, spec, {
    encodeJpeg(canvas, q) {
      const base = 6000 + canvas.grain * 2400;
      const bytes = Math.round(base + q * 6500);
      return { dataUrl: makeFakeJpegDataUrl(bytes), bytes };
    },
    applyGrain(c, amp) {
      return { width: c.width, height: c.height, grain: amp, scale: c.scale };
    },
    resample(c, scale, w, h) {
      return { width: w, height: h, grain: c.grain, scale };
    }
  });

  assert.equal(resGrain.withinTarget, true);
  assert.ok(resGrain.bytes >= 15 * 1024 && resGrain.bytes <= 28 * 1024);
  assert.equal(resGrain.method, 'micro-grain-dither');

  // Case B: ultra-flat synthetic image falls back to valid JPEG COM padding
  const resCom = Engine.compressToTargetKB(fakeCanvas, spec, {
    encodeJpeg(_canvas, _q) {
      return { dataUrl: makeFakeJpegDataUrl(9000), bytes: 9000 };
    },
    applyGrain(c, amp) {
      return { width: c.width, height: c.height, grain: amp, scale: c.scale };
    },
    resample(c, scale, w, h) {
      return { width: w, height: h, grain: c.grain, scale };
    }
  });

  assert.equal(resCom.withinTarget, true);
  assert.ok(resCom.bytes >= 15 * 1024 && resCom.bytes <= 28 * 1024);
  assert.equal(resCom.method, 'jpeg-com-pad');
  const raw = Engine.dataUrlToBytes(resCom.dataUrl);
  assert.equal(raw[0], 0xff);
  assert.equal(raw[1], 0xd8);
  assert.equal(raw[2], 0xff);
  assert.equal(raw[3], 0xfe);
  assert.equal(raw[raw.length - 2], 0xff);
  assert.equal(raw[raw.length - 1], 0xd9);
});

test('compressToTargetKB downscales and restores exact dimensions when minimum quality exceeds maxKB (e.g., CET <=19KB)', () => {
  const spec = Engine.getPresetById('cet');
  const fakeCanvas = { width: 144, height: 192, grain: 0, scale: 1 };

  const res = Engine.compressToTargetKB(fakeCanvas, spec, {
    encodeJpeg(canvas, q) {
      const bytes = Math.round((22000 + Math.pow(q, 1.3) * 32000) * Math.pow(canvas.scale, 1.8));
      return { dataUrl: makeFakeJpegDataUrl(bytes), bytes };
    },
    applyGrain(c, amp) {
      return { width: c.width, height: c.height, grain: amp, scale: c.scale };
    },
    resample(c, scale, w, h) {
      return { width: w, height: h, grain: c.grain, scale };
    }
  });

  assert.equal(res.withinTarget, true);
  assert.equal(res.width, 144);
  assert.equal(res.height, 192);
  assert.ok(res.bytes >= 5 * 1024 && res.bytes <= 19 * 1024, `CET bytes ${res.bytes} must fit <=19KB`);
  assert.equal(res.method, 'resample-binary-search');
});

test('insertJpegComPadding handles 65535-byte boundary splits cleanly', () => {
  const base = Engine.dataUrlToBytes(makeFakeJpegDataUrl(100));
  const padded = Engine.insertJpegComPadding(base, 100 + 65535);
  assert.equal(padded.length, 65635);
  assert.equal(padded[0], 0xff);
  assert.equal(padded[1], 0xd8);
  assert.equal(padded[padded.length - 2], 0xff);
  assert.equal(padded[padded.length - 1], 0xd9);
});

test('computeSixInchSheetLayout lays out 8-up for 1-inch/CET and 6-up rotated for 2-inch on 1800x1200 paper', () => {
  const oneInch = Engine.computeSixInchSheetLayout(295, 413);
  assert.equal(oneInch.sheetW, 1800);
  assert.equal(oneInch.sheetH, 1200);
  assert.equal(oneInch.count, 8);
  assert.equal(oneInch.cols, 4);
  assert.equal(oneInch.rows, 2);

  const twoInch = Engine.computeSixInchSheetLayout(413, 579);
  assert.equal(twoInch.count, 6);
  assert.equal(twoInch.rotated, true);

  const visa = Engine.computeSixInchSheetLayout(600, 600);
  assert.equal(visa.count, 2);
});

test('Ed25519 OPC1 license verification matches expected public key and catches tampering/expiry/mismatch', async () => {
  assert.equal(License.PUBLIC_SPKI_BASE64, 'MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=');
  assert.equal(License.PRODUCT_ID, 'idphoto-kb');

  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spkiB64 = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
  const rawPub = publicKey.export({ format: 'der', type: 'spki' }).subarray(12);

  function signPayload(obj) {
    const payloadB64 = Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
    const sig = crypto.sign(null, Buffer.from(`OPC1.${payloadB64}`, 'utf8'), privateKey).toString('base64url');
    return { token: `OPC1.${payloadB64}.${sig}`, payloadB64, sig };
  }

  const valid = signPayload({ v: 1, p: 'idphoto-kb', e: 'buyer@example.com', plan: 'pro', iat: 1700000000, exp: 0 });
  const r1 = await License.verifyOpcLicense(valid.token, 'idphoto-kb', spkiB64);
  assert.equal(r1.valid, true);
  assert.equal(r1.payload.e, 'buyer@example.com');
  assert.equal(License.verifyEd25519Pure(Buffer.from(valid.sig, 'base64url'), Buffer.from(`OPC1.${valid.payloadB64}`), rawPub), true);

  const wildcard = signPayload({ v: 1, p: '*', e: 'vip@example.com', plan: 'all', iat: 1700000000, exp: 0 });
  const rWild = await License.verifyOpcLicense(wildcard.token, 'idphoto-kb', spkiB64);
  assert.equal(rWild.valid, true);

  const wrongProd = signPayload({ v: 1, p: 'agent-guard', e: 'a@b.com', plan: 'pro', iat: 1700000000, exp: 0 });
  const rWrong = await License.verifyOpcLicense(wrongProd.token, 'idphoto-kb', spkiB64);
  assert.equal(rWrong.valid, false);
  assert.equal(rWrong.reason, 'PRODUCT_MISMATCH');

  const expired = signPayload({ v: 1, p: 'idphoto-kb', e: 'a@b.com', plan: 'pro', iat: 1600000000, exp: 1600000010 });
  const rExp = await License.verifyOpcLicense(expired.token, 'idphoto-kb', spkiB64);
  assert.equal(rExp.valid, false);
  assert.equal(rExp.reason, 'EXPIRED');

  const tamperedToken = `OPC1.${valid.payloadB64}.${valid.sig.slice(0, -2)}AA`;
  const rTampered = await License.verifyOpcLicense(tamperedToken, 'idphoto-kb', spkiB64);
  assert.equal(rTampered.valid, false);
  assert.equal(rTampered.reason, 'BAD_SIGNATURE');
});

test('src-minitool has zero banned/ES2018+ patterns and dist zip has index.html at root', () => {
  const miniDir = path.join(PROJECT_ROOT, 'src-minitool');
  const banned = [
    /http:\/\//,
    /https:\/\//,
    /\bfetch\(/,
    /\bXMLHttpRequest\b/,
    /\bnew WebSocket\b/,
    /\beval\(/,
    /\bnew Function\b/,
    /\bWebAssembly\b/,
    /\bwindow\.open\b/,
    /<iframe\b/i,
    /\bdownload\b/i,
    /type=["']module["']/i,
    /\bonclick=/i,
    /\?\./,
    /\?\?/,
    /\.replaceAll\(/,
    /\.at\(/,
    /\bstructuredClone\b/,
    /\bObject\.hasOwn\b/,
    /\bglobalThis\b/,
    /\.\.\./
  ];

  function walk(dir) {
    let out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out = out.concat(walk(full));
      else out.push(full);
    }
    return out;
  }

  for (const file of walk(miniDir)) {
    const content = fs.readFileSync(file, 'utf8');
    for (const pat of banned) {
      assert.equal(pat.test(content), false, `Banned pattern ${pat} found in ${path.relative(PROJECT_ROOT, file)}`);
    }
  }

  const zipPath = path.join(PROJECT_ROOT, 'dist/idphoto-kb-minitool.zip');
  assert.ok(fs.existsSync(zipPath), 'dist/idphoto-kb-minitool.zip must exist');
  const listing = execFileSync('python3', [
    '-c',
    'import sys, zipfile; z=zipfile.ZipFile(sys.argv[1]); print("\\n".join(z.namelist()))',
    zipPath
  ], { encoding: 'utf8' }).trim().split('\n');

  assert.ok(listing.includes('index.html'), 'index.html must be at zip root');
  assert.ok(listing.includes('assets/app.js'), 'assets/app.js must exist in zip');
  assert.ok(listing.includes('assets/kb-engine.js'), 'assets/kb-engine.js must exist in zip');
  assert.ok(listing.includes('assets/style.css'), 'assets/style.css must exist in zip');
  assert.ok(!listing.some((name) => name.includes('.DS_Store')), 'zip must not contain .DS_Store');
});

test('real Pillow JPEG encoder validates exact [15, 28] KB Guokao and <=19 KB CET outputs and decodability', () => {
  function pilEncode(rgba, w, h, quality) {
    const py = `
import sys, io, base64
from PIL import Image
w, h, q = int(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3])
raw = base64.b64decode(sys.stdin.read())
im = Image.frombytes('RGBA', (w, h), raw).convert('RGB')
buf = io.BytesIO()
im.save(buf, format='JPEG', quality=q)
sys.stdout.write(base64.b64encode(buf.getvalue()).decode())
`;
    const qInt = Math.max(1, Math.min(95, Math.round(quality * 95)));
    const b64Out = execFileSync('python3', ['-c', py, String(w), String(h), String(qInt)], {
      input: Buffer.from(rgba).toString('base64'),
      encoding: 'utf8'
    });
    const dataUrl = 'data:image/jpeg;base64,' + b64Out;
    return { dataUrl, bytes: Engine.exactBytesFromDataUrl(dataUrl) };
  }

  function makePortraitBuffer(w, h, noisy) {
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = (y * w + x) * 4;
        const inHead = Math.pow(x - w * 0.5, 2) / Math.pow(w * 0.25, 2) + Math.pow(y - h * 0.42, 2) / Math.pow(h * 0.22, 2) <= 1;
        const inBody = y >= h * 0.68 && Math.abs(x - w * 0.5) <= w * 0.36;
        let r = 255, g = 255, b = 255;
        if (inHead) {
          r = 236; g = 194; b = 166;
        } else if (inBody) {
          r = 32; g = 45; b = 70;
        }
        if (noisy) {
          const jitter = ((x * 73 + y * 179) % 41) - 20;
          r = Math.max(0, Math.min(255, r + jitter));
          g = Math.max(0, Math.min(255, g + jitter));
          b = Math.max(0, Math.min(255, b + jitter));
        }
        rgba[p] = r; rgba[p + 1] = g; rgba[p + 2] = b; rgba[p + 3] = 255;
      }
    }
    return { width: w, height: h, rgba };
  }

  // 1) Clean low-entropy portrait that naturally encodes < 15 KB at q=0.95 -> lifted into [15, 28] KB
  const cleanCanvas = makePortraitBuffer(295, 413, false);
  const guokaoSpec = Engine.getPresetById('guokao');
  const cleanOut = Engine.compressToTargetKB(cleanCanvas, guokaoSpec, {
    encodeJpeg: (c, q) => pilEncode(c.rgba, c.width, c.height, q),
    applyGrain: (c, amp) => {
      const copy = new Uint8ClampedArray(c.rgba);
      Engine.applyMicroGrainPixels(copy, c.width, c.height, amp);
      return { width: c.width, height: c.height, rgba: copy };
    },
    resample: (c, _s, w, h) => ({ width: w, height: h, rgba: c.rgba })
  });
  assert.equal(cleanOut.withinTarget, true);
  assert.ok(cleanOut.bytes >= 15 * 1024 && cleanOut.bytes <= 28 * 1024, `real clean JPEG ${cleanOut.bytes} bytes`);

  // Verify decoded JPEG dimensions via Pillow
  const dims = execFileSync('python3', [
    '-c',
    'import sys, io, base64; from PIL import Image; raw = base64.b64decode(sys.stdin.read()); im = Image.open(io.BytesIO(raw)); im.load(); print(f"{im.format}:{im.size[0]}x{im.size[1]}")'
  ], {
    input: cleanOut.dataUrl.split(',')[1],
    encoding: 'utf8'
  }).trim();
  assert.equal(dims, 'JPEG:295x413');

  // 2) Noisy high-entropy portrait on CET 144x192 <=19 KB
  const noisyCanvas = makePortraitBuffer(144, 192, true);
  const cetSpec = Engine.getPresetById('cet');
  const cetOut = Engine.compressToTargetKB(noisyCanvas, cetSpec, {
    encodeJpeg: (c, q) => pilEncode(c.rgba, c.width, c.height, q),
    applyGrain: (c, amp) => {
      const copy = new Uint8ClampedArray(c.rgba);
      Engine.applyMicroGrainPixels(copy, c.width, c.height, amp);
      return { width: c.width, height: c.height, rgba: copy };
    },
    resample: (c, scale, w, h) => {
      const pyScale = `
import sys, io, base64
from PIL import Image
w, h, s = int(sys.argv[1]), int(sys.argv[2]), float(sys.argv[3])
raw = base64.b64decode(sys.stdin.read())
im = Image.frombytes('RGBA', (w, h), raw)
sw, sh = max(32, round(w * s)), max(32, round(h * s))
out = im.resize((sw, sh), Image.BILINEAR).resize((w, h), Image.BILINEAR)
sys.stdout.write(base64.b64encode(out.tobytes()).decode())
`;
      const scaledB64 = execFileSync('python3', ['-c', pyScale, String(w), String(h), String(scale)], {
        input: Buffer.from(c.rgba).toString('base64'),
        encoding: 'utf8'
      });
      return { width: w, height: h, rgba: new Uint8ClampedArray(Buffer.from(scaledB64, 'base64')) };
    }
  });
  assert.equal(cetOut.withinTarget, true);
  assert.ok(cetOut.bytes >= 5 * 1024 && cetOut.bytes <= 19 * 1024, `real CET JPEG ${cetOut.bytes} bytes`);
});
