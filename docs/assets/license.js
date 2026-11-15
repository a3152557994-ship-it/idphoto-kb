(function (root) {
  'use strict';

  var PUBLIC_SPKI_BASE64 = 'MCowBQYDK2VwAyEAP5NCVP7CT0tgaGLSGMe4r87SjYRWTM6gN6igBZYSXys=';
  var PRODUCT_ID = 'idphoto-kb';
  var STORAGE_KEY = 'idphoto_kb_opc_license_v1';

  // ---- Base64 / Base64URL helpers ----
  function b64ToBytes(b64) {
    var bin = atob(b64);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function b64UrlToBytes(str) {
    var s = str.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4 !== 0) {
      s += '=';
    }
    return b64ToBytes(s);
  }

  function utf8ToBytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    var utf8 = unescape(encodeURIComponent(str));
    var out = new Uint8Array(utf8.length);
    for (var i = 0; i < utf8.length; i += 1) {
      out[i] = utf8.charCodeAt(i);
    }
    return out;
  }

  function bytesToUtf8(bytes) {
    if (typeof TextDecoder !== 'undefined') {
      return new TextDecoder('utf-8').decode(bytes);
    }
    var bin = '';
    for (var i = 0; i < bytes.length; i += 1) {
      bin += String.fromCharCode(bytes[i]);
    }
    return decodeURIComponent(escape(bin));
  }

  // ---- Pure-JS SHA-512 (for universal Ed25519 fallback) ----
  var SHA512_K = [
    0x428a2f98d728ae22n, 0x7137449123ef65cdn, 0xb5c0fbcfec4d3b2fn, 0xe9b5dba58189dbbcn,
    0x3956c25bf348b538n, 0x59f111f1b605d019n, 0x923f82a4af194f9bn, 0xab1c5ed5da6d8118n,
    0xd807aa98a3030242n, 0x12835b0145706fben, 0x243185be4ee4b28cn, 0x550c7dc3d5ffb4e2n,
    0x72be5d74f27b896fn, 0x80deb1fe3b1696b1n, 0x9bdc06a725c71235n, 0xc19bf174cf692694n,
    0xe49b69c19ef14ad2n, 0xefbe4786384f25e3n, 0x0fc19dc68b8cd5b5n, 0x240ca1cc77ac9c65n,
    0x2de92c6f592b0275n, 0x4a7484aa6ea6e483n, 0x5cb0a9dcbd41fbd4n, 0x76f988da831153b5n,
    0x983e5152ee66dfabn, 0xa831c66d2db43210n, 0xb00327c898fb213fn, 0xbf597fc7beef0ee4n,
    0xc6e00bf33da88fc2n, 0xd5a79147930aa725n, 0x06ca6351e003826fn, 0x142929670a0e6e70n,
    0x27b70a8546d22ffcn, 0x2e1b21385c26c926n, 0x4d2c6dfc5ac42aedn, 0x53380d139d95b3dfn,
    0x650a73548baf63den, 0x766a0abb3c77b2a8n, 0x81c2c92e47edaee6n, 0x92722c851482353bn,
    0xa2bfe8a14cf10364n, 0xa81a664bbc423001n, 0xc24b8b70d0f89791n, 0xc76c51a30654be30n,
    0xd192e819d6ef5218n, 0xd69906245565a910n, 0xf40e35855771202an, 0x106aa07032bbd1b8n,
    0x19a4c116b8d2d0c8n, 0x1e376c085141ab53n, 0x2748774cdf8eeb99n, 0x34b0bcb5e19b48a8n,
    0x391c0cb3c5c95a63n, 0x4ed8aa4ae3418acbn, 0x5b9cca4f7763e373n, 0x682e6ff3d6b2b8a3n,
    0x748f82ee5defb2fcn, 0x78a5636f43172f60n, 0x84c87814a1f0ab72n, 0x8cc702081a6439ecn,
    0x90befffa23631e28n, 0xa4506cebde82bde9n, 0xbef9a3f7b2c67915n, 0xc67178f2e372532bn,
    0xca273eceea26619cn, 0xd186b8c721c0c207n, 0xeada7dd6cde0eb1en, 0xf57d4f7fee6ed178n,
    0x06f067aa72176fban, 0x0a637dc5a2c898a6n, 0x113f9804bef90daen, 0x1b710b35131c471bn,
    0x28db77f523047d84n, 0x32caab7b40c72493n, 0x3c9ebe0a15c9bebcn, 0x431d67c49c100d4cn,
    0x4cc5d4becb3e42b6n, 0x597f299cfc657e2an, 0x5fcb6fab3ad6faecn, 0x6c44198c4a475817n
  ];

  var MASK64 = 0xffffffffffffffffn;
  function rotr64(x, n) {
    return ((x >> n) | (x << (64n - n))) & MASK64;
  }

  function sha512(msgBytes) {
    var H = [
      0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
      0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n
    ];
    var len = msgBytes.length;
    var bitLen = BigInt(len) * 8n;
    var padLen = ((112 - ((len + 1) % 128)) + 128) % 128;
    var total = len + 1 + padLen + 16;
    var buf = new Uint8Array(total);
    buf.set(msgBytes, 0);
    buf[len] = 0x80;
    for (var i = 0; i < 8; i += 1) {
      buf[total - 1 - i] = Number((bitLen >> BigInt(i * 8)) & 0xffn);
    }

    var w = new Array(80);
    for (var offset = 0; offset < total; offset += 128) {
      for (var t = 0; t < 16; t += 1) {
        var idx = offset + t * 8;
        w[t] =
          (BigInt(buf[idx]) << 56n) |
          (BigInt(buf[idx + 1]) << 48n) |
          (BigInt(buf[idx + 2]) << 40n) |
          (BigInt(buf[idx + 3]) << 32n) |
          (BigInt(buf[idx + 4]) << 24n) |
          (BigInt(buf[idx + 5]) << 16n) |
          (BigInt(buf[idx + 6]) << 8n) |
          BigInt(buf[idx + 7]);
      }
      for (t = 16; t < 80; t += 1) {
        var s0 = rotr64(w[t - 15], 1n) ^ rotr64(w[t - 15], 8n) ^ (w[t - 15] >> 7n);
        var s1 = rotr64(w[t - 2], 19n) ^ rotr64(w[t - 2], 61n) ^ (w[t - 2] >> 6n);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) & MASK64;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 80; t += 1) {
        var S1 = rotr64(e, 14n) ^ rotr64(e, 18n) ^ rotr64(e, 41n);
        var ch = (e & f) ^ ((~e & MASK64) & g);
        var temp1 = (h + S1 + ch + SHA512_K[t] + w[t]) & MASK64;
        var S0 = rotr64(a, 28n) ^ rotr64(a, 34n) ^ rotr64(a, 39n);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) & MASK64;
        h = g;
        g = f;
        f = e;
        e = (d + temp1) & MASK64;
        d = c;
        c = b;
        b = a;
        a = (temp1 + temp2) & MASK64;
      }
      H[0] = (H[0] + a) & MASK64;
      H[1] = (H[1] + b) & MASK64;
      H[2] = (H[2] + c) & MASK64;
      H[3] = (H[3] + d) & MASK64;
      H[4] = (H[4] + e) & MASK64;
      H[5] = (H[5] + f) & MASK64;
      H[6] = (H[6] + g) & MASK64;
      H[7] = (H[7] + h) & MASK64;
    }

    var out = new Uint8Array(64);
    for (var j = 0; j < 8; j += 1) {
      for (var k = 0; k < 8; k += 1) {
        out[j * 8 + (7 - k)] = Number((H[j] >> BigInt(k * 8)) & 0xffn);
      }
    }
    return out;
  }

  // ---- Pure-JS Ed25519 (RFC 8032) verification fallback ----
  var ED_P = (1n << 255n) - 19n;
  var ED_L = (1n << 252n) + 27742317777372353535851937790883648493n;

  function modP(a) {
    var r = a % ED_P;
    return r >= 0n ? r : r + ED_P;
  }

  function modPow(base, exp, mod) {
    var result = 1n;
    var b = base % mod;
    if (b < 0n) b += mod;
    var e = exp;
    while (e > 0n) {
      if (e & 1n) result = (result * b) % mod;
      b = (b * b) % mod;
      e >>= 1n;
    }
    return result;
  }

  function modInvP(a) {
    return modPow(a, ED_P - 2n, ED_P);
  }

  var ED_D = modP(-121665n * modInvP(121666n));
  var ED_SQRT_M1 = modPow(2n, (ED_P - 1n) >> 2n, ED_P);
  var ED_BY = modP(4n * modInvP(5n));
  var ED_BX = (function () {
    var y2 = modP(ED_BY * ED_BY);
    var u = modP(y2 - 1n);
    var v = modP(ED_D * y2 + 1n);
    var v3 = modP(v * v * v);
    var v7 = modP(v3 * v3 * v);
    var x = modP(u * v3 * modPow(modP(u * v7), (ED_P - 5n) >> 3n, ED_P));
    if (modP(v * x * x) !== u) {
      x = modP(x * ED_SQRT_M1);
    }
    if ((x & 1n) !== 0n) x = ED_P - x;
    return x;
  })();
  var ED_BASE = [ED_BX, ED_BY, 1n, modP(ED_BX * ED_BY)];

  function leBytesToBigInt(bytes) {
    var n = 0n;
    for (var i = bytes.length - 1; i >= 0; i -= 1) {
      n = (n << 8n) | BigInt(bytes[i]);
    }
    return n;
  }

  function decodeEdPoint(bytes32) {
    if (!bytes32 || bytes32.length !== 32) return null;
    var copy = new Uint8Array(bytes32);
    var sign = (copy[31] >> 7) & 1;
    copy[31] &= 0x7f;
    var y = leBytesToBigInt(copy);
    if (y >= ED_P) return null;

    var y2 = modP(y * y);
    var u = modP(y2 - 1n);
    var v = modP(ED_D * y2 + 1n);
    var v3 = modP(v * v * v);
    var v7 = modP(v3 * v3 * v);
    var x = modP(u * v3 * modPow(modP(u * v7), (ED_P - 5n) >> 3n, ED_P));
    var vx2 = modP(v * x * x);
    if (vx2 !== u) {
      if (vx2 === modP(-u)) {
        x = modP(x * ED_SQRT_M1);
      } else {
        return null;
      }
    }
    if (x === 0n && sign === 1) return null;
    if (Number(x & 1n) !== sign) x = ED_P - x;
    return [x, y, 1n, modP(x * y)];
  }

  function edAdd(P, Q) {
    var X1 = P[0], Y1 = P[1], Z1 = P[2], T1 = P[3];
    var X2 = Q[0], Y2 = Q[1], Z2 = Q[2], T2 = Q[3];
    var A = modP((Y1 - X1) * (Y2 - X2));
    var B = modP((Y1 + X1) * (Y2 + X2));
    var C = modP(T1 * 2n * ED_D * T2);
    var D = modP(Z1 * 2n * Z2);
    var E = modP(B - A);
    var F = modP(D - C);
    var G = modP(D + C);
    var H = modP(B + A);
    return [modP(E * F), modP(G * H), modP(F * G), modP(E * H)];
  }

  function edScalarMul(P, k) {
    var R = [0n, 1n, 1n, 0n];
    var Q = P;
    var s = k;
    while (s > 0n) {
      if (s & 1n) R = edAdd(R, Q);
      Q = edAdd(Q, Q);
      s >>= 1n;
    }
    return R;
  }

  function edEqual(P, Q) {
    return modP(P[0] * Q[2] - Q[0] * P[2]) === 0n && modP(P[1] * Q[2] - Q[1] * P[2]) === 0n;
  }

  function verifyEd25519Pure(sigBytes, msgBytes, rawPub32) {
    if (!sigBytes || sigBytes.length !== 64 || !rawPub32 || rawPub32.length !== 32) {
      return false;
    }
    var RBytes = sigBytes.subarray(0, 32);
    var SBytes = sigBytes.subarray(32, 64);
    var s = leBytesToBigInt(SBytes);
    if (s >= ED_L) return false;

    var R = decodeEdPoint(RBytes);
    var A = decodeEdPoint(rawPub32);
    if (!R || !A) return false;

    var hInput = new Uint8Array(64 + msgBytes.length);
    hInput.set(RBytes, 0);
    hInput.set(rawPub32, 32);
    hInput.set(msgBytes, 64);
    var hDigest = sha512(hInput);
    var h = leBytesToBigInt(hDigest) % ED_L;

    var left = edScalarMul(ED_BASE, s);
    var right = edAdd(R, edScalarMul(A, h));
    return edEqual(left, right);
  }

  function extractRawEd25519KeyFromSpki(spkiBytes) {
    if (spkiBytes.length === 44) {
      return spkiBytes.subarray(12, 44);
    }
    if (spkiBytes.length === 32) {
      return spkiBytes;
    }
    return null;
  }

  async function verifySignature(spkiB64, sigBytes, msgBytes) {
    var spkiBytes = b64ToBytes(spkiB64);
    if (
      typeof crypto !== 'undefined' &&
      crypto.subtle &&
      typeof crypto.subtle.importKey === 'function'
    ) {
      try {
        var key = await crypto.subtle.importKey(
          'spki',
          spkiBytes,
          { name: 'Ed25519' },
          false,
          ['verify']
        );
        var ok = await crypto.subtle.verify({ name: 'Ed25519' }, key, sigBytes, msgBytes);
        return Boolean(ok);
      } catch (err) {
        /* fall back to pure-JS Ed25519 when WebCrypto Ed25519 or secure context is absent */
      }
    }
    var rawPub = extractRawEd25519KeyFromSpki(spkiBytes);
    return verifyEd25519Pure(sigBytes, msgBytes, rawPub);
  }

  async function verifyOpcLicense(token, expectedProduct, pubSpkiBase64) {
    if (typeof token !== 'string') {
      return { valid: false, reason: 'INVALID_TYPE' };
    }
    var trimmed = token.trim();
    var parts = trimmed.split('.');
    if (parts.length !== 3 || parts[0] !== 'OPC1') {
      return { valid: false, reason: 'BAD_FORMAT' };
    }

    try {
      var payloadB64 = parts[1];
      var sigB64 = parts[2];
      var sigBytes = b64UrlToBytes(sigB64);
      var msgBytes = utf8ToBytes('OPC1.' + payloadB64);
      var spki = pubSpkiBase64 || PUBLIC_SPKI_BASE64;

      var sigOk = await verifySignature(spki, sigBytes, msgBytes);
      if (!sigOk) {
        return { valid: false, reason: 'BAD_SIGNATURE' };
      }

      var payloadJson = bytesToUtf8(b64UrlToBytes(payloadB64));
      var payload = JSON.parse(payloadJson);
      var targetProd = expectedProduct !== undefined ? expectedProduct : PRODUCT_ID;
      if (targetProd && payload.p !== targetProd && payload.p !== '*') {
        return { valid: false, reason: 'PRODUCT_MISMATCH', payload: payload };
      }
      var nowSec = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp > 0 && nowSec > payload.exp) {
        return { valid: false, reason: 'EXPIRED', payload: payload };
      }
      return { valid: true, payload: payload, token: trimmed };
    } catch (err) {
      return { valid: false, reason: 'VERIFY_ERROR', message: err && err.message ? err.message : 'invalid' };
    }
  }

  function loadSavedToken() {
    try {
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch (err) {
      return '';
    }
  }

  function saveToken(token) {
    try {
      localStorage.setItem(STORAGE_KEY, token.trim());
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearSavedToken() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      /* ignore */
    }
  }

  var api = {
    PUBLIC_SPKI_BASE64: PUBLIC_SPKI_BASE64,
    PRODUCT_ID: PRODUCT_ID,
    sha512: sha512,
    verifyEd25519Pure: verifyEd25519Pure,
    verifyOpcLicense: verifyOpcLicense,
    loadSavedToken: loadSavedToken,
    saveToken: saveToken,
    clearSavedToken: clearSavedToken
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.OpcLicenseClient = api;
  }
})(typeof window !== 'undefined' ? window : (typeof global !== 'undefined' ? global : {}));
