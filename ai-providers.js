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

  function buildPlanPrompt(numSteps, difficulty, highlightColor, textPrompt, chatHistory, currentSubject, subjectFocus) {
    var hl = getHighlightMeta(highlightColor);
    var levelText =
      difficulty === 'intermediate'
        ? 'intermédiaire (conserver des lignes fluides et un rendu détaillé propre)'
        : 'débutant (simplifier les détails superflus, traits clairs et faciles à recopier)';

    var isTextMode = Boolean(textPrompt && String(textPrompt).trim());
    var focusText = subjectFocus ? String(subjectFocus).trim() : '';
    var introLines = [];
    if (isTextMode) {
      introLines.push('Tu es un professeur de dessin franco-belge chaleureux et expert en pédagogie visuelle.');
      introLines.push('L’utilisateur te demande dans le chat de lui apprendre à dessiner : « ' + String(textPrompt).trim() + ' ».');
      if (currentSubject) {
        introLines.push('Sujet actuellement affiché : « ' + String(currentSubject).trim() + ' ». Si la demande ressemble à un ajustement (ex. ajouter un chapeau, simplifier, changer la pose), conserve le sujet en intégrant la modification. Sinon, crée le nouveau sujet demandé.');
      }
      if (Array.isArray(chatHistory) && chatHistory.length) {
        var recent = chatHistory.slice(-6).map(function (m) {
          return (m.role === 'user' ? 'Utilisateur : ' : 'Assistant : ') + String(m.text || '').trim();
        }).join('\n');
        introLines.push('');
        introLines.push('Contexte récent du chat :\n' + recent);
      }
      introLines.push('');
      introLines.push('Conçois un tutoriel progressif en EXACTEMENT ' + numSteps + ' étapes pour apprendre à le dessiner sur papier.');
    } else {
      introLines.push('Tu es un professeur de dessin franco-belge expert en pédagogie visuelle.');
      introLines.push('Analyse cette photo/illustration et conçois un tutoriel progressif en EXACTEMENT ' + numSteps + ' étapes pour apprendre à la dessiner sur papier.');
      if (focusText) {
        introLines.push('');
        introLines.push('CONSIGNE PRIORITAIRE DE SÉLECTION DU SUJET : « ' + focusText + ' ».');
        introLines.push('Concentre-toi UNIQUEMENT sur ce sujet précis. Ignore complètement tous les autres personnages, animaux et éléments du décor non demandés (ajoute leurs rectangles dans "excludeBoxes").');
      }
    }

    var jsonLines = [
      'Réponds UNIQUEMENT en JSON valide (sans texte avant ni après), avec exactement cette structure :',
      '{',
      '  "subject": "Nom court du sujet en français",',
      '  "subjectCategory": "Personnage BD | Animal | Objet | Véhicule | Paysage | Plante",',
      '  "proportionTip": "Un conseil court et concret sur les proportions globales du sujet",',
      '  "assistantReply": "Une phrase chaleureuse en français pour répondre à l’utilisateur dans le chat et présenter le dessin",'
    ];

    if (!isTextMode) {
      jsonLines.push('  "subjectBox": [ymin, xmin, ymax, xmax],');
      jsonLines.push('  "excludeBoxes": [[ymin, xmin, ymax, xmax]],');
      jsonLines.push('  "constructionShapes": [');
      jsonLines.push('    { "type": "ellipse", "cx": 500, "cy": 350, "rx": 180, "ry": 210, "rot": 0 },');
      jsonLines.push('    { "type": "line", "x1": 500, "y1": 120, "x2": 500, "y2": 880 }');
      jsonLines.push('  ],');
    }

    jsonLines.push('  "steps": [');
    jsonLines.push('    {');
    jsonLines.push('      "stepNumber": 1,');
    jsonLines.push('      "phase": "construction | silhouette | structure | details | final",');
    jsonLines.push('      "title": "Titre court (3 à 6 mots)",');
    jsonLines.push('      "instruction": "Consigne claire en français (1 à 2 phrases) pour savoir quoi tracer",');
    jsonLines.push('      "newElements": ["élément 1", "élément 2"],');
    jsonLines.push('      "tip": "Astuce courte et encourageante pour débutant",');
    if (!isTextMode) {
      jsonLines.push('      "focusBoxes": [[ymin, xmin, ymax, xmax]],');
    }
    jsonLines.push('      "visualPrompt": "English concise description of ONLY the exact visual lines to draw/add in this step, keeping consistent pose and framing"');
    jsonLines.push('    }');
    jsonLines.push('  ]');
    jsonLines.push('}');

    var extraPhotoRules = isTextMode ? [] : [
      '',
      'Coordonnées normalisées 0..1000 (origine en haut à gauche de l’image fournie) :',
      '- "subjectBox" : rectangle [ymin, xmin, ymax, xmax] englobant UNIQUEMENT le sujet choisi (avec une petite marge).',
      '- "excludeBoxes" : liste de rectangles [ymin, xmin, ymax, xmax] pour les autres personnages/objets explicitement exclus (vide [] s’il n’y en a pas).',
      '- "constructionShapes" : 6 à 12 formes géométriques simples ("ellipse", "circle", "rect", "line") alignées exactement sur le sujet dans la photo (tête, torse/ventre, bras/jambes, axe vertical, axe des yeux).',
      '- "focusBoxes" : pour les étapes 3 à ' + (numSteps - 1) + ', 1 à 3 rectangles [ymin, xmin, ymax, xmax] entourant les zones ajoutées à cette étape (vide [] sinon).'
    ];

    return introLines.concat([
      'Niveau visé : ' + levelText + '.',
      'Couleur de surbrillance pour les nouveaux traits : ' + hl.labelFr + ' (' + hl.promptColor + ').',
      '',
      'Progression OBLIGATOIRE des ' + numSteps + ' étapes :',
      '- Étape 1 (phase="construction") : UNIQUEMENT des formes géométriques très simples (cercles, ovales, trapèzes, cylindres) et des axes de symétrie/repères de proportions. Aucun détail ni contour final.',
      '- Étape 2 (phase="silhouette") : contour extérieur simplifié qui relie les formes géométriques de base (tête, corps, membres, grands volumes).',
      '- Étapes 3 à ' + (numSteps - 1) + ' (phase="structure" puis "details") : ajoute 2 à 4 éléments sémantiques précis par étape dans un ordre logique (ex. casque/oreilles, museau/nez/moustache, yeux/expression, vêtements/accessoires/textures).',
      '- Étape ' + numSteps + ' (phase="final") : dessin complet au trait noir propre (encrage type livre de dessin / BD), toutes les lignes de construction effacées, sans ombrage photographique complexe.'
    ], extraPhotoRules, [''], jsonLines).join('\n');
  }

  function buildStepImagePrompt(opts) {
    var stepPlan = opts.stepPlan;
    var stepIndex = opts.stepIndex;
    var totalSteps = opts.totalSteps;
    var difficulty = opts.difficulty || 'beginner';
    var hl = getHighlightMeta(opts.highlightColor);
    var extraNote = (opts.extraNote || '').trim();
    var hasRef = Boolean(opts.originalImage && opts.originalImage.base64);
    var subjectText = (opts.subject || '').trim();
    var focusText = (opts.subjectFocus || '').trim();

    var styleLine =
      difficulty === 'intermediate'
        ? 'Clean confident instructional line art, balanced proportions, faithful silhouette.'
        : 'Beginner-friendly simplified instructional drawing book style (clear clean lines, no dense hatching, easy to copy by hand).';

    var rules = [
      'Pure solid white paper background (#FFFFFF).',
      'NO text, NO numbers, NO labels, NO arrows with words, NO panel border, NO frame, NO watermark.',
      hasRef
        ? 'Keep the EXACT same framing, camera angle, scale, pose, and object position as the reference image.'
        : 'Center the subject cleanly with generous white margins, consistent framing and proportions across every step.',
      styleLine
    ];
    if (hasRef && focusText) {
      rules.push('CRITICAL SUBJECT ISOLATION: Draw ONLY "' + focusText + '". Completely omit all other characters, objects, and background scenery.');
    }

    var body = '';
    if (stepIndex === 0) {
      body =
        'TASK: Create STEP 1 of ' + totalSteps + ' (construction shapes ONLY)' +
        (hasRef ? ' based on the provided reference photo.' : ' for drawing: ' + (subjectText || stepPlan.title) + '.') + '\n' +
        'Draw ONLY simple basic geometric construction shapes (circles, ovals, rounded rectangles, cylinders) and thin symmetry/center axis lines in ' + hl.promptColor + '.\n' +
        'Do NOT draw facial details, textures, shading, clothing folds, or final outlines.\n' +
        'Keep strokes light, clean, airy, and slightly dashed or thin like a pencil underdrawing.\n' +
        'Focus specifically on: ' + (stepPlan.visualPrompt || stepPlan.instruction);
    } else if (stepIndex === totalSteps - 1) {
      body =
        'TASK: Create the FINAL STEP (' + totalSteps + ' of ' + totalSteps + ') — clean finished ink line drawing.\n' +
        (hasRef
          ? 'Image 1 is the original reference photo. Image 2 is the previous drawing step.\nPreserve the exact pose and proportions from Image 2 and match the subject of Image 1.\n'
          : 'The attached image is the previous drawing step.\nPreserve the exact pose and proportions of the previous step for: ' + (subjectText || stepPlan.title) + '.\n') +
        'Draw the COMPLETE finished line art in crisp solid BLACK ink (#111111) only.\n' +
        'REMOVE ALL construction shapes, center axes, and red/blue highlight colors completely.\n' +
        'Pure black ink outlines on pure white paper, NO grey fills, NO color fills, NO photorealistic shading.\n' +
        'Focus on: ' + (stepPlan.visualPrompt || stepPlan.instruction);
    } else {
      body =
        'TASK: Create STEP ' + (stepIndex + 1) + ' of ' + totalSteps + ' in a progressive step-by-step drawing tutorial.\n' +
        (hasRef
          ? 'Image 1 is the original reference photo (for accurate shape and placement). Image 2 is the previous drawing step.\nEXACTLY preserve every line already drawn in Image 2 at the exact same position and scale, converting previous drawn lines to clean neutral DARK GREY (#4B5563) and fading any early geometric construction guides to VERY PALE GREY (#D1D5DB).\n'
          : 'The attached image is the previous drawing step for: ' + (subjectText || stepPlan.title) + '.\nEXACTLY preserve every line already drawn in the previous step at the exact same position and scale, converting previous drawn lines to clean neutral DARK GREY (#4B5563) and fading any early geometric construction guides to VERY PALE GREY (#D1D5DB).\n') +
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

  function sanitizeNormBox(box) {
    if (!Array.isArray(box) || box.length !== 4) return null;
    var nums = box.map(Number);
    if (nums.some(function (n) { return !isFinite(n); })) return null;
    var ymin = Math.max(0, Math.min(1000, nums[0]));
    var xmin = Math.max(0, Math.min(1000, nums[1]));
    var ymax = Math.max(0, Math.min(1000, nums[2]));
    var xmax = Math.max(0, Math.min(1000, nums[3]));
    if (ymax - ymin < 20 || xmax - xmin < 20) return null;
    return [Math.round(ymin), Math.round(xmin), Math.round(ymax), Math.round(xmax)];
  }

  function sanitizeConstructionShapes(shapes) {
    if (!Array.isArray(shapes)) return [];
    return shapes.filter(function (s) {
      if (!s || typeof s !== 'object') return false;
      var t = String(s.type || '').toLowerCase();
      return t === 'ellipse' || t === 'circle' || t === 'rect' || t === 'line';
    }).slice(0, 16);
  }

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
      var focusBoxes = Array.isArray(s.focusBoxes)
        ? s.focusBoxes.map(sanitizeNormBox).filter(Boolean)
        : [];
      return {
        stepNumber: idx + 1,
        phase: String(phase).toLowerCase(),
        title: String(s.title || 'Étape ' + (idx + 1)).trim(),
        instruction: String(s.instruction || '').trim(),
        newElements: Array.isArray(s.newElements) ? s.newElements.map(String) : [],
        tip: String(s.tip || '').trim(),
        visualPrompt: String(s.visualPrompt || s.instruction || '').trim(),
        focusBoxes: focusBoxes,
        imageUrl: null,
        imageBase64: null,
        imageMimeType: null
      };
    });

    var excludeBoxes = Array.isArray(raw.excludeBoxes)
      ? raw.excludeBoxes.map(sanitizeNormBox).filter(Boolean)
      : [];

    return {
      subject: String(raw.subject || 'Mon sujet').trim(),
      subjectCategory: String(raw.subjectCategory || 'Dessin').trim(),
      proportionTip: String(raw.proportionTip || 'Compare la taille de la tête ou de l’élément principal avec le reste du dessin.').trim(),
      assistantReply: String(raw.assistantReply || '').trim(),
      subjectBox: sanitizeNormBox(raw.subjectBox),
      excludeBoxes: excludeBoxes,
      constructionShapes: sanitizeConstructionShapes(raw.constructionShapes),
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
    var hasImage = Boolean(opts.imageBase64);

    var prompt = buildPlanPrompt(
      numSteps,
      difficulty,
      highlightColor,
      opts.textPrompt || '',
      opts.chatHistory || [],
      opts.currentSubject || '',
      opts.subjectFocus || ''
    );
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
          var gPartsReq = [{ text: prompt }];
          if (hasImage) {
            gPartsReq.push({
              inline_data: {
                mime_type: opts.mimeType || 'image/jpeg',
                data: opts.imageBase64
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
                contents: [{ parts: gPartsReq }],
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
          var oContent = hasImage
            ? [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: {
                    url: 'data:' + (opts.mimeType || 'image/jpeg') + ';base64,' + opts.imageBase64
                  }
                }
              ]
            : prompt;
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
                messages: [{ role: 'user', content: oContent }]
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
    var original = opts.originalImage && opts.originalImage.base64 ? opts.originalImage : null;
    var previous = opts.previousStepImage && opts.previousStepImage.base64 ? opts.previousStepImage : null;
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
          var parts = [{ text: prompt }];
          if (original) {
            parts.push({
              inline_data: {
                mime_type: original.mimeType || 'image/jpeg',
                data: original.base64
              }
            });
          }
          if (previous) {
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

        // OpenAI : texte seul -> /v1/images/generations ; sinon -> /v1/images/edits (FormData)
        if (!original && !previous) {
          res = await doFetch(
            'https://api.openai.com/v1/images/generations',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: 'Bearer ' + apiKey
              },
              signal: opts.signal,
              body: JSON.stringify({
                model: model,
                prompt: prompt,
                size: '1024x1024'
              })
            },
            provider
          );
        } else {
          var formData = new FormData();
          formData.append('model', model);
          formData.append('prompt', prompt);
          formData.append('size', '1024x1024');
          if (original) {
            formData.append(
              'image[]',
              base64ToBlob(original.base64, original.mimeType || 'image/jpeg'),
              'reference.' + ((original.mimeType || '').indexOf('png') !== -1 ? 'png' : 'jpg')
            );
          }
          if (previous) {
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
        }
        data = await safeJson(res);
        if (!res.ok) {
          throw new Error(formatApiError(provider, res.status, data, 'Échec de génération de l’étape ' + (opts.stepIndex + 1)));
        }
        return extractOpenAIImage(data);
      }
    }

    throw lastErr || new Error('Échec de génération de l’étape ' + (opts.stepIndex + 1) + '.');
  }

  /* ==================== Mode Vectoriel IA (Gratuit — calques SVG) ==================== */

  function isFreeTierImageQuotaError(message) {
    var msg = String(message || '');
    return (
      /limit\s*:\s*0/i.test(msg) &&
      (/free_tier/i.test(msg) || /Free Tier/i.test(msg) || /nano-banana|flash-image/i.test(msg))
    ) || /generate_content_free_tier_requests/i.test(msg);
  }

  function sanitizeSvgFragment(raw) {
    if (!raw || typeof raw !== 'string') return '';
    var cleaned = raw
      // Retirer blocs dangereux et leurs contenus
      .replace(/<(script|style|foreignObject|iframe|object|embed|meta|link|title|desc)\b[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|style|foreignObject|iframe|object|embed|image|use|meta|link|feImage)\b[^>]*\/?>/gi, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      // Si le modèle a renvoyé un <svg> complet, garder uniquement l'intérieur
      .replace(/<\/?svg\b[^>]*>/gi, '')
      .replace(/<\/?text\b[^>]*>/gi, '');

    var allowedTags = {
      path: true,
      circle: true,
      ellipse: true,
      rect: true,
      line: true,
      polyline: true,
      polygon: true,
      g: true
    };
    var allowedAttrs = {
      d: true,
      cx: true,
      cy: true,
      r: true,
      rx: true,
      ry: true,
      x: true,
      y: true,
      x1: true,
      y1: true,
      x2: true,
      y2: true,
      width: true,
      height: true,
      points: true,
      transform: true,
      'stroke-dasharray': true,
      'stroke-width': true,
      opacity: true,
      'data-solid': true
    };

    return cleaned.replace(/<(\/?)([a-zA-Z0-9:-]+)([^>]*)>/g, function (_match, slash, rawTag, rawAttrs) {
      var tag = String(rawTag || '').toLowerCase();
      if (!allowedTags[tag]) return '';
      if (slash) return '</' + tag + '>';

      var selfClosing = /\/\s*$/.test(rawAttrs);
      var isSolid = false;
      var keptAttrs = [];
      var attrRe = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
      var m;
      while ((m = attrRe.exec(rawAttrs)) !== null) {
        var name = m[1].toLowerCase();
        var val = m[2] !== undefined ? m[2] : m[3];
        if (name.indexOf('on') === 0) continue;
        if (/javascript:|vbscript:|data:|expression\(/i.test(val)) continue;
        if (!allowedAttrs[name]) continue;
        if (name === 'data-solid') {
          if (/^(true|1|yes)$/i.test(val.trim())) isSolid = true;
          continue;
        }
        if (name === 'stroke-width') continue;
        keptAttrs.push(name + '="' + val.replace(/"/g, '&quot;') + '"');
      }

      if (tag !== 'g') {
        if (isSolid) {
          keptAttrs.push('fill="currentColor"');
          keptAttrs.push('stroke="none"');
        } else {
          keptAttrs.push('fill="none"');
        }
      }

      return '<' + tag + (keptAttrs.length ? ' ' + keptAttrs.join(' ') : '') + (selfClosing ? '/>' : '>');
    }).trim();
  }

  function computeSvgAutoFitTransform(safeLayers) {
    var combined = (safeLayers || []).filter(Boolean).join(' ');
    if (!combined) return '';
    var minX = Infinity;
    var minY = Infinity;
    var maxX = -Infinity;
    var maxY = -Infinity;

    function expand(x, y) {
      if (!isFinite(x) || !isFinite(y)) return;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }

    var tagRe = /<(circle|ellipse|rect|line|polygon|polyline|path)\b([^>]*)>/gi;
    var m;
    while ((m = tagRe.exec(combined)) !== null) {
      var tag = m[1].toLowerCase();
      var attrs = m[2] || '';
      function attrNum(name) {
        var am = attrs.match(new RegExp('\\b' + name + '\\s*=\\s*"([^"]*)"', 'i'));
        return am ? parseFloat(am[1]) : NaN;
      }
      if (tag === 'circle') {
        var cx = attrNum('cx'); var cy = attrNum('cy'); var r = attrNum('r');
        if (isFinite(cx) && isFinite(cy) && isFinite(r)) {
          expand(cx - r, cy - r); expand(cx + r, cy + r);
        }
      } else if (tag === 'ellipse') {
        var ecx = attrNum('cx'); var ecy = attrNum('cy'); var rx = attrNum('rx'); var ry = attrNum('ry');
        if (isFinite(ecx) && isFinite(ecy) && isFinite(rx) && isFinite(ry)) {
          expand(ecx - rx, ecy - ry); expand(ecx + rx, ecy + ry);
        }
      } else if (tag === 'rect') {
        var x = attrNum('x') || 0; var y = attrNum('y') || 0; var w = attrNum('width'); var h = attrNum('height');
        if (isFinite(w) && isFinite(h)) {
          expand(x, y); expand(x + w, y + h);
        }
      } else if (tag === 'line') {
        expand(attrNum('x1'), attrNum('y1'));
        expand(attrNum('x2'), attrNum('y2'));
      } else if (tag === 'polygon' || tag === 'polyline') {
        var ptsMatch = attrs.match(/\bpoints\s*=\s*"([^"]*)"/i);
        if (ptsMatch) {
          var nums = ptsMatch[1].match(/-?\d*\.?\d+/g) || [];
          for (var i = 0; i + 1 < nums.length; i += 2) {
            expand(parseFloat(nums[i]), parseFloat(nums[i + 1]));
          }
        }
      } else if (tag === 'path') {
        var dMatch = attrs.match(/\bd\s*=\s*"([^"]*)"/i);
        if (dMatch) {
          // Extraction prudente sur commandes absolues M, L, C, Q, S, T
          var cmdRe = /([MLCQSTHVZmlcqsthvz])([^MLCQSTHVZmlcqsthvz]*)/g;
          var cm;
          var curX = 0;
          var curY = 0;
          while ((cm = cmdRe.exec(dMatch[1])) !== null) {
            var cmd = cm[1];
            var vals = (cm[2].match(/-?\d*\.?\d+/g) || []).map(Number);
            if (cmd === 'M' || cmd === 'L' || cmd === 'T') {
              for (var p = 0; p + 1 < vals.length; p += 2) {
                curX = vals[p]; curY = vals[p + 1]; expand(curX, curY);
              }
            } else if (cmd === 'C' || cmd === 'Q' || cmd === 'S') {
              for (var q = 0; q + 1 < vals.length; q += 2) {
                curX = vals[q]; curY = vals[q + 1]; expand(curX, curY);
              }
            } else if (cmd === 'H' && vals.length) {
              curX = vals[vals.length - 1]; expand(curX, curY);
            } else if (cmd === 'V' && vals.length) {
              curY = vals[vals.length - 1]; expand(curX, curY);
            }
          }
        }
      }
    }

    if (!isFinite(minX) || !isFinite(minY) || maxX <= minX || maxY <= minY) return '';
    var bw = maxX - minX;
    var bh = maxY - minY;
    var margin = 55;
    var target = 600 - margin * 2;
    var needsFit = minX < 25 || minY < 25 || maxX > 575 || maxY > 575 || Math.max(bw, bh) < 280;
    if (!needsFit) return '';
    var scale = Math.min(target / bw, target / bh, 1.85);
    var cx = (minX + maxX) / 2;
    var cy = (minY + maxY) / 2;
    var tx = (300 - cx * scale).toFixed(1);
    var ty = (300 - cy * scale).toFixed(1);
    return 'translate(' + tx + ' ' + ty + ') scale(' + scale.toFixed(3) + ')';
  }

  function composeVectorStepSvg(layers, stepIndex, totalSteps, highlightColor) {
    var hl = getHighlightMeta(highlightColor);
    var safeLayers = (layers || []).map(function (layer) {
      return typeof layer === 'string' ? sanitizeSvgFragment(layer) : sanitizeSvgFragment(layer && layer.svgElements);
    });
    var n = Math.max(totalSteps || safeLayers.length, 1);
    var bodyParts = [];

    if (stepIndex === 0) {
      // Étape 1 : uniquement les formes géométriques de construction + axes en bleu pointillé
      bodyParts.push(
        '<g fill="none" stroke="#2563EB" color="#2563EB" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="9 7" opacity="0.95">' +
          (safeLayers[0] || '') +
        '</g>'
      );
    } else if (stepIndex >= n - 1) {
      // Étape finale : encrage final noir propre, construction (calque 0) effacée
      var finalContent = safeLayers.slice(1).filter(Boolean).join('');
      if (!finalContent && safeLayers[0]) {
        finalContent = safeLayers[0];
      }
      bodyParts.push(
        '<g fill="none" stroke="#111827" color="#111827" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round">' +
          finalContent +
        '</g>'
      );
    } else {
      // Étapes intermédiaires : construction estompée (étapes 2 et 3), précédents en gris foncé, nouveau calque en couleur vive
      if (stepIndex <= 2 && safeLayers[0]) {
        var guideOpacity = stepIndex === 1 ? '0.78' : '0.45';
        bodyParts.push(
          '<g fill="none" stroke="#CBD5E1" color="#CBD5E1" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="8 6" opacity="' + guideOpacity + '">' +
            safeLayers[0] +
          '</g>'
        );
      }
      if (stepIndex >= 2) {
        var prevContent = safeLayers.slice(1, stepIndex).filter(Boolean).join('');
        if (prevContent) {
          bodyParts.push(
            '<g fill="none" stroke="#4B5563" color="#4B5563" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round">' +
              prevContent +
            '</g>'
          );
        }
      }
      var newContent = safeLayers[stepIndex] || '';
      if (newContent) {
        bodyParts.push(
          '<g fill="none" stroke="' + hl.hex + '" color="' + hl.hex + '" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">' +
            newContent +
          '</g>'
        );
      }
    }

    var fitTransform = computeSvgAutoFitTransform(safeLayers);
    var inner = fitTransform
      ? '<g transform="' + fitTransform + '">' + bodyParts.join('') + '</g>'
      : bodyParts.join('');

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">' +
      '<rect width="600" height="600" fill="#FFFFFF"/>' +
      inner +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function buildVectorLayersPrompt(plan, difficulty, extraNote, textPrompt, hasRef, previousLayers) {
    var stepsDesc = (plan.steps || []).map(function (s, idx) {
      return (
        'Étape ' + (idx + 1) + ' (phase="' + s.phase + '", titre="' + s.title + '") : ' +
        (s.instruction || '') +
        (s.newElements && s.newElements.length ? ' | Éléments : ' + s.newElements.join(', ') : '')
      );
    }).join('\n');

    var styleNote =
      difficulty === 'intermediate'
        ? 'Des courbes fluides, précises et bien proportionnées avec des détails propres.'
        : 'Un style livre d’apprentissage du dessin / bande dessinée claire : formes simples, rondes et faciles à recopier pour un débutant.';

    var sourceLine = hasRef
      ? 'À partir de cette photo et du plan ci-dessous, dessine le sujet « ' + (plan.subject || 'Dessin') + ' » en EXACTEMENT ' + plan.steps.length + ' calques SVG superposables.'
      : 'À partir de la demande du chat (' + (textPrompt ? '« ' + String(textPrompt).trim() + ' » — ' : '') + 'sujet « ' + (plan.subject || 'Dessin') + ' ») et du plan ci-dessous, dessine-le en EXACTEMENT ' + plan.steps.length + ' calques SVG superposables.';

    var lines = [
      'Tu es un illustrateur vectoriel expert en dessin pédagogique franco-belge.',
      sourceLine,
      'Style : ' + styleNote,
      '',
      'PLAN DES ÉTAPES :',
      stepsDesc,
      '',
      'RÈGLES TECHNIQUES STRICTES :',
      '1. Système de coordonnées UNIQUE pour tous les calques : viewBox="0 0 600 600".',
      '2. Centre le sujet en grand dans la zone x: 80..520, y: 70..530 en respectant fidèlement la silhouette, la pose, les proportions et les accessoires' + (hasRef ? ' visibles sur la photo.' : ' demandés.'),
      '3. Utilise UNIQUEMENT ces balises géométriques : <path>, <circle>, <ellipse>, <rect>, <line>, <polyline>, <polygon>.',
      '4. N’utilise JAMAIS de balises text, image, style, script, defs, ni d’attributs de couleur (stroke/fill). L’application applique automatiquement les couleurs et épaisseurs de chaque calque !',
      '5. Pour un tout petit élément plein (pupille, bouton rond, nez/truffe noire), ajoute simplement data-solid="true" sur la balise.',
      '6. Privilégie de belles courbes de Bézier (C, Q) fluides, continues et BIEN CONNECTÉES entre elles (jamais d’éléments flottants ou déconnectés !).',
      '7. Alignement pixel-parfait entre les calques :',
      '   - Calque 1 (construction) : UNIQUEMENT les formes géométriques de base (cercles, ovales, rectangles arrondis) et les axes de symétrie.',
      '   - Calque 2 (silhouette) : OBLIGATOIREMENT le contour extérieur COMPLET ET FERMÉ de TOUT le sujet (tête + oreilles/cornes + corps + membres + queue/accessoires majeurs). Ne laisse JAMAIS la tête ou le corps uniquement dans le Calque 1 (car le Calque 1 est effacé à l’étape finale !).',
      '   - Calques 3 à ' + Math.max(2, plan.steps.length - 1) + ' : UNIQUEMENT les nouveaux traits intérieurs demandés à cette étape, exactement ancrés sur le blueprint.',
      '   - Calque ' + plan.steps.length + ' (final) : finitions légères optionnelles (ou chaîne vide "" si tout est déjà tracé).',
      '',
      'Réponds UNIQUEMENT en JSON valide (sans texte avant ni après), en définissant d’abord un "blueprint" partagé pour garantir que toutes les parties se touchent proprement :',
      '{',
      '  "blueprint": { "head": "cx,cy,r", "body": "cx,cy,rx,ry", "earsOrTop": "...", "limbsOrTail": "..." },',
      '  "layers": [',
      '    { "stepNumber": 1, "svgElements": "<circle cx=\\"300\\" cy=\\"180\\" r=\\"60\\"/>..." }',
      '  ]',
      '}'
    ];

    if (Array.isArray(previousLayers) && previousLayers.length && extraNote && extraNote.trim()) {
      var prevSummary = previousLayers.map(function (l, i) {
        return 'Calque ' + (i + 1) + ' : ' + String(l || '').slice(0, 600);
      }).join('\n');
      lines.push('');
      lines.push('CALQUES PRÉCÉDENTS (à ajuster en gardant la cohérence des positions) :\n' + prevSummary);
    }

    if (extraNote && extraNote.trim()) {
      lines.push('');
      lines.push('AJUSTEMENT DEMANDÉ PAR L’UTILISATEUR : ' + extraNote.trim());
    }
    return lines.join('\n');
  }

  async function generateVectorDrawingSteps(opts) {
    var provider = opts.provider === 'openai' ? 'openai' : 'gemini';
    var apiKey = sanitizeApiKey(opts.apiKey, provider);
    var visionModel = (opts.visionModel || PROVIDERS[provider].defaultVisionModel).trim();
    var plan = opts.plan;
    var highlightColor = opts.highlightColor || 'red';
    var difficulty = opts.difficulty || 'beginner';
    var onStatus = typeof opts.onStatus === 'function' ? opts.onStatus : function () {};
    var retryDelayMs = typeof opts.retryDelayMs === 'number' ? opts.retryDelayMs : 1200;
    var hasRef = Boolean(opts.originalImage && opts.originalImage.base64);

    if (!plan || !Array.isArray(plan.steps) || !plan.steps.length) {
      throw new Error('Plan de dessin manquant pour générer les calques vectoriels.');
    }

    var prompt = buildVectorLayersPrompt(
      plan,
      difficulty,
      opts.extraNote || '',
      opts.textPrompt || '',
      hasRef,
      opts.previousLayers || null
    );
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
          var gReqParts = [{ text: prompt }];
          if (hasRef) {
            gReqParts.push({
              inline_data: {
                mime_type: opts.originalImage.mimeType || 'image/jpeg',
                data: opts.originalImage.base64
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
                contents: [{ parts: gReqParts }],
                generationConfig: {
                  responseMimeType: 'application/json'
                }
              })
            },
            provider
          );
          data = await safeJson(res);
          if (!res.ok) {
            lastErr = new Error(formatApiError(provider, res.status, data, 'Échec du dessin vectoriel IA'));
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
          var oMsgContent = hasRef
            ? [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: {
                    url: 'data:' + (opts.originalImage.mimeType || 'image/jpeg') + ';base64,' + opts.originalImage.base64
                  }
                }
              ]
            : prompt;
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
                messages: [{ role: 'user', content: oMsgContent }]
              })
            },
            provider
          );
          data = await safeJson(res);
          if (!res.ok) {
            throw new Error(formatApiError(provider, res.status, data, 'Échec du dessin vectoriel IA'));
          }
          var choice = data && data.choices && data.choices[0] && data.choices[0].message;
          textOutput = (choice && choice.content) || '';
        }

        var parsed = extractJsonFromText(textOutput);
        var rawLayers = parsed && Array.isArray(parsed.layers) ? parsed.layers : null;
        if (!rawLayers || !rawLayers.length) {
          throw new Error('L’IA n’a pas retourné de calques SVG exploitables.');
        }

        var totalSteps = plan.steps.length;
        var orderedLayers = [];
        for (var i = 0; i < totalSteps; i++) {
          var matchLayer = rawLayers.find(function (l) { return Number(l.stepNumber) === i + 1; }) || rawLayers[i];
          orderedLayers.push(matchLayer ? String(matchLayer.svgElements || '') : '');
        }

        var stepImages = [];
        for (var j = 0; j < totalSteps; j++) {
          stepImages.push({
            dataUrl: composeVectorStepSvg(orderedLayers, j, totalSteps, highlightColor),
            mimeType: 'image/svg+xml',
            base64: null
          });
        }

        return {
          modelUsed: model,
          rawLayers: orderedLayers,
          stepImages: stepImages
        };
      }
    }

    throw lastErr || new Error('Échec de la génération du dessin vectoriel IA.');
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
    isFreeTierImageQuotaError: isFreeTierImageQuotaError,
    sanitizeSvgFragment: sanitizeSvgFragment,
    composeVectorStepSvg: composeVectorStepSvg,
    extractGeminiImage: extractGeminiImage,
    extractOpenAIImage: extractOpenAIImage,
    buildPlanPrompt: buildPlanPrompt,
    buildStepImagePrompt: buildStepImagePrompt,
    normalizePlan: normalizePlan,
    testApiConnection: testApiConnection,
    planDrawingSteps: planDrawingSteps,
    generateStepImage: generateStepImage,
    generateVectorDrawingSteps: generateVectorDrawingSteps
  };

  root.CroquisAI = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
