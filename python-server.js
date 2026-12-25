/* Atelier Croquis — Client du serveur Python (SAM 2 Hiera Tiny + LineArt ONNX) */
(function (root) {
  'use strict';

  function normalizeServerUrl(rawUrl) {
    var s = String(rawUrl || '').trim();
    if (!s) {
      throw new Error('Veuillez saisir l’URL de votre serveur Python (ex. https://votre-nom-atelier-croquis.hf.space).');
    }
    if (!/^https?:\/\//i.test(s)) {
      throw new Error('L’URL du serveur Python doit commencer par https:// ou http://.');
    }
    var parsed;
    try {
      parsed = new URL(s);
    } catch (_e) {
      throw new Error('URL du serveur Python invalide.');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Seuls les protocoles https:// et http:// sont acceptés.');
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  }

  function mapNetworkError(err, serverUrl) {
    if (err && err.name === 'AbortError') return err;
    var msg = (err && err.message) ? String(err.message) : '';
    if (
      msg.indexOf('Failed to fetch') !== -1 ||
      msg.indexOf('NetworkError') !== -1 ||
      msg.indexOf('Load failed') !== -1
    ) {
      return new Error(
        'Serveur Python inaccessible (' + serverUrl + '). Vérifiez que l’URL est exacte, que le Space Hugging Face est démarré (réveil ~30 à 60 s après inactivité) et qu’il autorise CORS.'
      );
    }
    return err instanceof Error ? err : new Error(msg || 'Erreur réseau vers le serveur Python.');
  }

  async function readJsonSafe(resp) {
    var text = '';
    try {
      text = await resp.text();
    } catch (_e) {
      return null;
    }
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (_e) {
      return { raw: text };
    }
  }

  async function testServerConnection(serverUrl, signal) {
    var base;
    try {
      base = normalizeServerUrl(serverUrl);
    } catch (err) {
      return { ok: false, message: err.message };
    }

    try {
      var resp = await fetch(base + '/health', {
        method: 'GET',
        signal: signal
      });
      var data = await readJsonSafe(resp);
      if (!resp.ok || !data || data.ok === false) {
        var detail = (data && (data.detail || data.message)) || ('HTTP ' + resp.status);
        return {
          ok: false,
          url: base,
          message: 'Le serveur a répondu avec une erreur : ' + detail
        };
      }
      var ready = Boolean(data.models_ready);
      var msg = ready
        ? 'Serveur Python connecté ! Modèles SAM 2 et LineArt prêts.'
        : 'Serveur connecté, téléchargement des modèles en cours (~30 s)… Réessayez bientôt.';
      if (data.models_error) {
        msg = 'Serveur connecté, mais erreur de chargement des modèles : ' + data.models_error;
        return { ok: false, url: base, modelsReady: false, message: msg };
      }
      return {
        ok: true,
        url: base,
        modelsReady: ready,
        models: Array.isArray(data.models) ? data.models : [],
        message: msg
      };
    } catch (err) {
      var mapped = mapNetworkError(err, base);
      return { ok: false, url: base, message: mapped.message };
    }
  }

  async function previewMask(opts) {
    var base = normalizeServerUrl(opts && opts.serverUrl);
    var payload = {
      image_base64: String((opts && opts.imageDataUrl) || ''),
      positive_points: Array.isArray(opts && opts.positivePoints) ? opts.positivePoints : [],
      negative_points: Array.isArray(opts && opts.negativePoints) ? opts.negativePoints : []
    };
    if (!payload.image_base64) {
      throw new Error('Aucune image fournie pour l’aperçu du masque.');
    }

    var resp;
    try {
      resp = await fetch(base + '/api/preview-mask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: opts && opts.signal
      });
    } catch (err) {
      throw mapNetworkError(err, base);
    }

    var data = await readJsonSafe(resp);
    if (!resp.ok || !data || data.ok === false) {
      var detail = (data && data.detail) || ('Erreur HTTP ' + resp.status + ' du serveur Python.');
      throw new Error(detail);
    }
    if (!data.preview_overlay_data_url) {
      throw new Error('Réponse incomplète du serveur Python (aperçu manquant).');
    }
    return {
      previewUrl: data.preview_overlay_data_url,
      maskAreaPct: Number(data.mask_area_pct) || 0,
      iou: Number(data.iou) || 0,
      cachedEmbedding: Boolean(data.cached_embedding),
      elapsedMs: Number(data.elapsed_ms) || 0
    };
  }

  async function generateSteps(opts) {
    var base = normalizeServerUrl(opts && opts.serverUrl);
    var payload = {
      image_base64: String((opts && opts.imageDataUrl) || ''),
      positive_points: Array.isArray(opts && opts.positivePoints) ? opts.positivePoints : [],
      negative_points: Array.isArray(opts && opts.negativePoints) ? opts.negativePoints : [],
      num_steps: Number((opts && opts.numSteps) || 5),
      highlight_color: (opts && opts.highlightColor) === 'blue' ? 'blue' : 'red',
      difficulty: (opts && opts.difficulty) === 'intermediate' ? 'intermediate' : 'beginner',
      subject_focus: String((opts && opts.subjectFocus) || '')
    };
    if (!payload.image_base64) {
      throw new Error('Aucune photo à traiter pour le serveur Python.');
    }

    var resp;
    try {
      resp = await fetch(base + '/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: opts && opts.signal
      });
    } catch (err) {
      throw mapNetworkError(err, base);
    }

    var data = await readJsonSafe(resp);
    if (!resp.ok || !data || data.ok === false) {
      var detail = (data && data.detail) || ('Erreur HTTP ' + resp.status + ' du serveur Python.');
      throw new Error(detail);
    }
    if (!Array.isArray(data.steps) || !data.steps.length) {
      throw new Error('Le serveur Python n’a renvoyé aucune étape.');
    }
    return data;
  }

  var api = {
    normalizeServerUrl: normalizeServerUrl,
    testServerConnection: testServerConnection,
    previewMask: previewMask,
    generateSteps: generateSteps
  };

  root.CroquisPythonServer = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
