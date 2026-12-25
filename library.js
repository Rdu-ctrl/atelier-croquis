/* Atelier Croquis — Bibliothèque / Historique local (IndexedDB + fallback) */
(function (root) {
  'use strict';

  var DB_NAME = 'atelier_croquis_library_v1';
  var DB_VERSION = 1;
  var STORE_NAME = 'tutorials';
  var FALLBACK_KEY = 'atelier_croquis_library_fallback_v1';
  var MAX_ITEMS = 50;

  var dbPromise = null;
  var useFallback = false;
  var memoryItems = [];

  function cloneValue(val) {
    try {
      return JSON.parse(JSON.stringify(val));
    } catch (_e) {
      return val;
    }
  }

  function hasIndexedDB() {
    try {
      return Boolean(root && root.indexedDB && typeof root.indexedDB.open === 'function');
    } catch (_e) {
      return false;
    }
  }

  function openDB() {
    if (useFallback) return Promise.resolve(null);
    if (!hasIndexedDB()) {
      useFallback = true;
      return Promise.resolve(null);
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise(function (resolve) {
      var settled = false;
      function failToFallback() {
        if (settled) return;
        settled = true;
        useFallback = true;
        resolve(null);
      }

      try {
        var req = root.indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            var store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
            store.createIndex('updatedAt', 'updatedAt', { unique: false });
          }
        };
        req.onsuccess = function (e) {
          if (settled) return;
          settled = true;
          var db = e.target.result;
          db.onversionchange = function () {
            try { db.close(); } catch (_err) {}
            dbPromise = null;
          };
          resolve(db);
        };
        req.onerror = failToFallback;
        req.onblocked = failToFallback;
      } catch (_e) {
        failToFallback();
      }
    });

    return dbPromise;
  }

  function readFallback() {
    try {
      if (root && root.localStorage) {
        var raw = root.localStorage.getItem(FALLBACK_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            memoryItems = parsed;
            return parsed.slice();
          }
        }
      }
    } catch (_e) {
      // Fallback en mémoire
    }
    return memoryItems.slice();
  }

  function writeFallback(items) {
    var list = (Array.isArray(items) ? items : []).slice();
    list.sort(function (a, b) {
      return (Number(b.updatedAt) || 0) - (Number(a.updatedAt) || 0);
    });
    if (list.length > MAX_ITEMS) {
      list = list.slice(0, MAX_ITEMS);
    }
    memoryItems = list.slice();

    try {
      if (root && root.localStorage) {
        var working = list.slice();
        while (working.length >= 0) {
          try {
            root.localStorage.setItem(FALLBACK_KEY, JSON.stringify(working));
            memoryItems = working;
            break;
          } catch (err) {
            var isQuota =
              err &&
              (err.name === 'QuotaExceededError' ||
                err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
                err.code === 22 ||
                err.code === 1014);
            if (!isQuota || working.length === 0) break;
            working.pop();
          }
        }
      }
    } catch (_e) {
      // Garde uniquement memoryItems
    }
    return list;
  }

  function sortByUpdatedDesc(items) {
    return (Array.isArray(items) ? items : []).slice().sort(function (a, b) {
      return (Number(b && b.updatedAt) || 0) - (Number(a && a.updatedAt) || 0);
    });
  }

  function serializeTutorial(tutorial, chatHistory) {
    if (!tutorial || typeof tutorial !== 'object') {
      throw new Error('Tutoriel invalide pour la sauvegarde.');
    }
    var now = Date.now();
    var stepsSrc = Array.isArray(tutorial.steps) ? tutorial.steps : [];
    var steps = stepsSrc.map(function (s, idx) {
      return {
        stepNumber: Number(s && s.stepNumber) || idx + 1,
        phase: (s && s.phase) || 'structure',
        title: String((s && s.title) || 'Étape ' + (idx + 1)),
        instruction: String((s && s.instruction) || ''),
        newElements: Array.isArray(s && s.newElements) ? s.newElements.map(String) : [],
        tip: String((s && s.tip) || ''),
        visualPrompt: String((s && s.visualPrompt) || ''),
        imageUrl: (s && s.imageUrl) || null,
        imageMimeType: (s && s.imageMimeType) || null
      };
    });

    var lastWithImage = '';
    for (var i = steps.length - 1; i >= 0; i--) {
      if (steps[i].imageUrl) {
        lastWithImage = steps[i].imageUrl;
        break;
      }
    }

    var fromChat = Boolean(tutorial.fromChat);
    var history = null;
    if (fromChat && Array.isArray(chatHistory) && chatHistory.length) {
      history = chatHistory.slice(-12).map(function (m) {
        return {
          role: m && m.role === 'user' ? 'user' : 'assistant',
          text: String((m && m.text) || '')
        };
      });
    }

    return {
      id: String(tutorial.id || ('ai_' + now)),
      subject: String(tutorial.subject || 'Mon dessin'),
      subjectCategory: String(tutorial.subjectCategory || 'Dessin'),
      proportionTip: String(tutorial.proportionTip || ''),
      fromChat: fromChat,
      renderMode: tutorial.renderMode === 'image'
        ? 'image'
        : (tutorial.renderMode === 'photo-sketch'
          ? 'photo-sketch'
          : (tutorial.renderMode === 'python-server' ? 'python-server' : 'vector')),
      subjectFocus: String(tutorial.subjectFocus || ''),
      photoPlan: tutorial.photoPlan ? cloneValue(tutorial.photoPlan) : null,
      highlightColor: tutorial.highlightColor === 'blue' ? 'blue' : 'red',
      difficulty: tutorial.difficulty === 'intermediate' ? 'intermediate' : 'beginner',
      provider: String(tutorial.provider || 'gemini'),
      visionModel: String(tutorial.visionModel || ''),
      imageModel: String(tutorial.imageModel || ''),
      referenceImage: String(tutorial.referenceImage || lastWithImage || ''),
      thumbnail: String(lastWithImage || tutorial.referenceImage || ''),
      rawLayers: Array.isArray(tutorial.rawLayers) ? tutorial.rawLayers.map(function (l) { return String(l || ''); }) : null,
      chatHistory: history,
      steps: steps,
      createdAt: Number(tutorial.createdAt) || now,
      updatedAt: now
    };
  }

  function hydrateTutorial(record, dataUrlToPartsFn) {
    if (!record || typeof record !== 'object') return null;
    var parseDataUrl = typeof dataUrlToPartsFn === 'function' ? dataUrlToPartsFn : null;
    var fromChat = Boolean(record.fromChat);
    var renderMode = record.renderMode === 'image'
      ? 'image'
      : (record.renderMode === 'photo-sketch'
        ? 'photo-sketch'
        : (record.renderMode === 'python-server' ? 'python-server' : 'vector'));
    var refUrl = String(record.referenceImage || record.thumbnail || '');

    var originalImage = null;
    if (!fromChat && refUrl && refUrl.indexOf('data:image/') === 0 && parseDataUrl) {
      try {
        var refParts = parseDataUrl(refUrl);
        if (refParts && refParts.base64) {
          originalImage = {
            dataUrl: refUrl,
            base64: refParts.base64,
            mimeType: refParts.mimeType || 'image/jpeg'
          };
        }
      } catch (_e) {
        originalImage = null;
      }
    }

    var steps = (Array.isArray(record.steps) ? record.steps : []).map(function (s, idx) {
      var imgUrl = (s && s.imageUrl) || null;
      var imgBase64 = null;
      var imgMime = (s && s.imageMimeType) || (renderMode === 'vector' ? 'image/svg+xml' : 'image/png');
      if (
        renderMode === 'image' &&
        imgUrl &&
        imgUrl.indexOf('data:image/') === 0 &&
        imgUrl.indexOf('data:image/svg+xml') !== 0 &&
        parseDataUrl
      ) {
        try {
          var parts = parseDataUrl(imgUrl);
          if (parts && parts.base64) {
            imgBase64 = parts.base64;
            imgMime = parts.mimeType || imgMime;
          }
        } catch (_e) {
          imgBase64 = null;
        }
      }
      return {
        stepNumber: Number(s && s.stepNumber) || idx + 1,
        phase: (s && s.phase) || 'structure',
        title: String((s && s.title) || 'Étape ' + (idx + 1)),
        instruction: String((s && s.instruction) || ''),
        newElements: Array.isArray(s && s.newElements) ? s.newElements.map(String) : [],
        tip: String((s && s.tip) || ''),
        visualPrompt: String((s && s.visualPrompt) || ''),
        imageUrl: imgUrl,
        imageBase64: imgBase64,
        imageMimeType: imgMime,
        loading: false
      };
    });

    return {
      id: String(record.id),
      isDemo: false,
      savedInLibrary: true,
      fromChat: fromChat,
      renderMode: renderMode,
      subjectFocus: String(record.subjectFocus || ''),
      photoPlan: record.photoPlan ? cloneValue(record.photoPlan) : null,
      subject: String(record.subject || 'Mon dessin'),
      subjectCategory: String(record.subjectCategory || 'Dessin'),
      proportionTip: String(record.proportionTip || ''),
      referenceImage: refUrl,
      originalImage: originalImage,
      highlightColor: record.highlightColor === 'blue' ? 'blue' : 'red',
      difficulty: record.difficulty === 'intermediate' ? 'intermediate' : 'beginner',
      provider: String(record.provider || 'gemini'),
      visionModel: String(record.visionModel || ''),
      imageModel: String(record.imageModel || ''),
      rawLayers: Array.isArray(record.rawLayers) ? record.rawLayers.slice() : null,
      chatHistory: Array.isArray(record.chatHistory) ? cloneValue(record.chatHistory) : null,
      createdAt: Number(record.createdAt) || Date.now(),
      updatedAt: Number(record.updatedAt) || Date.now(),
      steps: steps
    };
  }

  function list() {
    return openDB().then(function (db) {
      if (!db) return sortByUpdatedDesc(readFallback());
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var store = tx.objectStore(STORE_NAME);
          var req = store.getAll();
          req.onsuccess = function () {
            resolve(sortByUpdatedDesc(req.result || []));
          };
          req.onerror = function () {
            resolve(sortByUpdatedDesc(readFallback()));
          };
        } catch (_e) {
          resolve(sortByUpdatedDesc(readFallback()));
        }
      });
    });
  }

  function get(id) {
    var key = String(id || '');
    if (!key) return Promise.resolve(null);
    return openDB().then(function (db) {
      if (!db) {
        var found = readFallback().find(function (item) { return item && item.id === key; });
        return found || null;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (_e) {
          resolve(null);
        }
      });
    });
  }

  function pruneDbIfNeeded(db) {
    return new Promise(function (resolve) {
      try {
        var tx = db.transaction(STORE_NAME, 'readwrite');
        var store = tx.objectStore(STORE_NAME);
        var req = store.getAll();
        req.onsuccess = function () {
          var sorted = sortByUpdatedDesc(req.result || []);
          if (sorted.length > MAX_ITEMS) {
            sorted.slice(MAX_ITEMS).forEach(function (oldItem) {
              if (oldItem && oldItem.id) store.delete(oldItem.id);
            });
          }
          resolve();
        };
        req.onerror = function () { resolve(); };
      } catch (_e) {
        resolve();
      }
    });
  }

  function save(record) {
    if (!record || !record.id) {
      return Promise.reject(new Error('Enregistrement invalide.'));
    }
    var clean = cloneValue(record);
    clean.updatedAt = Number(clean.updatedAt) || Date.now();
    clean.createdAt = Number(clean.createdAt) || clean.updatedAt;

    return openDB().then(function (db) {
      if (!db) {
        var items = readFallback().filter(function (it) { return it && it.id !== clean.id; });
        items.unshift(clean);
        writeFallback(items);
        return clean;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(clean);
          tx.oncomplete = function () {
            pruneDbIfNeeded(db).then(function () { resolve(clean); });
          };
          tx.onerror = function () {
            var items = readFallback().filter(function (it) { return it && it.id !== clean.id; });
            items.unshift(clean);
            writeFallback(items);
            resolve(clean);
          };
        } catch (_e) {
          var items = readFallback().filter(function (it) { return it && it.id !== clean.id; });
          items.unshift(clean);
          writeFallback(items);
          resolve(clean);
        }
      });
    });
  }

  function remove(id) {
    var key = String(id || '');
    if (!key) return Promise.resolve();
    return openDB().then(function (db) {
      if (!db) {
        var items = readFallback().filter(function (it) { return it && it.id !== key; });
        writeFallback(items);
        return;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).delete(key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () {
            var items = readFallback().filter(function (it) { return it && it.id !== key; });
            writeFallback(items);
            resolve();
          };
        } catch (_e) {
          resolve();
        }
      });
    });
  }

  function clear() {
    return openDB().then(function (db) {
      if (!db) {
        writeFallback([]);
        return;
      }
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () {
            writeFallback([]);
            resolve();
          };
          tx.onerror = function () {
            writeFallback([]);
            resolve();
          };
        } catch (_e) {
          writeFallback([]);
          resolve();
        }
      });
    });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatDate(ts) {
    var d = new Date(Number(ts) || Date.now());
    var now = new Date();
    var startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var startTarget = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var diffDays = Math.round((startToday - startTarget) / 86400000);
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    if (diffDays === 0) return 'Aujourd’hui, ' + hm;
    if (diffDays === 1) return 'Hier, ' + hm;
    var months = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
    return d.getDate() + ' ' + months[d.getMonth()];
  }

  var api = {
    DB_NAME: DB_NAME,
    STORE_NAME: STORE_NAME,
    FALLBACK_KEY: FALLBACK_KEY,
    MAX_ITEMS: MAX_ITEMS,
    serializeTutorial: serializeTutorial,
    hydrateTutorial: hydrateTutorial,
    list: list,
    get: get,
    save: save,
    remove: remove,
    clear: clear,
    formatDate: formatDate
  };

  root.CroquisLibrary = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
