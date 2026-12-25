/* Client IA pour Atelier Croquis — Google Gemini & OpenAI (REST direct)
 * Compatible navigateur (window.CroquisAI) et Node.js (globalThis.CroquisAI / module.exports).
 */
(function (root) {
  'use strict';

  var PROVIDERS = {
    gemini: {
      id: 'gemini',
      label: 'Google Gemini',
      shortLabel: 'Gemini',
      apiKeyUrl: 'https://aistudio.google.com/apikey',
      apiKeyPlaceholder: 'AIza...',
      visionModels: [
        { id: 'gemini-3.6-flash', label: 'gemini-3.6-flash (Recommandé, stable)' },
        { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (Très rapide)' },
        { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash' }
      ],
      imageModels: [
        { id: 'gemini-nano-banana-2.1', label: 'gemini-nano-banana-2.1 (Recommandé, rapide)' },
        { id: 'gemini-nano-banana-3', label: 'gemini-nano-banana-3 (Haute fidélité)' },
        { id: 'gemini-3.1-flash-image-preview', label: 'gemini-3.1-flash-image-preview' }
      ],
      defaultVisionModel: 'gemini-3.6-flash',
      defaultImageModel: 'gemini-nano-banana-2.1'
    },
    openai: {
      id: 'openai',
      label: 'OpenAI',
      shortLabel: 'OpenAI',
      apiKeyUrl: 'https://platform.openai.com/api-keys',
      apiKeyPlaceholder: 'sk-...',
      visionModels: [
        { id: 'gpt-5-mini', label: 'gpt-5-mini (Recommandé)' },
        { id: 'gpt-4.1', label: 'gpt-4.1' },
        { id: 'gpt-5.4-mini', label: 'gpt-5.4-mini' }
      ],
      imageModels: [
        { id: 'gpt-image-2.6-flare', label: 'gpt-image-2.6-flare (Recommandé, rapide)' },
        { id: 'gpt-image-2.6-sunburst', label: 'gpt-image-2.6-sunburst (Très détaillé)' }
      ],
      defaultVisionModel: 'gpt-5-mini',
      defaultImageModel: 'gpt-image-2.6-flare'
    }
  };

  function getHighlightMeta(highlightColor) {
    if (highlightColor === 'blue') {
      return {
        id: 'blue',
        labelFr: 'bleu crayon',
        promptColor: 'vivid blueprint blue (#2563EB)',
        hex: '#2563EB'
      };
    }
    return {
      id: 'red',
      labelFr: 'rouge carmin',
      promptColor: 'vivid crimson red (#DC2626)',
      hex: '#DC2626'
    };
  }

  /* ==================== Utilitaires données / JSON ==================== */

  function extractJsonFromText(text) {
    if (!text || typeof text !== 'string') {
      throw new Error('La réponse de l’IA est vide.');
    }
    var trimmed = text.trim();
    // 1. Bloc ```json ... ```
    var fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch (_err) {
        // Poursuivre avec le fallback accolades
      }
    }
    // 2. Parse direct
    try {
      return JSON.parse(trimmed);
    } catch (_err) {
      // 3. Extraction entre première accolade et dernière accolade
      var start = trimmed.indexOf('{');
      var end = trimmed.lastIndexOf('}');
      if (start !== -1 && end > start) {
        return JSON.parse(trimmed.slice(start, end + 1));
      }
      throw new Error('Impossible de lire le plan JSON renvoyé par le modèle.');
    }
  }

  function dataUrlToParts(dataUrl) {
    var match = String(dataUrl || '').match(/^data:([^;,]+);base64,(.+)$/);
    if (!match) {
      throw new Error('Format d’image base64 invalide.');
    }
    return { mimeType: match[1], base64: match[2] };
  }

  function base64ToBlob(base64, mimeType) {
    var cleanMime = mimeType || 'image/jpeg';
    if (typeof atob === 'function') {
      var binary = atob(base64);
      var bytes = new Uint8Array(binary.length);
      for (var i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Blob([bytes], { type: cleanMime });
    }
    // Fallback Node.js
    return new Blob([Buffer.from(base64, 'base64')], { type: cleanMime });
  }

  function prepareImageForApi(fileOrDataUrl, maxSide) {
    var limit = maxSide || 896;
    return new Promise(function (resolve, reject) {
      var loadUrl = function (src) {
        var img = new Image();
        img.onload = function () {
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (!w || !h) {
            reject(new Error('Image illisible ou vide.'));
            return;
          }
          var scale = Math.min(1, limit / Math.max(w, h));
          var tw = Math.max(1, Math.round(w * scale));
          var th = Math.max(1, Math.round(h * scale));

          var canvas = document.createElement('canvas');
          canvas.width = tw;
          canvas.height = th;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, tw, th);
          ctx.drawImage(img, 0, 0, tw, th);

          var mimeType = 'image/jpeg';
          var dataUrl = canvas.toDataURL(mimeType, 0.84);
          var parts = dataUrlToParts(dataUrl);
          resolve({
            dataUrl: dataUrl,
            base64: parts.base64,
            mimeType: mimeType,
            width: tw,
            height: th,
            aspectRatio: tw / th
          });
        };
        img.onerror = function () {
          reject(new Error('Impossible de charger cette image. Essayez un fichier JPG, PNG ou WebP.'));
        };
        img.src = src;
      };

      if (typeof fileOrDataUrl === 'string') {
        loadUrl(fileOrDataUrl);
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        loadUrl(String(reader.result));
      };
      reader.onerror = function () {
        reject(new Error('Erreur lors de la lecture du fichier image.'));
      };
      reader.readAsDataURL(fileOrDataUrl);
    });
  }

  function sanitizeApiKey(rawKey, provider) {
    var providerName = provider === 'openai' ? 'OpenAI' : 'Google Gemini';
    var clean = String(rawKey || '').replace(/[\u200B-\u200D\uFEFF]/g, '').trim();
    if (!clean) {
      throw new Error('Aucune clé API ' + providerName + ' configurée. Cliquez sur « Configurer l’API » en haut à droite.');
    }
    if (
      clean.indexOf('\u2026') !== -1 ||
      clean.indexOf('...') !== -1 ||
      clean.indexOf('\u2022') !== -1 ||
      clean.indexOf('*') !== -1
    ) {
      throw new Error(
        'La clé API ' + providerName + ' semble tronquée ou masquée (elle contient « … », « • » ou « * »). ' +
        'Utilisez le bouton Copier dans Google AI Studio pour récupérer la clé complète (environ 39 caractères pour Gemini).'
      );
    }
    if (!/^[\x21-\x7E]+$/.test(clean)) {
      throw new Error(
        'La clé API ' + providerName + ' contient des espaces ou des caractères invalides. ' +
        'Effacez le champ et recollez la clé complète sans saut de ligne.'
      );
    }
    return clean;
  }

  /* ==================== Gestion d'erreurs explicites ==================== */

  function formatApiError(provider, status, payload, fallbackMessage) {
    var providerName = provider === 'openai' ? 'OpenAI' : 'Google Gemini';
    var detail = '';
    var errorStatus = '';
    if (payload && typeof payload === 'object') {
      if (payload.error && typeof payload.error.message === 'string') {
        detail = payload.error.message;
      } else if (typeof payload.message === 'string') {
        detail = payload.message;
      }
      if (payload.error && typeof payload.error.status === 'string') {
        errorStatus = payload.error.status;
      }
    }

    if (
      status === 400 &&
      (/API_KEY_INVALID|API key not valid/i.test(detail) ||
        (/INVALID_ARGUMENT/i.test(errorStatus) && /key/i.test(detail)))
    ) {
      return (
        'Clé API ' + providerName + ' invalide (HTTP 400). ' +
        'Vérifiez que vous avez collé la clé complète dans « Configurer l’API ».' +
        (detail ? ' Détail : ' + detail : '')
      );
    }
    if (status === 401 || status === 403) {
      return (
        'Clé API ' + providerName + ' invalide ou non autorisée (HTTP ' + status + '). ' +
        'Vérifiez votre clé dans « Configurer l’API ».' +
        (detail ? ' Détail : ' + detail : '')
      );
    }
    if (status === 404) {
      return (
        'Modèle ' + providerName + ' introuvable (HTTP 404). ' +
        'Essayez un autre identifiant de modèle dans « Configurer l’API ».' +
        (detail ? ' Détail : ' + detail : '')
      );
    }
    if (status === 429) {
      return (
        'Quota ou limite de requêtes ' + providerName + ' atteint (HTTP 429). ' +
        'Patientez un instant ou vérifiez votre facturation.' +
        (detail ? ' Détail : ' + detail : '')
      );
    }
    if (status >= 500) {
      return (
        'Le service ' + providerName + ' est temporairement indisponible (HTTP ' + status + '). ' +
        'Réessayez dans quelques secondes.' +
        (detail ? ' Détail : ' + detail : '')
      );
    }
    return (
      (fallbackMessage || 'Erreur API ' + providerName) +
      (status ? ' (HTTP ' + status + ')' : '') +
      (detail ? ' : ' + detail : '.')
    );
  }

  function wrapNetworkError(err, provider) {
    if (err && err.name === 'AbortError') {
      var abortErr = new Error('Génération annulée.');
      abortErr.name = 'AbortError';
      return abortErr;
    }
    if (err instanceof TypeError) {
      var providerName = provider === 'openai' ? 'OpenAI' : 'Google Gemini';
      var techDetail = err.message ? ' Détail technique : ' + err.message : '';
      return new Error(
        'Connexion impossible à l’API ' + providerName + '. ' +
        'Vérifiez votre connexion 5G/Wi-Fi, désactivez temporairement un bloqueur de pub/VPN/DNS privé qui pourrait bloquer ' +
        (provider === 'openai' ? 'api.openai.com' : 'generativelanguage.googleapis.com') +
        ', et vérifiez votre clé dans « Configurer l’API » → « Tester la clé ».' +
        techDetail
      );
    }
    return err;
  }

  async function doFetch(url, fetchOpts, provider) {
    try {
      return await fetch(url, fetchOpts);
    } catch (err) {
      throw wrapNetworkError(err, provider);
    }
  }

  async function safeJson(response) {
    try {
      return await response.json();
    } catch (_e) {
      return null;
    }
  }

  /* ==================== Extraction des réponses image ==================== */

  function extractGeminiImage(json) {
    if (!json || !Array.isArray(json.candidates) || json.candidates.length === 0) {
      var blockReason = json && json.promptFeedback && json.promptFeedback.blockReason;
      if (blockReason) {
        throw new Error('Image bloquée par les filtres de sécurité Gemini (' + blockReason + '). Essayez une autre photo.');
      }
      throw new Error('Réponse Gemini vide : aucune image n’a été retournée.');
    }
    var candidate = json.candidates[0];
    if (candidate.finishReason === 'SAFETY' || candidate.finishReason === 'RECITATION') {
      throw new Error('Génération interrompue par les filtres de sécurité Gemini (' + candidate.finishReason + ').');
    }
    var parts = (candidate.content && candidate.content.parts) || [];
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i];
      var inline = part.inlineData || part.inline_data;
      if (inline && inline.data) {
        var mime = inline.mimeType || inline.mime_type || 'image/png';
        return {
          mimeType: mime,
          base64: inline.data,
          dataUrl: 'data:' + mime + ';base64,' + inline.data
        };
      }
    }
    throw new Error('Le modèle Gemini n’a retourné aucune image. Vérifiez que le modèle sélectionné prend en charge la génération d’images.');
  }

  function extractOpenAIImage(json) {
    if (!json || !Array.isArray(json.data) || json.data.length === 0) {
      throw new Error('Réponse OpenAI vide : aucune image n’a été retournée.');
    }
    var item = json.data[0];
    if (item.b64_json) {
      return {
        mimeType: 'image/png',
        base64: item.b64_json,
        dataUrl: 'data:image/png;base64,' + item.b64_json
      };
    }
    if (item.url) {
      return {
        mimeType: 'image/png',
        base64: null,
        dataUrl: item.url
      };
    }
    throw new Error('Format de réponse image OpenAI inattendu.');
  }

  /* ==================== Construction des prompts ==================== */

  function buildPlanPrompt(numSteps, difficulty, highlightColor) {
    var hl = getHighlightMeta(highlightColor);
    var levelText =
      difficulty === 'intermediate'
        ? 'intermédiaire (conserver des lignes fluides et un rendu détaillé propre)'
        : 'débutant (simplifier les détails superflus, traits clairs et faciles à recopier)';

    return [
      'Tu es un professeur de dessin franco-belge expert en pédagogie visuelle.',
      'Analyse cette photo/illustration et conçois un tutoriel progressif en EXACTEMENT ' + numSteps + ' étapes pour apprendre à la dessiner sur papier.',
      'Niveau visé : ' + levelText + '.',
      'Couleur de surbrillance pour les nouveaux traits : ' + hl.labelFr + ' (' + hl.promptColor + ').',
      '',
      'Progression OBLIGATOIRE des ' + numSteps + ' étapes :',
      '- Étape 1 (phase="construction") : UNIQUEMENT des formes géométriques très simples (cercles, ovales, trapèzes, cylindres) et des axes de symétrie/repères de proportions. Aucun détail ni contour final.',
      '- Étape 2 (phase="silhouette") : contour extérieur simplifié qui relie les formes géométriques de base (tête, corps, membres, grands volumes).',
      '- Étapes 3 à ' + (numSteps - 1) + ' (phase="structure" puis "details") : ajoute 2 à 4 éléments sémantiques précis par étape dans un ordre logique (ex. casque/oreilles, museau/nez/moustache, yeux/expression, vêtements/accessoires/textures).',
      '- Étape ' + numSteps + ' (phase="final") : dessin complet au trait noir propre (encrage type livre de dessin / BD), toutes les lignes de construction effacées, sans ombrage photographique complexe.',
      '',
      'Réponds UNIQUEMENT en JSON valide (sans texte avant ni après), avec exactement cette structure :',
      '{',
      '  "subject": "Nom court du sujet en français",',
      '  "subjectCategory": "Personnage BD | Animal | Objet | Véhicule | Paysage | Plante",',
      '  "proportionTip": "Un conseil court et concret sur les proportions globales du sujet",',
      '  "steps": [',
      '    {',
      '      "stepNumber": 1,',
      '      "phase": "construction | silhouette | structure | details | final",',
      '      "title": "Titre court (3 à 6 mots)",',
      '      "instruction": "Consigne claire en français (1 à 2 phrases) pour savoir quoi tracer",',
      '      "newElements": ["élément 1", "élément 2"],',
      '      "tip": "Astuce courte et encourageante pour débutant",',
      '      "visualPrompt": "English concise description of ONLY the exact visual lines to draw/add in this step, referencing the exact pose and framing of the original image"',
      '    }',
      '  ]',
      '}'
    ].join('\n');
  }

  function buildStepImagePrompt(opts) {
    var stepPlan = opts.stepPlan;
    var stepIndex = opts.stepIndex;
    var totalSteps = opts.totalSteps;
    var difficulty = opts.difficulty || 'beginner';
    var hl = getHighlightMeta(opts.highlightColor);
    var extraNote = (opts.extraNote || '').trim();

    var styleLine =
      difficulty === 'intermediate'
        ? 'Clean confident instructional line art, balanced proportions, faithful silhouette.'
        : 'Beginner-friendly simplified instructional drawing book style (clear clean lines, no dense hatching, easy to copy by hand).';

    var rules = [
      'Pure solid white paper background (#FFFFFF).',
      'NO text, NO numbers, NO labels, NO arrows with words, NO panel border, NO frame, NO watermark.',
      'Keep the EXACT same framing, camera angle, scale, pose, and object position as the reference image.',
      styleLine
    ];

    var body = '';
    if (stepIndex === 0) {
      body =
        'TASK: Create STEP 1 of ' + totalSteps + ' (construction shapes ONLY) based on the provided reference photo.\n' +
        'Draw ONLY simple basic geometric construction shapes (circles, ovals, rounded rectangles, cylinders) and thin symmetry/center axis lines in ' + hl.promptColor + '.\n' +
        'Do NOT draw facial details, textures, shading, clothing folds, or final outlines.\n' +
        'Keep strokes light, clean, airy, and slightly dashed or thin like a pencil underdrawing.\n' +
        'Focus specifically on: ' + (stepPlan.visualPrompt || stepPlan.instruction);
    } else if (stepIndex === totalSteps - 1) {
      body =
        'TASK: Create the FINAL STEP (' + totalSteps + ' of ' + totalSteps + ') — clean finished ink line drawing.\n' +
        'Image 1 is the original reference photo. Image 2 is the previous drawing step.\n' +
        'Preserve the exact pose and proportions from Image 2 and match the subject of Image 1.\n' +
        'Draw the COMPLETE finished line art in crisp solid BLACK ink (#111111) only.\n' +
        'REMOVE ALL construction shapes, center axes, and red/blue highlight colors completely.\n' +
        'Pure black ink outlines on pure white paper, NO grey fills, NO color fills, NO photorealistic shading.\n' +
        'Focus on: ' + (stepPlan.visualPrompt || stepPlan.instruction);
    } else {
      body =
        'TASK: Create STEP ' + (stepIndex + 1) + ' of ' + totalSteps + ' in a progressive step-by-step drawing tutorial.\n' +
        'Image 1 is the original reference photo (for accurate shape and placement). Image 2 is the previous drawing step.\n' +
        'EXACTLY preserve every line already drawn in Image 2 at the exact same position and scale, converting previous drawn lines to clean neutral DARK GREY (#4B5563) and fading any early geometric construction guides to VERY PALE GREY (#D1D5DB).\n' +
        'Then ADD ONLY the NEW lines for this step drawn in ' + hl.promptColor + ' with clear medium line weight so the learner immediately sees what to draw next:\n' +
        (stepPlan.visualPrompt || stepPlan.instruction) + '\n' +
        'Do NOT add future details that belong to later steps. Do NOT color or shade the drawing.';
    }

    if (extraNote) {
      body += '\nADDITIONAL USER ADJUSTMENT: ' + extraNote;
    }

    return body + '\n\nSTRICT RULES:\n- ' + rules.join('\n- ');
  }

  /* ==================== Validation / normalisation du plan ==================== */

  function normalizePlan(raw, numSteps) {
    if (!raw || !Array.isArray(raw.steps) || raw.steps.length === 0) {
      throw new Error('Le plan généré ne contient aucune étape exploitable.');
    }
    var steps = raw.steps.slice(0, Math.max(numSteps, 2)).map(function (s, idx, arr) {
      var phase = s.phase;
      if (!phase) {
        if (idx === 0) phase = 'construction';
        else if (idx === 1) phase = 'silhouette';
        else if (idx === arr.length - 1) phase = 'final';
        else phase = idx < arr.length - 2 ? 'structure' : 'details';
      }
      return {
        stepNumber: idx + 1,
        phase: String(phase).toLowerCase(),
        title: String(s.title || 'Étape ' + (idx + 1)).trim(),
        instruction: String(s.instruction || '').trim(),
        newElements: Array.isArray(s.newElements) ? s.newElements.map(String) : [],
        tip: String(s.tip || '').trim(),
        visualPrompt: String(s.visualPrompt || s.instruction || '').trim(),
        imageUrl: null,
        imageBase64: null,
        imageMimeType: null
      };
    });

    return {
      subject: String(raw.subject || 'Mon sujet').trim(),
      subjectCategory: String(raw.subjectCategory || 'Dessin').trim(),
      proportionTip: String(raw.proportionTip || 'Compare la taille de la tête ou de l’élément principal avec le reste du dessin.').trim(),
      steps: steps
    };
  }

  /* ==================== Test de connexion ==================== */

  async function testApiConnection(opts) {
    var provider = opts.provider === 'openai' ? 'openai' : 'gemini';
    var apiKey;
    try {
      apiKey = sanitizeApiKey(opts.apiKey, provider);
    } catch (keyErr) {
      return { ok: false, message: keyErr.message };
    }

    try {
      var res;
      if (provider === 'gemini') {
        res = await doFetch(
          'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey),
          { method: 'GET' },
          provider
        );
      } else {
        res = await doFetch(
          'https://api.openai.com/v1/models',
          {
            method: 'GET',
            headers: { Authorization: 'Bearer ' + apiKey }
          },
          provider
        );
      }

      if (!res.ok) {
        var errJson = await safeJson(res);
        return { ok: false, message: formatApiError(provider, res.status, errJson, 'Test échoué') };
      }
      return {
        ok: true,
        message: 'Connexion ' + PROVIDERS[provider].label + ' réussie ! Votre clé est valide.'
      };
    } catch (err) {
      return { ok: false, message: err.message };
    }
  }

  function isRetryableStatus(status) {
    return status === 500 || status === 502 || status === 503 || status === 504;
  }

  function sleep(ms, signal) {
    if (!ms || ms <= 0) {
      if (signal && signal.aborted) {
        var ab = new Error('Génération annulée.');
        ab.name = 'AbortError';
        return Promise.reject(ab);
      }
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      var timer = setTimeout(function () {
        cleanup();
        resolve();
      }, ms);
      function onAbort() {
        clearTimeout(timer);
        cleanup();
        var abortErr = new Error('Génération annulée.');
        abortErr.name = 'AbortError';
        reject(abortErr);
      }
      function cleanup() {
        if (signal && signal.removeEventListener) {
          signal.removeEventListener('abort', onAbort);
        }
      }
      if (signal && signal.aborted) {
        clearTimeout(timer);
        onAbort();
        return;
      }
      if (signal && signal.addEventListener) {
        signal.addEventListener('abort', onAbort, { once: true });
      }
    });
  }

  function buildModelCandidates(primary, fallbacks) {
    var list = [primary];
    (fallbacks || []).forEach(function (m) {
      if (m && list.indexOf(m) === -1) list.push(m);
    });
    return list;
  }

  /* ==================== Phase 1 : Analyse Vision → Plan JSON ==================== */

  async function planDrawingSteps(opts) {
    var provider = opts.provider === 'openai' ? 'openai' : 'gemini';
    var apiKey = sanitizeApiKey(opts.apiKey, provider);
    var numSteps = Number(opts.numSteps) || 5;
    var difficulty = opts.difficulty || 'beginner';
    var highlightColor = opts.highlightColor || 'red';
    var visionModel = (opts.visionModel || PROVIDERS[provider].defaultVisionModel).trim();
    var onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : function () {};
    var retryDelayMs = typeof opts.retryDelayMs === 'number' ? opts.retryDelayMs : 1200;

    var prompt = buildPlanPrompt(numSteps, difficulty, highlightColor);
    var models = provider === 'gemini'
      ? buildModelCandidates(visionModel, ['gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.8-flash'])
      : [visionModel];

    var lastErr = null;
    for (var mIdx = 0; mIdx < models.length; mIdx++) {
      var model = models[mIdx];
      var maxAttempts = provider === 'gemini' ? 2 : 1;

      for (var attempt = 1; attempt <= maxAttempts; attempt++) {
        var res;
        var data;
        var textOutput = '';

        if (provider === 'gemini') {
          var gUrl =
            'https://generativelanguage.googleapis.com/v1beta/models/' +
            encodeURIComponent(model) +
            ':generateContent?key=' +
            encodeURIComponent(apiKey);
          res = await doFetch(
            gUrl,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              signal: opts.signal,
              body: JSON.stringify({
                contents: [
                  {
                    parts: [
                      { text: prompt },
                      {
                        inline_data: {
                          mime_type: opts.mimeType || 'image/jpeg',
                          data: opts.imageBase64
                        }
                      }
                    ]
                  }
                ],
                generationConfig: {
                  responseMimeType: 'application/json'
                }
              })
            },
            provider
          );
          data = await safeJson(res);
          if (!res.ok) {
            lastErr = new Error(formatApiError(provider, res.status, data, 'Échec de l’analyse du sujet'));
            if (isRetryableStatus(res.status)) {
              if (attempt < maxAttempts) {
                onStatus('Modèle ' + model + ' surchargé (' + res.status + '), nouvelle tentative…');
                await sleep(retryDelayMs, opts.signal);
                continue;
              }
              if (mIdx < models.length - 1) {
                onStatus('Modèle ' + model + ' surchargé (' + res.status + '), bascule vers ' + models[mIdx + 1] + '…');
                break;
              }
            }
            throw lastErr;
          }
          var gParts = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
          textOutput = gParts.map(function (p) { return p.text || ''; }).join('\n');
        } else {
          res = await doFetch(
            'https://api.openai.com/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + apiKey
              },
              signal: opts.signal,
              body: JSON.stringify({
                model: model,
                response_format: { type: 'json_object' },
                messages: [
                  {
                    role: 'user',
                    content: [
                      { type: 'text', text: prompt },
                      {
                        type: 'image_url',
                        image_url: {
                          url: 'data:' + (opts.mimeType || 'image/jpeg') + ';base64,' + opts.imageBase64
                        }
                      }
                    ]
                  }
                ]
              })
            },
            provider
          );
          data = await safeJson(res);
          if (!res.ok) {
            throw new Error(formatApiError(provider, res.status, data, 'Échec de l’analyse du sujet'));
          }
          var choice = data && data.choices && data.choices[0] && data.choices[0].message;
          textOutput = (choice && choice.content) || '';
        }

        var parsed = extractJsonFromText(textOutput);
        return normalizePlan(parsed, numSteps);
      }
    }

    throw lastErr || new Error('Échec de l’analyse du sujet.');
  }

  /* ==================== Phase 2 : Génération Image-to-Image ==================== */

  async function generateStepImage(opts) {
    var provider = opts.provider === 'openai' ? 'openai' : 'gemini';
    var apiKey = sanitizeApiKey(opts.apiKey, provider);
    var imageModel = (opts.imageModel || PROVIDERS[provider].defaultImageModel).trim();
    var onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : function () {};
    var retryDelayMs = typeof opts.retryDelayMs === 'number' ? opts.retryDelayMs : 1800;

    var prompt = buildStepImagePrompt(opts);
    var original = opts.originalImage;
    var previous = opts.previousStepImage || null;
    var models = provider === 'gemini'
      ? buildModelCandidates(imageModel, ['gemini-nano-banana-2.1', 'gemini-3.1-flash-image-preview', 'gemini-nano-banana-3'])
      : [imageModel];

    var lastErr = null;
    for (var mIdx = 0; mIdx < models.length; mIdx++) {
      var model = models[mIdx];
      var maxAttempts = provider === 'gemini' ? 2 : 1;

      for (var attempt = 1; attempt <= maxAttempts; attempt++) {
        var res;
        var data;

        if (provider === 'gemini') {
          var parts = [
            { text: prompt },
            {
              inline_data: {
                mime_type: original.mimeType || 'image/jpeg',
                data: original.base64
              }
            }
          ];
          if (previous && previous.base64) {
            parts.push({
              inline_data: {
                mime_type: previous.mimeType || 'image/png',
                data: previous.base64
              }
            });
          }
          var gUrl =
            'https://generativelanguage.googleapis.com/v1beta/models/' +
            encodeURIComponent(model) +
            ':generateContent?key=' +
            encodeURIComponent(apiKey);
          res = await doFetch(
            gUrl,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json'
              },
              signal: opts.signal,
              body: JSON.stringify({
                contents: [{ parts: parts }],
                generationConfig: {
                  responseModalities: ['TEXT', 'IMAGE']
                }
              })
            },
            provider
          );
          data = await safeJson(res);
          if (!res.ok) {
            lastErr = new Error(formatApiError(provider, res.status, data, 'Échec de génération de l’étape ' + (opts.stepIndex + 1)));
            if (isRetryableStatus(res.status)) {
              if (attempt < maxAttempts) {
                onStatus('Modèle ' + model + ' surchargé (' + res.status + '), nouvelle tentative…');
                await sleep(retryDelayMs, opts.signal);
                continue;
              }
              if (mIdx < models.length - 1) {
                onStatus('Modèle ' + model + ' surchargé (' + res.status + '), bascule vers ' + models[mIdx + 1] + '…');
                break;
              }
            }
            throw lastErr;
          }
          return extractGeminiImage(data);
        }

        // OpenAI Images Edits (multipart/form-data, image[], sans response_format)
        var formData = new FormData();
        formData.append('model', model);
        formData.append('prompt', prompt);
        formData.append('size', '1024x1024');
        formData.append(
          'image[]',
          base64ToBlob(original.base64, original.mimeType || 'image/jpeg'),
          'reference.' + ((original.mimeType || '').indexOf('png') !== -1 ? 'png' : 'jpg')
        );
        if (previous && previous.base64) {
          formData.append(
            'image[]',
            base64ToBlob(previous.base64, previous.mimeType || 'image/png'),
            'previous_step.png'
          );
        }

        res = await doFetch(
          'https://api.openai.com/v1/images/edits',
          {
            method: 'POST',
            headers: {
              Authorization: 'Bearer ' + apiKey
            },
            signal: opts.signal,
            body: formData
          },
          provider
        );
        data = await safeJson(res);
        if (!res.ok) {
          throw new Error(formatApiError(provider, res.status, data, 'Échec de génération de l’étape ' + (opts.stepIndex + 1)));
        }
        return extractOpenAIImage(data);
      }
    }

    throw lastErr || new Error('Échec de génération de l’étape ' + (opts.stepIndex + 1) + '.');
  }

  var api = {
    PROVIDERS: PROVIDERS,
    getHighlightMeta: getHighlightMeta,
    extractJsonFromText: extractJsonFromText,
    dataUrlToParts: dataUrlToParts,
    base64ToBlob: base64ToBlob,
    prepareImageForApi: prepareImageForApi,
    sanitizeApiKey: sanitizeApiKey,
    formatApiError: formatApiError,
    wrapNetworkError: wrapNetworkError,
    extractGeminiImage: extractGeminiImage,
    extractOpenAIImage: extractOpenAIImage,
    buildPlanPrompt: buildPlanPrompt,
    buildStepImagePrompt: buildStepImagePrompt,
    normalizePlan: normalizePlan,
    testApiConnection: testApiConnection,
    planDrawingSteps: planDrawingSteps,
    generateStepImage: generateStepImage
  };

  root.CroquisAI = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
