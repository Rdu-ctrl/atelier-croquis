/* Atelier Croquis — Moteur de recadrage et d'extraction de traits progressifs (Canvas)
 * Transforme une photo (BD, animal, objet) en étapes de dessin fidèles sans API image payante.
 * Compatible navigateur (window.CroquisPhotoSketch) et Node.js (globalThis.CroquisPhotoSketch / module.exports).
 */
(function (root) {
  'use strict';

  var CANVAS_SIZE = 640;
  var FRAME_MARGIN = 32;

  function clamp(val, min, max) {
    return val < min ? min : (val > max ? max : val);
  }

  function dataUrlToParts(dataUrl) {
    var m = String(dataUrl || '').match(/^data:([^;,]+);base64,(.+)$/);
    if (!m) return { mimeType: 'image/png', base64: '' };
    return { mimeType: m[1], base64: m[2] };
  }

  function normalizeBox(box) {
    if (!Array.isArray(box) || box.length !== 4) return null;
    var ymin = Number(box[0]);
    var xmin = Number(box[1]);
    var ymax = Number(box[2]);
    var xmax = Number(box[3]);
    if (!isFinite(ymin) || !isFinite(xmin) || !isFinite(ymax) || !isFinite(xmax)) return null;
    ymin = clamp(ymin, 0, 1000);
    xmin = clamp(xmin, 0, 1000);
    ymax = clamp(ymax, 0, 1000);
    xmax = clamp(xmax, 0, 1000);
    if (ymax - ymin < 25 || xmax - xmin < 25) return null;
    return [ymin, xmin, ymax, xmax];
  }

  function boxAreaRatio(box) {
    if (!box) return 0;
    return ((box[2] - box[0]) / 1000) * ((box[3] - box[1]) / 1000);
  }

  function hexToRgb(hex) {
    var clean = String(hex || '#DC2626').replace('#', '');
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    var num = parseInt(clean, 16);
    if (!isFinite(num)) return [220, 38, 38];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }

  /* ==================== Traitement pixel pur (testable sous Node) ==================== */

  function boxBlur1D(src, w, h, radius) {
    if (radius <= 0) return new Float32Array(src);
    var tmp = new Float32Array(w * h);
    var dst = new Float32Array(w * h);
    var inv = 1 / (radius * 2 + 1);

    // Passe horizontale
    for (var y = 0; y < h; y++) {
      var row = y * w;
      var sum = 0;
      for (var k = -radius; k <= radius; k++) {
        sum += src[row + clamp(k, 0, w - 1)];
      }
      tmp[row] = sum * inv;
      for (var x = 1; x < w; x++) {
        var addIdx = clamp(x + radius, 0, w - 1);
        var remIdx = clamp(x - radius - 1, 0, w - 1);
        sum += src[row + addIdx] - src[row + remIdx];
        tmp[row + x] = sum * inv;
      }
    }

    // Passe verticale
    for (var x2 = 0; x2 < w; x2++) {
      var sumV = 0;
      for (var k2 = -radius; k2 <= radius; k2++) {
        sumV += tmp[clamp(k2, 0, h - 1) * w + x2];
      }
      dst[x2] = sumV * inv;
      for (var y2 = 1; y2 < h; y2++) {
        var addY = clamp(y2 + radius, 0, h - 1);
        var remY = clamp(y2 - radius - 1, 0, h - 1);
        sumV += tmp[addY * w + x2] - tmp[remY * w + x2];
        dst[y2 * w + x2] = sumV * inv;
      }
    }
    return dst;
  }

  /**
   * Extrait une carte d'intensité de trait [0..255] depuis un tampon RGBA.
   * Combine la réponse "trait sombre local" (idéale pour l'encrage BD) et le gradient Sobel (photos réelles).
   */
  function extractLineArtScore(rgba, w, h, options) {
    var opts = options || {};
    var sensitivity = typeof opts.sensitivity === 'number' ? clamp(opts.sensitivity, -1, 1) : 0;
    var validRect = opts.validRect || { x: 0, y: 0, w: w, h: h };
    var total = w * h;
    var lum = new Float32Array(total);

    for (var i = 0; i < total; i++) {
      var o = i * 4;
      lum[i] = 0.299 * rgba[o] + 0.587 * rgba[o + 1] + 0.114 * rgba[o + 2];
    }

    // G1 supprime le grain photo / trame papier ; G2 estime le ton local moyen
    var g1 = boxBlur1D(lum, w, h, 1);
    var g2 = boxBlur1D(lum, w, h, 4);

    var rawScore = new Uint8Array(total);
    var hist = new Uint32Array(256);
    var validCount = 0;

    var rx0 = clamp(Math.floor(validRect.x), 1, w - 2);
    var ry0 = clamp(Math.floor(validRect.y), 1, h - 2);
    var rx1 = clamp(Math.ceil(validRect.x + validRect.w) - 1, rx0, w - 2);
    var ry1 = clamp(Math.ceil(validRect.y + validRect.h) - 1, ry0, h - 2);

    for (var y = ry0; y <= ry1; y++) {
      var row = y * w;
      for (var x = rx0; x <= rx1; x++) {
        var idx = row + x;
        var darkDiff = g2[idx] - g1[idx];
        if (darkDiff < 0) darkDiff = 0;

        // Gradient Sobel sur G1
        var tl = g1[idx - w - 1];
        var t = g1[idx - w];
        var tr = g1[idx - w + 1];
        var l = g1[idx - 1];
        var r = g1[idx + 1];
        var bl = g1[idx + w - 1];
        var b = g1[idx + w];
        var br = g1[idx + w + 1];

        var gx = -tl + tr - 2 * l + 2 * r - bl + br;
        var gy = -tl - 2 * t - tr + bl + 2 * b + br;
        var grad = Math.sqrt(gx * gx + gy * gy) * 0.25;

        var combined = Math.max(darkDiff * 2.5, grad * 0.92);
        // Renforce légèrement les noirs d'encrage BD véritables
        if (g1[idx] < 65 && darkDiff > 10) {
          combined = Math.max(combined, darkDiff * 3.1 + 26);
        }
        var s = combined >= 255 ? 255 : (combined <= 0 ? 0 : Math.round(combined));
        rawScore[idx] = s;
        hist[s]++;
        validCount++;
      }
    }

    // Seuil adaptatif : vise ~10.5% des pixels les plus marqués (modulé par sensitivity)
    var targetRatio = clamp(0.105 + sensitivity * 0.045, 0.05, 0.19);
    var targetPixels = Math.max(1, Math.floor(validCount * targetRatio));
    var acc = 0;
    var detailThresh = 32;
    for (var v = 255; v >= 1; v--) {
      acc += hist[v];
      if (acc >= targetPixels) {
        detailThresh = v;
        break;
      }
    }
    detailThresh = clamp(detailThresh, 18, 56);
    var majorThresh = Math.min(240, Math.round(detailThresh * 1.55));

    // Nettoyage des pixels isolés (voisinage 3x3 : au moins 2 voisins actifs)
    var score = new Uint8Array(total);
    for (var cy = ry0; cy <= ry1; cy++) {
      var crow = cy * w;
      for (var cx = rx0; cx <= rx1; cx++) {
        var cidx = crow + cx;
        var val = rawScore[cidx];
        if (val < detailThresh) continue;
        var neighbors = 0;
        for (var dy = -1; dy <= 1; dy++) {
          var nRow = (cy + dy) * w;
          for (var dx = -1; dx <= 1; dx++) {
            if (dx === 0 && dy === 0) continue;
            if (rawScore[nRow + cx + dx] >= detailThresh) neighbors++;
          }
        }
        if (neighbors >= 2 || val >= majorThresh) {
          score[cidx] = val;
        }
      }
    }

    return {
      score: score,
      w: w,
      h: h,
      detailThresh: detailThresh,
      majorThresh: majorThresh
    };
  }

  /* ==================== Utilitaires Canvas navigateur ==================== */

  function loadImageElement(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Impossible de charger l’image pour le recadrage ou le croquis.')); };
      img.src = src;
    });
  }

  function cropImageDataUrl(dataUrl, cropNorm, maxSide) {
    var limit = maxSide || 896;
    var crop = cropNorm || { x: 0, y: 0, w: 1, h: 1 };
    return loadImageElement(dataUrl).then(function (img) {
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;
      var sx = clamp(crop.x, 0, 0.98) * iw;
      var sy = clamp(crop.y, 0, 0.98) * ih;
      var sw = Math.max(24, clamp(crop.w, 0.05, 1) * iw);
      var sh = Math.max(24, clamp(crop.h, 0.05, 1) * ih);
      if (sx + sw > iw) sw = iw - sx;
      if (sy + sh > ih) sh = ih - sy;

      var scale = Math.min(1, limit / Math.max(sw, sh));
      var tw = Math.max(1, Math.round(sw * scale));
      var th = Math.max(1, Math.round(sh * scale));

      var canvas = document.createElement('canvas');
      canvas.width = tw;
      canvas.height = th;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, tw, th);
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, tw, th);

      var mimeType = 'image/jpeg';
      var outUrl = canvas.toDataURL(mimeType, 0.88);
      var parts = dataUrlToParts(outUrl);
      return {
        dataUrl: outUrl,
        base64: parts.base64,
        mimeType: mimeType,
        width: tw,
        height: th,
        aspectRatio: tw / th
      };
    });
  }

  function drawConstructionGuides(ctx, shapes, mapNorm, colorHex, opacity, lineWidth, dashed) {
    ctx.save();
    ctx.strokeStyle = colorHex;
    ctx.fillStyle = 'none';
    ctx.globalAlpha = opacity;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (dashed) {
      ctx.setLineDash([9, 7]);
    } else {
      ctx.setLineDash([]);
    }

    var drawnCount = 0;
    var list = Array.isArray(shapes) ? shapes : [];
    for (var i = 0; i < list.length; i++) {
      var sh = list[i];
      if (!sh || typeof sh !== 'object') continue;
      var type = String(sh.type || '').toLowerCase();

      ctx.beginPath();
      if (type === 'circle' || type === 'ellipse') {
        var c = mapNorm(Number(sh.cx), Number(sh.cy));
        var rx = type === 'circle'
          ? Math.abs(mapNorm(Number(sh.r || 80), 0).x - mapNorm(0, 0).x)
          : Math.abs(mapNorm(Number(sh.rx || 80), 0).x - mapNorm(0, 0).x);
        var ry = type === 'circle'
          ? rx
          : Math.abs(mapNorm(0, Number(sh.ry || 80)).y - mapNorm(0, 0).y);
        if (!isFinite(c.x) || !isFinite(c.y) || rx < 4 || ry < 4) continue;
        var rotRad = (Number(sh.rot) || 0) * Math.PI / 180;
        ctx.ellipse(c.x, c.y, rx, ry, rotRad, 0, Math.PI * 2);
        ctx.stroke();
        drawnCount++;
      } else if (type === 'rect') {
        var p1 = mapNorm(Number(sh.x), Number(sh.y));
        var p2 = mapNorm(Number(sh.x) + Number(sh.w || 100), Number(sh.y) + Number(sh.h || 100));
        var rw = p2.x - p1.x;
        var rh = p2.y - p1.y;
        if (!isFinite(p1.x) || !isFinite(p1.y) || Math.abs(rw) < 6 || Math.abs(rh) < 6) continue;
        ctx.strokeRect(p1.x, p1.y, rw, rh);
        drawnCount++;
      } else if (type === 'line') {
        var a = mapNorm(Number(sh.x1), Number(sh.y1));
        var b = mapNorm(Number(sh.x2), Number(sh.y2));
        if (!isFinite(a.x) || !isFinite(a.y) || !isFinite(b.x) || !isFinite(b.y)) continue;
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        drawnCount++;
      }
    }

    // Fallback géométrique propre si l'IA n'a renvoyé moins de 2 repères
    if (drawnCount < 2) {
      var boxCenter = mapNorm(500, 500);
      var edgeRight = mapNorm(820, 500);
      var edgeBottom = mapNorm(500, 860);
      var frx = Math.max(40, Math.abs(edgeRight.x - boxCenter.x));
      var fry = Math.max(50, Math.abs(edgeBottom.y - boxCenter.y));
      ctx.beginPath();
      ctx.ellipse(boxCenter.x, boxCenter.y, frx, fry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(boxCenter.x, boxCenter.y - fry * 1.05);
      ctx.lineTo(boxCenter.x, boxCenter.y + fry * 1.05);
      ctx.moveTo(boxCenter.x - frx * 1.05, boxCenter.y - fry * 0.25);
      ctx.lineTo(boxCenter.x + frx * 1.05, boxCenter.y - fry * 0.25);
      ctx.stroke();
    }

    ctx.restore();
  }

  /**
   * Génère un tutoriel fidèle étape par étape directement à partir de la photo :
   * - Étape 1 : formes géométriques de construction (guides IA alignés)
   * - Étapes 2..N-1 : traits précédents (gris) + nouveaux traits révélés (rouge ou bleu)
   * - Étape N : encrage final noir pur sur fond blanc
   */
  function buildProgressivePhotoSteps(opts) {
    var options = opts || {};
    var plan = options.plan || { steps: [] };
    var steps = Array.isArray(plan.steps) ? plan.steps : [];
    var totalSteps = Math.max(steps.length, 3);
    var hlHex = options.highlightColor === 'blue' ? '#2563EB' : '#DC2626';
    var hlRgb = hexToRgb(hlHex);
    var prevRgb = [75, 85, 99]; // #4B5563
    var inkRgb = [17, 24, 39]; // #111827
    var useSubjectBox = Boolean(options.useSubjectBox);
    var sensitivity = typeof options.sensitivity === 'number' ? options.sensitivity : 0;

    return loadImageElement(options.imageDataUrl).then(function (img) {
      var iw = img.naturalWidth || img.width;
      var ih = img.naturalHeight || img.height;

      // Zone source à cadrer (0..1000)
      var normCrop = [0, 0, 1000, 1000];
      var subjectBox = normalizeBox(plan.subjectBox);
      if (useSubjectBox && subjectBox) {
        var area = boxAreaRatio(subjectBox);
        if (area >= 0.08 && area <= 0.94) {
          var bh = subjectBox[2] - subjectBox[0];
          var bw = subjectBox[3] - subjectBox[1];
          var padY = Math.max(24, bh * 0.06);
          var padX = Math.max(24, bw * 0.06);
          normCrop = [
            clamp(subjectBox[0] - padY, 0, 1000),
            clamp(subjectBox[1] - padX, 0, 1000),
            clamp(subjectBox[2] + padY, 0, 1000),
            clamp(subjectBox[3] + padX, 0, 1000)
          ];
        }
      }

      var sx = (normCrop[1] / 1000) * iw;
      var sy = (normCrop[0] / 1000) * ih;
      var sw = Math.max(16, ((normCrop[3] - normCrop[1]) / 1000) * iw);
      var sh = Math.max(16, ((normCrop[2] - normCrop[0]) / 1000) * ih);

      // Placement centré avec marge blanche sur canevas carré 640x640
      var avail = CANVAS_SIZE - FRAME_MARGIN * 2;
      var scale = Math.min(avail / sw, avail / sh);
      var dw = Math.round(sw * scale);
      var dh = Math.round(sh * scale);
      var dx = Math.round((CANVAS_SIZE - dw) / 2);
      var dy = Math.round((CANVAS_SIZE - dh) / 2);

      function mapNormToCanvas(nx, ny) {
        var relX = (nx - normCrop[1]) / Math.max(1, normCrop[3] - normCrop[1]);
        var relY = (ny - normCrop[0]) / Math.max(1, normCrop[2] - normCrop[0]);
        return {
          x: dx + relX * dw,
          y: dy + relY * dh
        };
      }

      // Référence cadrée affichée dans "Modèle de référence" et "Calque photo"
      var refCanvas = document.createElement('canvas');
      refCanvas.width = CANVAS_SIZE;
      refCanvas.height = CANVAS_SIZE;
      var refCtx = refCanvas.getContext('2d');
      refCtx.fillStyle = '#FFFFFF';
      refCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      refCtx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
      var framedReferenceDataUrl = refCanvas.toDataURL('image/jpeg', 0.88);

      // Canevas d'extraction (sans masquage préalable pour éviter les faux contours rectangulaires)
      var extCanvas = document.createElement('canvas');
      extCanvas.width = CANVAS_SIZE;
      extCanvas.height = CANVAS_SIZE;
      var extCtx = extCanvas.getContext('2d');
      extCtx.fillStyle = '#FFFFFF';
      extCtx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      extCtx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);

      var imageData = extCtx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      var extracted = extractLineArtScore(imageData.data, CANVAS_SIZE, CANVAS_SIZE, {
        sensitivity: sensitivity,
        validRect: {
          x: dx + 6,
          y: dy + 6,
          w: Math.max(1, dw - 12),
          h: Math.max(1, dh - 12)
        }
      });

      var score = extracted.score;
      var detailThresh = extracted.detailThresh;
      var majorThresh = extracted.majorThresh;
      var totalPixels = CANVAS_SIZE * CANVAS_SIZE;

      // Masquage des zones exclues APRÈS l'extraction (aucun bord artificiel créé)
      var excludeBoxes = Array.isArray(plan.excludeBoxes) ? plan.excludeBoxes : [];
      if (excludeBoxes.length) {
        // Ne jamais masquer le cœur central du sujet cadré
        var safeLeft = dx + dw * 0.32;
        var safeRight = dx + dw * 0.68;
        var safeTop = dy + dh * 0.32;
        var safeBottom = dy + dh * 0.68;

        excludeBoxes.forEach(function (eb) {
          var box = normalizeBox(eb);
          if (!box) return;
          var p1 = mapNormToCanvas(box[1], box[0]);
          var p2 = mapNormToCanvas(box[3], box[2]);
          var bx = Math.floor(clamp(p1.x, dx, dx + dw));
          var by = Math.floor(clamp(p1.y, dy, dy + dh));
          var bx2 = Math.ceil(clamp(p2.x, dx, dx + dw));
          var by2 = Math.ceil(clamp(p2.y, dy, dy + dh));
          if (bx2 <= bx || by2 <= by) return;
          // Protéger la zone centrale : sauter si le masque englobe tout le centre
          var coversCenter = bx < safeLeft && bx2 > safeRight && by < safeTop && by2 > safeBottom;
          if (coversCenter) return;
          var ex0 = clamp(bx, 0, CANVAS_SIZE);
          var ex1 = clamp(bx2, 0, CANVAS_SIZE);
          var ey0 = clamp(by, 0, CANVAS_SIZE);
          var ey1 = clamp(by2, 0, CANVAS_SIZE);
          for (var my = ey0; my < ey1; my++) {
            var mrow = my * CANVAS_SIZE;
            for (var mx = ex0; mx < ex1; mx++) {
              score[mrow + mx] = 0;
            }
          }
        });
      }

      // Attribution progressive des pixels à chaque étape intermédiaire [1 .. totalSteps - 2]
      var revealStep = new Uint8Array(totalPixels);
      var maxRevealStep = Math.max(1, totalSteps - 2);

      // Préparer les focusBoxes mappées pour les étapes 2 .. totalSteps - 2
      var stepFocusRects = [];
      var hasAnyFocusBox = false;
      for (var sIdx = 2; sIdx <= maxRevealStep; sIdx++) {
        var st = steps[sIdx];
        var mappedRects = [];
        if (st && Array.isArray(st.focusBoxes)) {
          st.focusBoxes.forEach(function (fb) {
            var b = normalizeBox(fb);
            if (!b) return;
            var a = mapNormToCanvas(b[1], b[0]);
            var bpt = mapNormToCanvas(b[3], b[2]);
            mappedRects.push({ x1: a.x, y1: a.y, x2: bpt.x, y2: bpt.y });
            hasAnyFocusBox = true;
          });
        }
        stepFocusRects[sIdx] = mappedRects;
      }

      if (maxRevealStep <= 1) {
        for (var pSingle = 0; pSingle < totalPixels; pSingle++) {
          if (score[pSingle] >= detailThresh) revealStep[pSingle] = 1;
        }
      } else if (hasAnyFocusBox) {
        // Avec focusBoxes : chaque zone sémantique s'illumine vivement sur son étape,
        // même si ses traits d'encre dépassent majorThresh.
        for (var pf = 0; pf < totalPixels; pf++) {
          var scf = score[pf];
          if (scf < detailThresh) continue;
          var px = pf % CANVAS_SIZE;
          var py = (pf - px) / CANVAS_SIZE;
          var assigned = 0;
          for (var fs = 2; fs <= maxRevealStep; fs++) {
            var rects = stepFocusRects[fs];
            if (!rects || !rects.length) continue;
            for (var ri = 0; ri < rects.length; ri++) {
              var rc = rects[ri];
              if (px >= rc.x1 && px <= rc.x2 && py >= rc.y1 && py <= rc.y2) {
                assigned = fs;
                break;
              }
            }
            if (assigned) break;
          }
          if (!assigned) {
            assigned = scf >= majorThresh ? 1 : maxRevealStep;
          }
          revealStep[pf] = assigned;
        }
      } else {
        // Sans focusBoxes : répartition par quantiles sur tous les pixels actifs
        // Étape 2 = ~48% des traits les plus appuyés, étapes suivantes = ~52% restants
        var activeScores = [];
        for (var pa = 0; pa < totalPixels; pa++) {
          var sca = score[pa];
          if (sca >= detailThresh) activeScores.push(sca);
        }
        activeScores.sort(function (a, b) { return b - a; });

        var silhouetteCut = detailThresh;
        var restThresholds = [];
        var laterStepsCount = Math.max(1, maxRevealStep - 1);
        if (activeScores.length) {
          var silIdx = clamp(Math.floor(activeScores.length * 0.48), 0, activeScores.length - 1);
          silhouetteCut = activeScores[silIdx];
          for (var bi = 1; bi < laterStepsCount; bi++) {
            var frac = 0.48 + (0.52 * bi) / laterStepsCount;
            var qIdx = clamp(Math.floor(frac * activeScores.length), 0, activeScores.length - 1);
            restThresholds.push(activeScores[qIdx]);
          }
        }

        for (var pq = 0; pq < totalPixels; pq++) {
          var scq = score[pq];
          if (scq < detailThresh) continue;
          if (scq >= silhouetteCut) {
            revealStep[pq] = 1;
          } else {
            var qAssigned = 2;
            for (var ti = 0; ti < restThresholds.length; ti++) {
              if (scq <= restThresholds[ti]) {
                qAssigned = 2 + ti + 1;
              }
            }
            if (qAssigned > maxRevealStep) qAssigned = maxRevealStep;
            revealStep[pq] = qAssigned;
          }
        }
      }

      // Génération des images PNG de chaque étape
      var stepImages = [];
      var denom = Math.max(1, 255 - detailThresh);

      for (var stepIdx = 0; stepIdx < totalSteps; stepIdx++) {
        var stepCanvas = document.createElement('canvas');
        stepCanvas.width = CANVAS_SIZE;
        stepCanvas.height = CANVAS_SIZE;
        var ctx = stepCanvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

        if (stepIdx === 0) {
          // Étape 1 : formes géométriques de construction + axes en bleu crayon pointillé
          drawConstructionGuides(ctx, plan.constructionShapes, mapNormToCanvas, '#2563EB', 0.92, 3, true);
        } else {
          // Guides estompés uniquement sur étapes 2 et 3
          if (stepIdx === 1) {
            drawConstructionGuides(ctx, plan.constructionShapes, mapNormToCanvas, '#CBD5E1', 0.72, 2.4, true);
          } else if (stepIdx === 2 && stepIdx < totalSteps - 1) {
            drawConstructionGuides(ctx, plan.constructionShapes, mapNormToCanvas, '#CBD5E1', 0.38, 2, true);
          }

          var outImg = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
          var out = outImg.data;
          var isFinal = stepIdx === totalSteps - 1;

          for (var k = 0; k < totalPixels; k++) {
            var rev = revealStep[k];
            if (!rev) continue;
            if (!isFinal && rev > stepIdx) continue;

            var sVal = score[k];
            var alpha = clamp(((sVal - detailThresh) / denom) * 1.45 + 0.35, 0.25, 1);
            if (isFinal) {
              alpha = clamp(((sVal - detailThresh) / denom) * 1.7 + 0.42, 0.32, 1);
            }
            var rgb = isFinal ? inkRgb : (rev === stepIdx ? hlRgb : prevRgb);
            var oIdx = k * 4;
            var invA = 1 - alpha;
            out[oIdx] = Math.round(out[oIdx] * invA + rgb[0] * alpha);
            out[oIdx + 1] = Math.round(out[oIdx + 1] * invA + rgb[1] * alpha);
            out[oIdx + 2] = Math.round(out[oIdx + 2] * invA + rgb[2] * alpha);
            out[oIdx + 3] = 255;
          }
          ctx.putImageData(outImg, 0, 0);
        }

        stepImages.push({
          dataUrl: stepCanvas.toDataURL('image/png'),
          mimeType: 'image/png',
          base64: null
        });
      }

      return {
        framedReferenceDataUrl: framedReferenceDataUrl,
        stepImages: stepImages
      };
    });
  }

  var api = {
    CANVAS_SIZE: CANVAS_SIZE,
    FRAME_MARGIN: FRAME_MARGIN,
    extractLineArtScore: extractLineArtScore,
    cropImageDataUrl: cropImageDataUrl,
    buildProgressivePhotoSteps: buildProgressivePhotoSteps
  };

  root.CroquisPhotoSketch = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
