/* Atelier Croquis — Logique principale de l'interface */
(function () {
  'use strict';

  var STORAGE_KEY = 'atelier_croquis_settings_v1';

  var PHASE_LABELS = {
    construction: 'Construction',
    silhouette: 'Silhouette',
    structure: 'Structure',
    details: 'Détails',
    final: 'Encrage final'
  };

  function defaultSettings() {
    return {
      provider: 'gemini',
      keys: { gemini: '', openai: '' },
      visionModels: {
        gemini: window.CroquisAI.PROVIDERS.gemini.defaultVisionModel,
        openai: window.CroquisAI.PROVIDERS.openai.defaultVisionModel
      },
      imageModels: {
        gemini: window.CroquisAI.PROVIDERS.gemini.defaultImageModel,
        openai: window.CroquisAI.PROVIDERS.openai.defaultImageModel
      },
      renderMode: 'vector', // 'vector' | 'python' | 'image'
      pythonServerUrl: '',
      numSteps: 5,
      difficulty: 'beginner',
      highlightColor: 'red'
    };
  }

  function loadSettings() {
    var base = defaultSettings();
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      return {
        provider: saved.provider === 'openai' ? 'openai' : 'gemini',
        keys: {
          gemini: (saved.keys && saved.keys.gemini) || '',
          openai: (saved.keys && saved.keys.openai) || ''
        },
        visionModels: {
          gemini: (saved.visionModels && saved.visionModels.gemini) || base.visionModels.gemini,
          openai: (saved.visionModels && saved.visionModels.openai) || base.visionModels.openai
        },
        imageModels: {
          gemini: (saved.imageModels && saved.imageModels.gemini) || base.imageModels.gemini,
          openai: (saved.imageModels && saved.imageModels.openai) || base.imageModels.openai
        },
        renderMode: saved.renderMode === 'image' ? 'image' : (saved.renderMode === 'python' ? 'python' : 'vector'),
        pythonServerUrl: String(saved.pythonServerUrl || '').trim(),
        numSteps: [4, 5, 6, 8].indexOf(Number(saved.numSteps)) !== -1 ? Number(saved.numSteps) : 5,
        difficulty: saved.difficulty === 'intermediate' ? 'intermediate' : 'beginner',
        highlightColor: saved.highlightColor === 'blue' ? 'blue' : 'red'
      };
    } catch (_e) {
      return base;
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.settings));
    } catch (_e) {
      // Stockage indisponible
    }
  }

  /* ==================== État global ==================== */
  var state = {
    settings: loadSettings(),
    uploadedImage: null, // { dataUrl, base64, mimeType, width, height, name }
    tutorial: null, // { id, isDemo, subject, subjectCategory, proportionTip, referenceImage, highlightColor, steps }
    currentStepIndex: 0,
    viewMode: 'step', // 'step' | 'sheet'
    gridEnabled: false,
    gridSize: 3,
    overlayEnabled: false,
    overlayOpacity: 35,
    isGenerating: false,
    abortController: null,
    modalProvider: 'gemini',
    sourceTab: 'photo', // 'photo' | 'chat'
    chatHistory: [], // [{ role: 'user' | 'assistant', text: string }]
    fullscreenOpen: false,
    fsZoom: 1,
    libraryItems: [],
    libraryFilter: 'all', // 'all' | 'photo' | 'chat'
    libraryQuery: '',
    clearLibraryArmed: false,
    rawUploadedImage: null, // { dataUrl, width, height, name }
    cropRect: { x: 0, y: 0, w: 1, h: 1 },
    cropDrag: null,
    maskPoints: { pos: [], neg: [] },
    maskHistory: [], // [{ kind: 'pos' | 'neg', idx: number }]
    maskMode: 'pos', // 'pos' | 'neg'
    maskPreviewUrl: null,
    maskPreviewController: null,
    maskPreviewTimer: null
  };

  /* ==================== Références DOM ==================== */
  var el = {
    openLibraryBtn: document.getElementById('open-library-btn'),
    libraryCountBadge: document.getElementById('library-count-badge'),
    openApiBtn: document.getElementById('open-api-btn'),
    apiDot: document.getElementById('api-dot'),
    apiBtnLabel: document.getElementById('api-btn-label'),

    sidebarLibraryCount: document.getElementById('sidebar-library-count'),
    sidebarLibraryAllBtn: document.getElementById('sidebar-library-all-btn'),
    sidebarLibraryList: document.getElementById('sidebar-library-list'),

    libraryModal: document.getElementById('library-modal'),
    closeLibraryBtn: document.getElementById('close-library-btn'),
    librarySearch: document.getElementById('library-search'),
    libraryFilterGroup: document.getElementById('library-filter-group'),
    libraryGrid: document.getElementById('library-grid'),
    libraryEmpty: document.getElementById('library-empty'),
    libraryFooterCount: document.getElementById('library-footer-count'),
    clearLibraryBtn: document.getElementById('clear-library-btn'),

    cropModal: document.getElementById('crop-modal'),
    closeCropBtn: document.getElementById('close-crop-btn'),
    cropStage: document.getElementById('crop-stage'),
    cropImg: document.getElementById('crop-img'),
    cropBox: document.getElementById('crop-box'),
    cropResetBtn: document.getElementById('crop-reset-btn'),
    cropCancelBtn: document.getElementById('crop-cancel-btn'),
    cropApplyBtn: document.getElementById('crop-apply-btn'),

    sourceModeGroup: document.getElementById('source-mode-group'),
    sourceTabPhoto: document.getElementById('source-tab-photo'),
    sourceTabChat: document.getElementById('source-tab-chat'),
    sourcePhotoPane: document.getElementById('source-photo-pane'),
    sourceChatPane: document.getElementById('source-chat-pane'),

    photoFocusInput: document.getElementById('photo-focus-input'),
    cropPhotoBtn: document.getElementById('crop-photo-btn'),
    selectSubjectBtn: document.getElementById('select-subject-btn'),
    renderModeHint: document.getElementById('render-mode-hint'),

    chatResetBtn: document.getElementById('chat-reset-btn'),
    chatMessages: document.getElementById('chat-messages'),
    chatForm: document.getElementById('chat-form'),
    chatInput: document.getElementById('chat-input'),
    chatSendBtn: document.getElementById('chat-send-btn'),

    dropZone: document.getElementById('drop-zone'),
    pickFileBtn: document.getElementById('pick-file-btn'),
    pickCameraBtn: document.getElementById('pick-camera-btn'),
    fileInput: document.getElementById('file-input'),
    cameraInput: document.getElementById('camera-input'),
    photoPreview: document.getElementById('photo-preview'),
    photoPreviewImg: document.getElementById('photo-preview-img'),
    photoPreviewName: document.getElementById('photo-preview-name'),
    photoPreviewDims: document.getElementById('photo-preview-dims'),
    changePhotoBtn: document.getElementById('change-photo-btn'),
    clearPhotoBtn: document.getElementById('clear-photo-btn'),

    renderModeGroup: document.getElementById('render-mode-group'),
    stepsCountGroup: document.getElementById('steps-count-group'),
    difficultyGroup: document.getElementById('difficulty-group'),
    highlightGroup: document.getElementById('highlight-group'),

    apiCallout: document.getElementById('api-callout'),
    apiCalloutText: document.getElementById('api-callout-text'),
    calloutApiBtn: document.getElementById('callout-api-btn'),
    generateBtn: document.getElementById('generate-btn'),
    cancelBtn: document.getElementById('cancel-btn'),
    progressBox: document.getElementById('progress-box'),
    progressTitle: document.getElementById('progress-title'),
    progressPercent: document.getElementById('progress-percent'),
    progressFill: document.getElementById('progress-fill'),
    progressDetail: document.getElementById('progress-detail'),
    statusBanner: document.getElementById('status-banner'),

    demoList: document.getElementById('demo-list'),

    studioSection: document.querySelector('.studio'),
    subjectTitle: document.getElementById('subject-title'),
    modeTag: document.getElementById('mode-tag'),
    proportionTip: document.getElementById('proportion-tip'),
    tabStep: document.getElementById('tab-step'),
    tabSheet: document.getElementById('tab-sheet'),
    downloadStepBtn: document.getElementById('download-step-btn'),
    exportSheetBtn: document.getElementById('export-sheet-btn'),
    printBtn: document.getElementById('print-btn'),

    stepStrip: document.getElementById('step-strip'),
    stepView: document.getElementById('step-view'),
    sheetView: document.getElementById('sheet-view'),
    sheetGrid: document.getElementById('sheet-grid'),

    toggleGridBtn: document.getElementById('toggle-grid-btn'),
    gridSizeSelect: document.getElementById('grid-size-select'),
    toggleOverlayBtn: document.getElementById('toggle-overlay-btn'),
    overlayOpacityWrap: document.getElementById('overlay-opacity-wrap'),
    overlayOpacity: document.getElementById('overlay-opacity'),
    overlayOpacityVal: document.getElementById('overlay-opacity-val'),
    stepPhaseInline: document.getElementById('step-phase-inline'),
    openFullscreenBtn: document.getElementById('open-fullscreen-btn'),

    sketchStage: document.getElementById('sketch-stage'),
    stageImg: document.getElementById('stage-img'),
    overlayImg: document.getElementById('overlay-img'),
    gridOverlay: document.getElementById('grid-overlay'),
    stageLoader: document.getElementById('stage-loader'),
    stageLoaderText: document.getElementById('stage-loader-text'),
    prevStepBtn: document.getElementById('prev-step-btn'),
    nextStepBtn: document.getElementById('next-step-btn'),
    stepCounter: document.getElementById('step-counter'),
    legendRow: document.getElementById('legend-row'),

    stepPhaseBadge: document.getElementById('step-phase-badge'),
    stepHeading: document.getElementById('step-heading'),
    stepInstruction: document.getElementById('step-instruction'),
    elementsBox: document.getElementById('elements-box'),
    elementTags: document.getElementById('element-tags'),
    tipBox: document.getElementById('tip-box'),
    stepTip: document.getElementById('step-tip'),
    regenBox: document.getElementById('regen-box'),
    regenNote: document.getElementById('regen-note'),
    regenStepBtn: document.getElementById('regen-step-btn'),
    refMiniImg: document.getElementById('ref-mini-img'),

    apiModal: document.getElementById('api-modal'),
    closeApiBtn: document.getElementById('close-api-btn'),
    apiProviderName: document.getElementById('api-provider-name'),
    apiKeyInput: document.getElementById('api-key-input'),
    toggleKeyVisBtn: document.getElementById('toggle-key-vis-btn'),
    apiEndpointHint: document.getElementById('api-endpoint-hint'),
    apiKeyLink: document.getElementById('api-key-link'),
    visionModelSelect: document.getElementById('vision-model-select'),
    visionCustomWrap: document.getElementById('vision-custom-wrap'),
    visionModelCustom: document.getElementById('vision-model-custom'),
    imageModelSelect: document.getElementById('image-model-select'),
    imageCustomWrap: document.getElementById('image-custom-wrap'),
    imageModelCustom: document.getElementById('image-model-custom'),
    apiTestStatus: document.getElementById('api-test-status'),
    pythonServerUrl: document.getElementById('python-server-url'),
    pythonServerBadge: document.getElementById('python-server-badge'),
    testPythonServerBtn: document.getElementById('test-python-server-btn'),
    pythonServerStatus: document.getElementById('python-server-status'),
    clearApiBtn: document.getElementById('clear-api-btn'),
    testApiBtn: document.getElementById('test-api-btn'),
    saveApiBtn: document.getElementById('save-api-btn'),

    maskModal: document.getElementById('mask-modal'),
    closeMaskBtn: document.getElementById('close-mask-btn'),
    maskModePos: document.getElementById('mask-mode-pos'),
    maskModeNeg: document.getElementById('mask-mode-neg'),
    maskUndoBtn: document.getElementById('mask-undo-btn'),
    maskClearBtn: document.getElementById('mask-clear-btn'),
    maskPreviewBtn: document.getElementById('mask-preview-btn'),
    maskStage: document.getElementById('mask-stage'),
    maskImg: document.getElementById('mask-img'),
    maskPins: document.getElementById('mask-pins'),
    maskLoading: document.getElementById('mask-loading'),
    maskStatus: document.getElementById('mask-status'),
    maskCancelBtn: document.getElementById('mask-cancel-btn'),
    maskApplyBtn: document.getElementById('mask-apply-btn'),

    fullscreenModal: document.getElementById('fullscreen-modal'),
    fsTitle: document.getElementById('fs-title'),
    fsStepBadge: document.getElementById('fs-step-badge'),
    fsGridBtn: document.getElementById('fs-grid-btn'),
    fsOverlayBtn: document.getElementById('fs-overlay-btn'),
    fsZoomBtn: document.getElementById('fs-zoom-btn'),
    closeFullscreenBtn: document.getElementById('close-fullscreen-btn'),
    fsStageWrap: document.getElementById('fs-stage-wrap'),
    fsStage: document.getElementById('fs-stage'),
    fsImg: document.getElementById('fs-img'),
    fsOverlayImg: document.getElementById('fs-overlay-img'),
    fsGridOverlay: document.getElementById('fs-grid-overlay'),
    fsLoader: document.getElementById('fs-loader'),
    fsPrevBtn: document.getElementById('fs-prev-btn'),
    fsNextBtn: document.getElementById('fs-next-btn'),
    fsInstruction: document.getElementById('fs-instruction'),

    toast: document.getElementById('toast')
  };

  /* ==================== Notifications & helpers ==================== */
  var toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.hidden = true;
    }, 2800);
  }

  function setStatus(target, kind, message) {
    if (!message) {
      target.hidden = true;
      target.textContent = '';
      target.className = 'status-banner';
      return;
    }
    target.hidden = false;
    target.textContent = message;
    target.className = 'status-banner is-' + kind;
  }

  function setProgress(percent, title, detail) {
    el.progressBox.hidden = false;
    var p = Math.max(0, Math.min(100, Math.round(percent)));
    el.progressFill.style.width = p + '%';
    el.progressPercent.textContent = p + ' %';
    if (title) el.progressTitle.textContent = title;
    el.progressDetail.textContent = detail || '';
  }

  function hideProgress() {
    el.progressBox.hidden = true;
    el.progressFill.style.width = '0%';
  }

  function getActiveApiKey() {
    return (state.settings.keys[state.settings.provider] || '').trim();
  }

  function hasPythonServer() {
    return Boolean((state.settings.pythonServerUrl || '').trim());
  }

  function updateApiBadge() {
    var providerMeta = window.CroquisAI.PROVIDERS[state.settings.provider];
    var hasKey = Boolean(getActiveApiKey());
    var hasPy = hasPythonServer();
    var ready = hasKey || hasPy;
    el.apiDot.classList.toggle('is-ready', ready);

    if (hasKey && hasPy) {
      el.apiBtnLabel.textContent = providerMeta.shortLabel + ' + Python';
    } else if (hasPy) {
      el.apiBtnLabel.textContent = 'Python prêt';
    } else if (hasKey) {
      el.apiBtnLabel.textContent = providerMeta.shortLabel + ' connecté';
    } else {
      el.apiBtnLabel.textContent = 'Configurer l’API';
    }

    var isPythonPhoto = state.sourceTab === 'photo' && state.settings.renderMode === 'python';
    if (isPythonPhoto) {
      el.apiCallout.hidden = hasPy;
      if (el.apiCalloutText) {
        el.apiCalloutText.textContent = 'URL du serveur Python requise pour le mode Python IA.';
      }
    } else {
      el.apiCallout.hidden = hasKey;
      if (el.apiCalloutText) {
        el.apiCalloutText.textContent = 'Clé API requise pour générer avec l’IA.';
      }
    }
  }

  function syncSettingsUI() {
    if (el.renderModeGroup) {
      Array.prototype.forEach.call(el.renderModeGroup.querySelectorAll('.seg-btn'), function (b) {
        b.classList.toggle('is-active', b.dataset.mode === state.settings.renderMode);
      });
    }
    Array.prototype.forEach.call(el.stepsCountGroup.querySelectorAll('.seg-btn'), function (b) {
      b.classList.toggle('is-active', Number(b.dataset.steps) === state.settings.numSteps);
    });
    Array.prototype.forEach.call(el.difficultyGroup.querySelectorAll('.seg-btn'), function (b) {
      b.classList.toggle('is-active', b.dataset.difficulty === state.settings.difficulty);
    });
    Array.prototype.forEach.call(el.highlightGroup.querySelectorAll('.swatch-btn'), function (b) {
      b.classList.toggle('is-active', b.dataset.color === state.settings.highlightColor);
    });
    updateRenderModeHint();
    updateApiBadge();
    updateSelectSubjectBtnLabel();
  }

  function updateRenderModeHint() {
    if (!el.renderModeHint) return;
    if (state.settings.renderMode === 'image') {
      el.renderModeHint.textContent = 'Image HD : dessin redessiné par l’IA à chaque étape (compte API payant requis).';
    } else if (state.settings.renderMode === 'python') {
      el.renderModeHint.textContent = state.sourceTab === 'chat'
        ? 'Chat IA : utilise les modèles d’atelier ou votre clé Gemini/OpenAI. Le serveur Python concerne l’onglet Photo.'
        : 'Python IA (SAM 2 + LineArt) : détourage précis par touches + / − et traits propres via votre serveur Hugging Face Spaces.';
    } else if (state.sourceTab === 'chat') {
      el.renderModeHint.textContent = 'Gratuit : modèles d’atelier prêts (renard, dragon, fusée, château, chat, gaulois) ou croquis IA pour tout autre sujet.';
    } else {
      el.renderModeHint.textContent = 'Gratuit : traits réels extraits dans le navigateur + guides géométriques alignés par Gemini.';
    }
  }

  /* ==================== Gestion des exemples démo ==================== */
  function renderDemoCards() {
    el.demoList.innerHTML = '';
    Object.keys(window.CROQUIS_DEMOS).forEach(function (id) {
      var demo = window.CROQUIS_DEMOS[id];
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'demo-card' + (state.tutorial && state.tutorial.id === demo.id && state.tutorial.isDemo ? ' is-active' : '');
      btn.setAttribute('data-demo-id', demo.id);

      var img = document.createElement('img');
      img.src = demo.referenceImage;
      img.alt = demo.shortTitle;

      var title = document.createElement('span');
      title.className = 'demo-card-title';
      title.textContent = demo.shortTitle;

      var sub = document.createElement('span');
      sub.className = 'demo-card-sub';
      sub.textContent = demo.steps.length + ' étapes';

      btn.appendChild(img);
      btn.appendChild(title);
      btn.appendChild(sub);
      btn.addEventListener('click', function () {
        if (state.isGenerating) return;
        loadDemo(demo.id);
      });
      el.demoList.appendChild(btn);
    });
  }

  function loadDemo(demoId) {
    var src = window.CROQUIS_DEMOS[demoId];
    if (!src) return;
    state.tutorial = {
      id: src.id,
      isDemo: true,
      subject: src.subject,
      subjectCategory: src.subjectCategory,
      proportionTip: src.proportionTip,
      referenceImage: src.referenceImage,
      highlightColor: src.highlightColor || 'red',
      steps: src.steps.map(function (s) {
        return Object.assign({}, s);
      })
    };
    state.currentStepIndex = 0;
    setStatus(el.statusBanner, '', '');
    renderAll();
  }

  /* ==================== Import de photo & Recadrage ==================== */
  function handleSelectedFile(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0) {
      setStatus(el.statusBanner, 'error', 'Veuillez sélectionner un fichier image valide (JPG, PNG ou WebP).');
      return;
    }
    setStatus(el.statusBanner, '', '');
    window.CroquisAI.prepareImageForApi(file, 1280)
      .then(function (rawInfo) {
        state.rawUploadedImage = {
          dataUrl: rawInfo.dataUrl,
          width: rawInfo.width,
          height: rawInfo.height,
          name: file.name || 'photo.jpg'
        };
        state.cropRect = { x: 0, y: 0, w: 1, h: 1 };
        return window.CroquisAI.prepareImageForApi(rawInfo.dataUrl, 896);
      })
      .then(function (imgInfo) {
        state.uploadedImage = {
          dataUrl: imgInfo.dataUrl,
          base64: imgInfo.base64,
          mimeType: imgInfo.mimeType,
          width: imgInfo.width,
          height: imgInfo.height,
          name: state.rawUploadedImage.name
        };
        resetMaskSelection();
        el.dropZone.hidden = true;
        el.photoPreview.hidden = false;
        el.photoPreviewImg.src = imgInfo.dataUrl;
        el.photoPreviewName.textContent = state.uploadedImage.name;
        el.photoPreviewDims.textContent = imgInfo.width + ' × ' + imgInfo.height + ' px · Prête';
        showToast('Photo chargée ! Utilisez « Isoler (+ / −) » ou « Recadrer » pour cibler un seul personnage.');
      })
      .catch(function (err) {
        setStatus(el.statusBanner, 'error', err.message || 'Impossible de préparer cette image.');
      });
  }

  function clearUploadedPhoto() {
    state.uploadedImage = null;
    state.rawUploadedImage = null;
    state.cropRect = { x: 0, y: 0, w: 1, h: 1 };
    resetMaskSelection();
    el.fileInput.value = '';
    el.cameraInput.value = '';
    el.photoPreview.hidden = true;
    el.dropZone.hidden = false;
  }

  function clampCropVal(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function renderCropBox() {
    if (!el.cropBox) return;
    var r = state.cropRect;
    el.cropBox.style.left = (r.x * 100) + '%';
    el.cropBox.style.top = (r.y * 100) + '%';
    el.cropBox.style.width = (r.w * 100) + '%';
    el.cropBox.style.height = (r.h * 100) + '%';
  }

  function openCropModal() {
    if (!state.rawUploadedImage || !el.cropModal) return;
    el.cropImg.src = state.rawUploadedImage.dataUrl;
    el.cropModal.hidden = false;
    renderCropBox();
  }

  function closeCropModal() {
    if (!el.cropModal) return;
    state.cropDrag = null;
    el.cropModal.hidden = true;
  }

  function applyCropSelection() {
    if (!state.rawUploadedImage || !window.CroquisPhotoSketch) return;
    el.cropApplyBtn.disabled = true;
    window.CroquisPhotoSketch.cropImageDataUrl(state.rawUploadedImage.dataUrl, state.cropRect, 896)
      .then(function (imgInfo) {
        state.uploadedImage = {
          dataUrl: imgInfo.dataUrl,
          base64: imgInfo.base64,
          mimeType: imgInfo.mimeType,
          width: imgInfo.width,
          height: imgInfo.height,
          name: state.rawUploadedImage.name
        };
        resetMaskSelection();
        el.photoPreviewImg.src = imgInfo.dataUrl;
        el.photoPreviewDims.textContent = imgInfo.width + ' × ' + imgInfo.height + ' px · Recadrée';
        closeCropModal();
        showToast('Photo recadrée ! Vous pouvez lancer la génération.');
      })
      .catch(function (err) {
        setStatus(el.statusBanner, 'error', err.message || 'Impossible de recadrer cette photo.');
      })
      .finally(function () {
        el.cropApplyBtn.disabled = false;
      });
  }

  /* ==================== Isolation du sujet (+ / −) ==================== */
  function updateSelectSubjectBtnLabel() {
    if (!el.selectSubjectBtn) return;
    var pCount = state.maskPoints.pos.length;
    var nCount = state.maskPoints.neg.length;
    if (pCount + nCount === 0) {
      el.selectSubjectBtn.textContent = 'Isoler (+ / −)';
    } else {
      el.selectSubjectBtn.textContent = 'Isoler (' + pCount + '+ / ' + nCount + '−)';
    }
  }

  function abortMaskPreview() {
    if (state.maskPreviewTimer) {
      clearTimeout(state.maskPreviewTimer);
      state.maskPreviewTimer = null;
    }
    if (state.maskPreviewController) {
      try { state.maskPreviewController.abort(); } catch (_e) {}
      state.maskPreviewController = null;
    }
    if (el.maskLoading) el.maskLoading.hidden = true;
  }

  function resetMaskSelection() {
    abortMaskPreview();
    state.maskPoints = { pos: [], neg: [] };
    state.maskHistory = [];
    state.maskPreviewUrl = null;
    updateSelectSubjectBtnLabel();
  }

  function setMaskMode(mode) {
    state.maskMode = mode === 'neg' ? 'neg' : 'pos';
    if (el.maskModePos) el.maskModePos.classList.toggle('is-active', state.maskMode === 'pos');
    if (el.maskModeNeg) el.maskModeNeg.classList.toggle('is-active', state.maskMode === 'neg');
  }

  function updateMaskStatus(extra) {
    if (!el.maskStatus) return;
    var p = state.maskPoints.pos.length;
    var n = state.maskPoints.neg.length;
    var summary = p + ' point' + (p > 1 ? 's' : '') + ' (+) · ' + n + ' point' + (n > 1 ? 's' : '') + ' (−)';
    if (extra) {
      el.maskStatus.textContent = summary + ' — ' + extra;
    } else if (!hasPythonServer()) {
      el.maskStatus.textContent = summary + ' — Ajoutez l’URL de votre serveur Python (Configurer l’API) pour voir l’aperçu SAM 2 en direct.';
    } else if (p + n === 0) {
      el.maskStatus.textContent = 'Touchez la photo pour placer un point (+ à garder, − à retirer).';
    } else {
      el.maskStatus.textContent = summary + ' — Touchez un marqueur existant pour le supprimer.';
    }
  }

  function renderMaskPins() {
    if (!el.maskPins) return;
    el.maskPins.innerHTML = '';

    function appendPin(kind, pt, idx) {
      var pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'mask-pin ' + (kind === 'pos' ? 'is-pos' : 'is-neg');
      pin.style.left = (pt[0] * 100) + '%';
      pin.style.top = (pt[1] * 100) + '%';
      pin.textContent = kind === 'pos' ? '+' : '−';
      pin.title = kind === 'pos' ? 'Retirer ce point (+)' : 'Retirer ce point (−)';
      pin.setAttribute('aria-label', pin.title);
      pin.addEventListener('click', function (e) {
        e.stopPropagation();
        state.maskPoints[kind].splice(idx, 1);
        state.maskHistory = state.maskHistory.filter(function (h) {
          return !(h.kind === kind && h.idx === idx);
        }).map(function (h) {
          return (h.kind === kind && h.idx > idx) ? { kind: h.kind, idx: h.idx - 1 } : h;
        });
        updateSelectSubjectBtnLabel();
        renderMaskPins();
        if (state.maskPoints.pos.length + state.maskPoints.neg.length === 0) {
          abortMaskPreview();
          state.maskPreviewUrl = null;
          if (state.uploadedImage && el.maskImg) el.maskImg.src = state.uploadedImage.dataUrl;
          updateMaskStatus('');
        } else {
          scheduleMaskPreview(120);
        }
      });
      el.maskPins.appendChild(pin);
    }

    state.maskPoints.pos.forEach(function (pt, i) { appendPin('pos', pt, i); });
    state.maskPoints.neg.forEach(function (pt, i) { appendPin('neg', pt, i); });
  }

  function scheduleMaskPreview(delayMs) {
    if (!hasPythonServer() || !state.uploadedImage) return;
    if (state.maskPoints.pos.length + state.maskPoints.neg.length === 0) return;
    if (state.maskPreviewTimer) clearTimeout(state.maskPreviewTimer);
    state.maskPreviewTimer = setTimeout(function () {
      state.maskPreviewTimer = null;
      requestMaskPreview();
    }, typeof delayMs === 'number' ? delayMs : 160);
  }

  async function requestMaskPreview() {
    if (!state.uploadedImage || !window.CroquisPythonServer) return;
    if (!hasPythonServer()) {
      updateMaskStatus('Configurez d’abord l’URL du serveur Python dans « Configurer l’API ».');
      return;
    }
    abortMaskPreview();
    var controller = new AbortController();
    state.maskPreviewController = controller;
    if (el.maskLoading) el.maskLoading.hidden = false;
    updateMaskStatus('Calcul de l’aperçu SAM 2…');

    try {
      var res = await window.CroquisPythonServer.previewMask({
        serverUrl: state.settings.pythonServerUrl,
        imageDataUrl: state.uploadedImage.dataUrl,
        positivePoints: state.maskPoints.pos,
        negativePoints: state.maskPoints.neg,
        signal: controller.signal
      });
      if (state.maskPreviewController !== controller) return;
      state.maskPreviewUrl = res.previewUrl;
      if (el.maskImg) el.maskImg.src = res.previewUrl;
      var sec = (res.elapsedMs / 1000).toFixed(res.elapsedMs < 1000 ? 2 : 1).replace('.', ',');
      updateMaskStatus(
        'Aperçu prêt (' + res.maskAreaPct + ' % de la photo · ' + sec + ' s' + (res.cachedEmbedding ? ', cache rapide' : '') + ').'
      );
    } catch (err) {
      if (err && err.name === 'AbortError') return;
      updateMaskStatus('Erreur aperçu : ' + (err && err.message ? err.message : 'inconnue'));
    } finally {
      if (state.maskPreviewController === controller) {
        state.maskPreviewController = null;
        if (el.maskLoading) el.maskLoading.hidden = true;
      }
    }
  }

  function openMaskModal() {
    if (!state.uploadedImage || !el.maskModal) return;
    el.maskImg.src = state.maskPreviewUrl || state.uploadedImage.dataUrl;
    setMaskMode(state.maskMode);
    renderMaskPins();
    updateMaskStatus('');
    el.maskModal.hidden = false;
    if (hasPythonServer() && state.maskPoints.pos.length + state.maskPoints.neg.length > 0 && !state.maskPreviewUrl) {
      requestMaskPreview();
    }
  }

  function closeMaskModal() {
    if (!el.maskModal) return;
    abortMaskPreview();
    el.maskModal.hidden = true;
    updateSelectSubjectBtnLabel();
  }

  /* ==================== Rendu de l'atelier ==================== */
  function renderHeaderInfo() {
    if (!state.tutorial) return;
    el.subjectTitle.textContent = state.tutorial.subject;
    el.proportionTip.textContent = state.tutorial.proportionTip || '';
    if (state.tutorial.isDemo) {
      el.modeTag.textContent = 'Mode Démo';
      el.modeTag.className = 'mode-tag';
    } else if (state.tutorial.savedInLibrary) {
      el.modeTag.textContent = 'Bibliothèque';
      el.modeTag.className = 'mode-tag is-ai';
    } else {
      el.modeTag.textContent = 'Généré par IA';
      el.modeTag.className = 'mode-tag is-ai';
    }
    el.refMiniImg.src = state.tutorial.referenceImage || '';
    el.overlayImg.src = state.tutorial.referenceImage || '';
    if (el.fsOverlayImg) el.fsOverlayImg.src = state.tutorial.referenceImage || '';
    if (el.toggleOverlayBtn) {
      el.toggleOverlayBtn.textContent = state.tutorial.fromChat ? 'Calque modèle' : 'Calque photo';
    }
  }

  function renderStepStrip() {
    el.stepStrip.innerHTML = '';
    if (!state.tutorial) return;
    state.tutorial.steps.forEach(function (step, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'step-thumb' + (idx === state.currentStepIndex ? ' is-active' : '');
      btn.setAttribute('aria-current', idx === state.currentStepIndex ? 'step' : 'false');

      var canvas = document.createElement('div');
      canvas.className = 'step-thumb-canvas';

      var badge = document.createElement('span');
      badge.className = 'step-thumb-badge';
      badge.textContent = String(idx + 1);

      if (step.imageUrl) {
        var img = document.createElement('img');
        img.src = step.imageUrl;
        img.alt = 'Étape ' + (idx + 1) + ' : ' + step.title;
        canvas.appendChild(img);
      } else {
        var ph = document.createElement('span');
        ph.className = 'step-thumb-placeholder';
        ph.textContent = step.loading ? 'Dessin…' : 'En attente';
        canvas.appendChild(ph);
      }
      canvas.appendChild(badge);

      var title = document.createElement('span');
      title.className = 'step-thumb-title';
      title.textContent = step.title;

      btn.appendChild(canvas);
      btn.appendChild(title);
      btn.addEventListener('click', function () {
        state.currentStepIndex = idx;
        renderCurrentStep();
        renderStepStrip();
      });
      el.stepStrip.appendChild(btn);
    });
  }

  function renderLegend(step) {
    el.legendRow.innerHTML = '';
    var hlColor = (state.tutorial && state.tutorial.highlightColor) || state.settings.highlightColor;
    var hlLabel = hlColor === 'blue' ? 'bleu crayon' : 'rouge carmin';
    var hlClass = hlColor === 'blue' ? 'is-new-blue' : 'is-new-red';

    var items = [];
    if (step.phase === 'construction') {
      items.push({ cls: state.tutorial && state.tutorial.isDemo ? 'is-new-blue' : hlClass, text: 'Formes géométriques et axes à tracer légèrement' });
    } else if (step.phase === 'final') {
      items.push({ cls: 'is-ink', text: 'Trait noir définitif (guides effacés)' });
    } else {
      items.push({ cls: 'is-prev', text: 'Traits déjà tracés (repère)' });
      items.push({ cls: hlClass, text: 'Nouveaux traits de cette étape (' + hlLabel + ')' });
    }

    items.forEach(function (it) {
      var span = document.createElement('span');
      span.className = 'legend-item';
      var line = document.createElement('span');
      line.className = 'legend-line ' + it.cls;
      span.appendChild(line);
      span.appendChild(document.createTextNode(it.text));
      el.legendRow.appendChild(span);
    });
  }

  function renderCurrentStep() {
    if (!state.tutorial || !state.tutorial.steps.length) return;
    var total = state.tutorial.steps.length;
    if (state.currentStepIndex >= total) state.currentStepIndex = total - 1;
    if (state.currentStepIndex < 0) state.currentStepIndex = 0;

    var step = state.tutorial.steps[state.currentStepIndex];
    var phaseText = PHASE_LABELS[step.phase] || 'Étape';

    el.stepCounter.textContent = 'Étape ' + (state.currentStepIndex + 1) + ' / ' + total;
    el.prevStepBtn.disabled = state.currentStepIndex === 0;
    el.nextStepBtn.disabled = state.currentStepIndex === total - 1;

    el.stepPhaseInline.textContent = phaseText;
    el.stepPhaseInline.className = 'phase-label is-' + (step.phase || 'structure');
    el.stepPhaseBadge.textContent = 'Étape ' + (state.currentStepIndex + 1) + ' · ' + phaseText;
    el.stepPhaseBadge.className = 'phase-label is-' + (step.phase || 'structure');

    el.stepHeading.textContent = step.title;
    el.stepInstruction.textContent = step.instruction || 'Reproduisez délicatement les traits surlignés.';

    // Éléments ajoutés
    el.elementTags.innerHTML = '';
    if (step.newElements && step.newElements.length) {
      el.elementsBox.hidden = false;
      step.newElements.forEach(function (name) {
        var tag = document.createElement('span');
        tag.className = 'element-tag';
        tag.textContent = name;
        el.elementTags.appendChild(tag);
      });
    } else {
      el.elementsBox.hidden = true;
    }

    // Astuce
    if (step.tip) {
      el.tipBox.hidden = false;
      el.stepTip.textContent = step.tip;
    } else {
      el.tipBox.hidden = true;
    }

    // Image & loader
    if (step.imageUrl) {
      el.stageImg.src = step.imageUrl;
      el.stageImg.style.visibility = 'visible';
      el.downloadStepBtn.disabled = false;
    } else {
      el.stageImg.removeAttribute('src');
      el.stageImg.style.visibility = 'hidden';
      el.downloadStepBtn.disabled = true;
    }

    if (step.loading) {
      el.stageLoader.hidden = false;
      el.stageLoaderText.textContent = 'Dessin de l’étape ' + (state.currentStepIndex + 1) + ' / ' + total + '…';
    } else {
      el.stageLoader.hidden = true;
    }

    // Régénération (uniquement hors démo et hors serveur Python déterministe)
    el.regenBox.hidden = Boolean(state.tutorial.isDemo || state.tutorial.renderMode === 'python-server');
    el.regenStepBtn.disabled = state.isGenerating || !step.imageUrl;

    renderLegend(step);
    applyOverlays();
    if (state.fullscreenOpen) renderFullscreen();
  }

  function applyOverlays() {
    el.toggleGridBtn.classList.toggle('is-active', state.gridEnabled);
    el.toggleGridBtn.setAttribute('aria-pressed', String(state.gridEnabled));
    el.gridSizeSelect.hidden = !state.gridEnabled;
    el.gridOverlay.classList.toggle('is-visible', state.gridEnabled);
    el.gridOverlay.classList.toggle('is-4x4', state.gridSize === 4);

    el.toggleOverlayBtn.classList.toggle('is-active', state.overlayEnabled);
    el.toggleOverlayBtn.setAttribute('aria-pressed', String(state.overlayEnabled));
    el.overlayOpacityWrap.hidden = !state.overlayEnabled;
    el.overlayImg.style.opacity = state.overlayEnabled ? String(state.overlayOpacity / 100) : '0';
    el.overlayOpacityVal.textContent = state.overlayOpacity + ' %';

    if (el.fsGridBtn) {
      el.fsGridBtn.classList.toggle('is-active', state.gridEnabled);
      el.fsGridBtn.setAttribute('aria-pressed', String(state.gridEnabled));
    }
    if (el.fsGridOverlay) {
      el.fsGridOverlay.classList.toggle('is-visible', state.gridEnabled);
      el.fsGridOverlay.classList.toggle('is-4x4', state.gridSize === 4);
    }
    if (el.fsOverlayBtn) {
      el.fsOverlayBtn.classList.toggle('is-active', state.overlayEnabled);
      el.fsOverlayBtn.setAttribute('aria-pressed', String(state.overlayEnabled));
    }
    if (el.fsOverlayImg) {
      el.fsOverlayImg.style.opacity = state.overlayEnabled ? String(state.overlayOpacity / 100) : '0';
    }
  }

  function renderFullscreen() {
    if (!state.tutorial || !state.tutorial.steps.length || !el.fullscreenModal) return;
    var total = state.tutorial.steps.length;
    var idx = state.currentStepIndex;
    var step = state.tutorial.steps[idx];

    el.fsTitle.textContent = state.tutorial.subject;
    el.fsStepBadge.textContent = (idx + 1) + ' / ' + total;
    el.fsPrevBtn.disabled = idx === 0;
    el.fsNextBtn.disabled = idx === total - 1;

    el.fsInstruction.innerHTML = '';
    var strong = document.createElement('strong');
    strong.textContent = step.title + ' :';
    el.fsInstruction.appendChild(strong);
    el.fsInstruction.appendChild(document.createTextNode(step.instruction || 'Reproduisez les traits surlignés.'));

    if (step.imageUrl) {
      el.fsImg.src = step.imageUrl;
      el.fsImg.style.visibility = 'visible';
    } else {
      el.fsImg.removeAttribute('src');
      el.fsImg.style.visibility = 'hidden';
    }
    el.fsOverlayImg.src = state.tutorial.referenceImage || '';
    el.fsLoader.hidden = !step.loading;

    el.fsStage.classList.remove('is-zoom-15', 'is-zoom-20');
    el.fsStageWrap.classList.toggle('is-zoomed', state.fsZoom > 1);
    if (state.fsZoom === 1.5) {
      el.fsStage.classList.add('is-zoom-15');
      el.fsZoomBtn.textContent = '1,5×';
    } else if (state.fsZoom === 2) {
      el.fsStage.classList.add('is-zoom-20');
      el.fsZoomBtn.textContent = '2×';
    } else {
      el.fsZoomBtn.textContent = '1×';
    }
    el.fsZoomBtn.classList.toggle('is-active', state.fsZoom > 1);
    applyOverlays();
  }

  function openFullscreen() {
    if (!state.tutorial || !state.tutorial.steps.length || !el.fullscreenModal) return;
    state.fullscreenOpen = true;
    state.fsZoom = 1;
    el.fullscreenModal.hidden = false;
    document.body.classList.add('is-fs-open');
    renderFullscreen();
    if (el.closeFullscreenBtn) el.closeFullscreenBtn.focus();
  }

  function closeFullscreen() {
    if (!el.fullscreenModal) return;
    state.fullscreenOpen = false;
    state.fsZoom = 1;
    el.fullscreenModal.hidden = true;
    document.body.classList.remove('is-fs-open');
    if (el.openFullscreenBtn) el.openFullscreenBtn.focus();
  }

  function cycleFullscreenZoom() {
    if (state.fsZoom === 1) state.fsZoom = 1.5;
    else if (state.fsZoom === 1.5) state.fsZoom = 2;
    else state.fsZoom = 1;
    renderFullscreen();
    if (state.fsZoom > 1 && el.fsStageWrap) {
      el.fsStageWrap.scrollLeft = Math.max(0, (el.fsStageWrap.scrollWidth - el.fsStageWrap.clientWidth) / 2);
      el.fsStageWrap.scrollTop = Math.max(0, (el.fsStageWrap.scrollHeight - el.fsStageWrap.clientHeight) / 2);
    }
  }

  function renderSheetView() {
    el.sheetGrid.innerHTML = '';
    if (!state.tutorial) return;

    // Case 0 : photo / modèle de référence
    var refTile = document.createElement('article');
    refTile.className = 'sheet-tile';
    refTile.innerHTML =
      '<div class="sheet-tile-img">' +
      '<span class="sheet-tile-num is-ref">Modèle</span>' +
      '<img src="' + state.tutorial.referenceImage + '" alt="Modèle de référence" />' +
      '</div>' +
      '<div class="sheet-tile-body">' +
      '<h3 class="sheet-tile-title">' + escapeHtml(state.tutorial.subject) + '</h3>' +
      '<p class="sheet-tile-text">' + escapeHtml(state.tutorial.proportionTip || '') + '</p>' +
      '</div>';
    el.sheetGrid.appendChild(refTile);

    state.tutorial.steps.forEach(function (step, idx) {
      var tile = document.createElement('article');
      tile.className = 'sheet-tile';
      tile.style.cursor = 'pointer';

      var imgBox = document.createElement('div');
      imgBox.className = 'sheet-tile-img';
      var num = document.createElement('span');
      num.className = 'sheet-tile-num';
      num.textContent = 'Étape ' + (idx + 1);
      imgBox.appendChild(num);

      if (step.imageUrl) {
        var img = document.createElement('img');
        img.src = step.imageUrl;
        img.alt = 'Étape ' + (idx + 1) + ' : ' + step.title;
        imgBox.appendChild(img);
      } else {
        var ph = document.createElement('span');
        ph.className = 'step-thumb-placeholder';
        ph.textContent = step.loading ? 'Génération…' : 'En attente';
        imgBox.appendChild(ph);
      }

      var body = document.createElement('div');
      body.className = 'sheet-tile-body';
      var h = document.createElement('h3');
      h.className = 'sheet-tile-title';
      h.textContent = step.title;
      var p = document.createElement('p');
      p.className = 'sheet-tile-text';
      p.textContent = step.instruction;
      body.appendChild(h);
      body.appendChild(p);

      tile.appendChild(imgBox);
      tile.appendChild(body);
      tile.addEventListener('click', function () {
        state.currentStepIndex = idx;
        setViewMode('step');
      });
      el.sheetGrid.appendChild(tile);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function setViewMode(mode) {
    state.viewMode = mode === 'sheet' ? 'sheet' : 'step';
    var isStep = state.viewMode === 'step';
    el.tabStep.classList.toggle('is-active', isStep);
    el.tabStep.setAttribute('aria-selected', String(isStep));
    el.tabSheet.classList.toggle('is-active', !isStep);
    el.tabSheet.setAttribute('aria-selected', String(!isStep));
    el.stepView.hidden = !isStep;
    el.sheetView.hidden = isStep;
    if (!isStep) {
      renderSheetView();
    } else {
      renderCurrentStep();
      renderStepStrip();
    }
  }

  function renderAll() {
    renderDemoCards();
    renderHeaderInfo();
    renderStepStrip();
    renderCurrentStep();
    renderSheetView();
    syncSettingsUI();
    renderLibraryUI();
  }

  /* ==================== Bibliothèque / Historique local ==================== */
  var clearArmTimer = null;

  function resetClearArm() {
    state.clearLibraryArmed = false;
    clearTimeout(clearArmTimer);
    if (el.clearLibraryBtn) {
      el.clearLibraryBtn.textContent = 'Tout effacer';
    }
  }

  function formatCountLabel(n) {
    return n + (n > 1 ? ' dessins' : ' dessin');
  }

  function getFilteredLibraryItems() {
    var query = String(state.libraryQuery || '').trim().toLowerCase();
    return (state.libraryItems || []).filter(function (item) {
      if (state.libraryFilter === 'chat' && !item.fromChat) return false;
      if (state.libraryFilter === 'photo' && item.fromChat) return false;
      if (query) {
        var hay = (
          String(item.subject || '') + ' ' +
          String(item.subjectCategory || '') + ' ' +
          String(item.proportionTip || '')
        ).toLowerCase();
        if (hay.indexOf(query) === -1) return false;
      }
      return true;
    });
  }

  function renderLibraryUI() {
    var items = state.libraryItems || [];
    var count = items.length;
    var activeId = state.tutorial && !state.tutorial.isDemo ? state.tutorial.id : '';
    var fmtDate = window.CroquisLibrary ? window.CroquisLibrary.formatDate : function () { return ''; };

    if (el.libraryCountBadge) {
      el.libraryCountBadge.textContent = String(count);
      el.libraryCountBadge.hidden = count === 0;
    }
    if (el.sidebarLibraryCount) {
      el.sidebarLibraryCount.textContent = String(count);
      el.sidebarLibraryCount.hidden = count === 0;
    }
    if (el.sidebarLibraryAllBtn) {
      el.sidebarLibraryAllBtn.hidden = count === 0;
    }
    if (el.libraryFooterCount) {
      el.libraryFooterCount.textContent = formatCountLabel(count);
    }
    if (el.clearLibraryBtn) {
      el.clearLibraryBtn.hidden = count === 0;
      if (count === 0) resetClearArm();
    }

    // Panneau latéral (4 plus récents)
    if (el.sidebarLibraryList) {
      el.sidebarLibraryList.innerHTML = '';
      if (!count) {
        var hint = document.createElement('p');
        hint.className = 'lib-empty-hint';
        hint.textContent = 'Vos dessins générés avec l’IA seront enregistrés automatiquement ici.';
        el.sidebarLibraryList.appendChild(hint);
      } else {
        items.slice(0, 4).forEach(function (item) {
          var card = document.createElement('div');
          card.className = 'lib-mini-card' + (item.id === activeId ? ' is-active' : '');

          var openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'lib-mini-open';
          openBtn.addEventListener('click', function () {
            if (!state.isGenerating) openSavedTutorial(item.id);
          });

          var thumbSrc = item.thumbnail || item.referenceImage || '';
          if (thumbSrc) {
            var img = document.createElement('img');
            img.src = thumbSrc;
            img.alt = item.subject || 'Dessin enregistré';
            openBtn.appendChild(img);
          } else {
            var ph = document.createElement('span');
            ph.className = 'lib-mini-ph';
            ph.textContent = '—';
            openBtn.appendChild(ph);
          }

          var metaWrap = document.createElement('span');
          metaWrap.className = 'lib-mini-text';
          var title = document.createElement('span');
          title.className = 'lib-mini-title';
          title.textContent = item.subject || 'Mon dessin';
          var meta = document.createElement('span');
          meta.className = 'lib-mini-meta';
          meta.textContent =
            (item.fromChat ? 'Chat IA' : 'Photo') + ' · ' +
            ((item.steps && item.steps.length) || 0) + ' étapes · ' +
            fmtDate(item.updatedAt);
          metaWrap.appendChild(title);
          metaWrap.appendChild(meta);
          openBtn.appendChild(metaWrap);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'lib-del-btn';
          delBtn.title = 'Supprimer ce dessin';
          delBtn.setAttribute('aria-label', 'Supprimer ' + (item.subject || 'ce dessin'));
          delBtn.textContent = '×';
          delBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            deleteSavedTutorial(item.id);
          });

          card.appendChild(openBtn);
          card.appendChild(delBtn);
          el.sidebarLibraryList.appendChild(card);
        });
      }
    }

    // Grille de la modale Bibliothèque
    if (el.libraryFilterGroup) {
      Array.prototype.forEach.call(el.libraryFilterGroup.querySelectorAll('.seg-btn'), function (b) {
        b.classList.toggle('is-active', b.dataset.filter === state.libraryFilter);
      });
    }
    if (el.libraryGrid && el.libraryEmpty) {
      el.libraryGrid.innerHTML = '';
      var filtered = getFilteredLibraryItems();
      if (!filtered.length) {
        el.libraryEmpty.hidden = false;
        el.libraryEmpty.textContent = count === 0
          ? 'Aucun dessin enregistré pour le moment. Générez un croquis depuis une photo ou le Chat IA !'
          : 'Aucun dessin ne correspond à votre recherche.';
      } else {
        el.libraryEmpty.hidden = true;
        filtered.forEach(function (item) {
          var card = document.createElement('article');
          card.className = 'lib-card' + (item.id === activeId ? ' is-active' : '');

          var openBtn = document.createElement('button');
          openBtn.type = 'button';
          openBtn.className = 'lib-card-open';
          openBtn.addEventListener('click', function () {
            if (!state.isGenerating) openSavedTutorial(item.id);
          });

          var thumbBox = document.createElement('div');
          thumbBox.className = 'lib-card-thumb';
          var badge = document.createElement('span');
          badge.className = 'lib-card-source' + (item.fromChat ? ' is-chat' : '');
          badge.textContent = item.fromChat ? 'Chat IA' : 'Photo';
          thumbBox.appendChild(badge);

          var thumbSrc = item.thumbnail || item.referenceImage || '';
          if (thumbSrc) {
            var img = document.createElement('img');
            img.src = thumbSrc;
            img.alt = item.subject || 'Dessin enregistré';
            thumbBox.appendChild(img);
          } else {
            var ph = document.createElement('span');
            ph.className = 'step-thumb-placeholder';
            ph.textContent = 'Sans aperçu';
            thumbBox.appendChild(ph);
          }

          var body = document.createElement('div');
          body.className = 'lib-card-body';
          var h = document.createElement('h3');
          h.className = 'lib-card-title';
          h.textContent = item.subject || 'Mon dessin';
          var m = document.createElement('p');
          m.className = 'lib-card-meta';
          m.textContent =
            ((item.steps && item.steps.length) || 0) + ' étapes · ' +
            (item.renderMode === 'image'
              ? 'Image HD'
              : (item.renderMode === 'python-server'
                ? 'Serveur Python'
                : (item.renderMode === 'photo-sketch' ? 'Traits photo' : 'Vectoriel'))) + ' · ' +
            fmtDate(item.updatedAt);
          body.appendChild(h);
          body.appendChild(m);

          openBtn.appendChild(thumbBox);
          openBtn.appendChild(body);

          var delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'lib-del-btn lib-card-del';
          delBtn.title = 'Supprimer ce dessin';
          delBtn.setAttribute('aria-label', 'Supprimer ' + (item.subject || 'ce dessin'));
          delBtn.textContent = '×';
          delBtn.addEventListener('click', function (e) {
            e.stopPropagation();
            deleteSavedTutorial(item.id);
          });

          card.appendChild(openBtn);
          card.appendChild(delBtn);
          el.libraryGrid.appendChild(card);
        });
      }
    }
  }

  async function refreshLibrary() {
    if (!window.CroquisLibrary) return;
    try {
      state.libraryItems = await window.CroquisLibrary.list();
      renderLibraryUI();
    } catch (err) {
      console.warn('Impossible de lire la bibliothèque locale :', err);
    }
  }

  async function saveCurrentTutorialToLibrary() {
    if (!window.CroquisLibrary || !state.tutorial || state.tutorial.isDemo) return false;
    try {
      var record = window.CroquisLibrary.serializeTutorial(
        state.tutorial,
        state.tutorial.fromChat ? state.chatHistory : null
      );
      await window.CroquisLibrary.save(record);
      state.tutorial.savedInLibrary = true;
      state.tutorial.createdAt = record.createdAt;
      state.tutorial.updatedAt = record.updatedAt;
      await refreshLibrary();
      return true;
    } catch (err) {
      console.warn('Sauvegarde bibliothèque échouée :', err);
      return false;
    }
  }

  async function openSavedTutorial(id, options) {
    if (!window.CroquisLibrary) return;
    var silent = Boolean(options && options.silent);
    try {
      var record = state.libraryItems.find(function (it) { return it.id === id; });
      if (!record) record = await window.CroquisLibrary.get(id);
      if (!record) {
        if (!silent) showToast('Dessin introuvable dans la bibliothèque.');
        return;
      }
      var hydrated = window.CroquisLibrary.hydrateTutorial(record, window.CroquisAI.dataUrlToParts);
      if (!hydrated) return;
      state.tutorial = hydrated;
      state.currentStepIndex = 0;

      if (record.fromChat && el.chatMessages) {
        state.chatHistory = Array.isArray(record.chatHistory) ? record.chatHistory.slice(-12) : [];
        el.chatMessages.innerHTML = '';
        if (state.chatHistory.length) {
          state.chatHistory.forEach(function (m) {
            appendChatMessage(m.role === 'user' ? 'user' : 'ai', m.text);
          });
        } else {
          appendChatMessage('ai', 'Dessin « ' + hydrated.subject + ' » rouvert depuis votre bibliothèque. Demandez une modification ou un nouveau sujet !');
        }
      }

      if (!silent) {
        closeLibraryModal();
        setStatus(el.statusBanner, '', '');
        showToast('« ' + hydrated.subject + ' » ouvert depuis la bibliothèque.');
      }
      renderAll();
      if (!silent && window.innerWidth <= 960 && el.studioSection && typeof el.studioSection.scrollIntoView === 'function') {
        el.studioSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      console.warn('Erreur ouverture bibliothèque :', err);
    }
  }

  async function deleteSavedTutorial(id) {
    if (!window.CroquisLibrary) return;
    try {
      await window.CroquisLibrary.remove(id);
      if (state.tutorial && state.tutorial.id === id) {
        state.tutorial.savedInLibrary = false;
        renderHeaderInfo();
      }
      await refreshLibrary();
      showToast('Dessin supprimé de la bibliothèque.');
    } catch (err) {
      console.warn('Erreur suppression bibliothèque :', err);
    }
  }

  async function handleClearLibraryClick() {
    if (!window.CroquisLibrary || !state.libraryItems.length) return;
    if (!state.clearLibraryArmed) {
      state.clearLibraryArmed = true;
      if (el.clearLibraryBtn) el.clearLibraryBtn.textContent = 'Confirmer l’effacement ?';
      clearTimeout(clearArmTimer);
      clearArmTimer = setTimeout(resetClearArm, 4000);
      return;
    }
    resetClearArm();
    try {
      await window.CroquisLibrary.clear();
      if (state.tutorial && !state.tutorial.isDemo) {
        state.tutorial.savedInLibrary = false;
        renderHeaderInfo();
      }
      await refreshLibrary();
      showToast('Bibliothèque vidée.');
    } catch (err) {
      console.warn('Erreur effacement bibliothèque :', err);
    }
  }

  function openLibraryModal() {
    if (!el.libraryModal) return;
    resetClearArm();
    el.libraryModal.hidden = false;
    renderLibraryUI();
    refreshLibrary();
    if (el.librarySearch) el.librarySearch.focus();
  }

  function closeLibraryModal() {
    if (!el.libraryModal) return;
    resetClearArm();
    el.libraryModal.hidden = true;
  }

  /* ==================== Onglets Photo / Chat IA ==================== */
  function setSourceTab(tab) {
    var next = tab === 'chat' ? 'chat' : 'photo';
    state.sourceTab = next;
    var isChat = next === 'chat';
    if (el.sourceTabPhoto) {
      el.sourceTabPhoto.classList.toggle('is-active', !isChat);
      el.sourceTabPhoto.setAttribute('aria-selected', String(!isChat));
    }
    if (el.sourceTabChat) {
      el.sourceTabChat.classList.toggle('is-active', isChat);
      el.sourceTabChat.setAttribute('aria-selected', String(isChat));
    }
    if (el.sourcePhotoPane) el.sourcePhotoPane.hidden = isChat;
    if (el.sourceChatPane) el.sourceChatPane.hidden = !isChat;
    if (el.generateBtn) el.generateBtn.hidden = isChat;
    updateRenderModeHint();
  }

  function appendChatMessage(role, text, isError) {
    if (!el.chatMessages) return;
    var msg = document.createElement('div');
    msg.className = 'chat-msg ' + (role === 'user' ? 'is-user' : 'is-ai') + (isError ? ' is-error' : '');
    msg.textContent = text;
    el.chatMessages.appendChild(msg);
    el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
  }

  function resetChat() {
    state.chatHistory = [];
    if (el.chatMessages) {
      el.chatMessages.innerHTML =
        '<div class="chat-msg is-ai">Nouveau sujet ! Dites-moi ce que vous voulez apprendre à dessiner (ex. « un dragon mignon » ou « un renard endormi »). Je vous préparerai toutes les étapes !</div>';
    }
    if (el.chatInput) {
      el.chatInput.value = '';
      el.chatInput.focus();
    }
    setStatus(el.statusBanner, '', '');
  }

  function isFollowUpAdjustment(text, prevSubject) {
    if (!prevSubject) return false;
    var t = String(text || '').toLowerCase();
    if (/(ajoute|enl[eè]ve|retire|change|modifie|agrandis|rapetisse|plus grand|plus petit|plus simple|chapeau|lunette|cape|[eé]p[eé]e|sourire|yeux|aile|queue|bouclier|casque|mieux|corrige|refais|moustache|oreille|patte|couronne|fleur)/i.test(t)) {
      return true;
    }
    var words = String(prevSubject).toLowerCase().split(/[^a-zàâäéèêëïîôöùûüç0-9]+/).filter(function (w) { return w.length >= 4; });
    return words.some(function (w) { return t.indexOf(w) !== -1; });
  }

  /* ==================== Pipeline de génération IA ==================== */
  function setGeneratingUI(active) {
    state.isGenerating = active;
    el.generateBtn.disabled = active;
    el.cancelBtn.hidden = !active;
    el.regenStepBtn.disabled = active;
    if (el.chatSendBtn) el.chatSendBtn.disabled = active;
    if (el.chatResetBtn) el.chatResetBtn.disabled = active;
    Array.prototype.forEach.call(document.querySelectorAll('.chat-chip'), function (chip) {
      chip.disabled = active;
    });
  }

  async function sendChatMessage(rawText) {
    if (state.isGenerating) return;
    var text = String(rawText || '').trim();
    if (!text) return;

    var prevChatTutorial = state.tutorial && !state.tutorial.isDemo && state.tutorial.fromChat ? state.tutorial : null;
    var currentSubject = prevChatTutorial ? prevChatTutorial.subject : '';
    var followUp = isFollowUpAdjustment(text, currentSubject);
    var activeModeSetting = state.settings.renderMode === 'image' ? 'image' : 'vector';

    // Modèles d'atelier (renard endormi, dragon mignon, fusée, château, chat, gaulois)
    if (activeModeSetting === 'vector' && !followUp && typeof window.findCuratedTutorial === 'function') {
      var curated = window.findCuratedTutorial(text, state.settings.highlightColor);
      if (curated) {
        appendChatMessage('user', text);
        if (el.chatInput) el.chatInput.value = '';
        state.tutorial = {
          id: curated.id,
          isDemo: false,
          fromChat: true,
          isCurated: true,
          renderMode: 'vector',
          subject: curated.subject,
          subjectCategory: curated.subjectCategory,
          proportionTip: curated.proportionTip,
          referenceImage: curated.referenceImage,
          originalImage: null,
          highlightColor: curated.highlightColor,
          difficulty: state.settings.difficulty,
          provider: 'curated',
          visionModel: '',
          imageModel: '',
          steps: curated.steps.map(function (s) { return Object.assign({}, s, { loading: false }); })
        };
        var cReply = curated.assistantReply || ('Voici un modèle d’atelier étape par étape pour « ' + curated.subject + ' » !');
        state.chatHistory.push({ role: 'user', text: text });
        state.chatHistory.push({ role: 'assistant', text: cReply });
        if (state.chatHistory.length > 12) state.chatHistory = state.chatHistory.slice(-12);
        appendChatMessage('ai', cReply);
        await saveCurrentTutorialToLibrary();
        setStatus(el.statusBanner, 'success', 'Modèle d’atelier « ' + curated.subject + ' » prêt ! Enregistré dans votre bibliothèque.');
        state.currentStepIndex = 0;
        renderAll();
        if (window.innerWidth <= 960 && el.studioSection && typeof el.studioSection.scrollIntoView === 'function') {
          el.studioSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        return;
      }
    }

    var apiKey = getActiveApiKey();
    if (!apiKey) {
      if (el.chatInput) el.chatInput.value = text;
      openApiModal();
      setStatus(el.apiTestStatus, 'info', 'Ajoutez votre clé API pour discuter avec l’IA et générer vos étapes.');
      return;
    }

    appendChatMessage('user', text);
    if (el.chatInput) el.chatInput.value = '';

    var priorHistory = state.chatHistory.slice(-6);
    var previousLayers = followUp && prevChatTutorial && Array.isArray(prevChatTutorial.rawLayers)
      ? prevChatTutorial.rawLayers
      : null;

    var provider = state.settings.provider;
    var visionModel = state.settings.visionModels[provider];
    var imageModel = state.settings.imageModels[provider];
    var numSteps = state.settings.numSteps;
    var difficulty = state.settings.difficulty;
    var highlightColor = state.settings.highlightColor;

    var controller = new AbortController();
    state.abortController = controller;
    setGeneratingUI(true);
    setStatus(el.statusBanner, '', '');
    setProgress(8, 'Phase 1/2 : Conception du dessin…', 'L’IA imagine votre sujet en ' + numSteps + ' étapes pédagogiques.');

    try {
      var plan = await window.CroquisAI.planDrawingSteps({
        provider: provider,
        apiKey: apiKey,
        visionModel: visionModel,
        textPrompt: text,
        chatHistory: priorHistory,
        currentSubject: currentSubject,
        numSteps: numSteps,
        difficulty: difficulty,
        highlightColor: highlightColor,
        signal: controller.signal,
        onStatus: function (msg) {
          setProgress(10, 'Phase 1/2 : Conception du dessin…', msg);
        }
      });

      state.tutorial = {
        id: 'ai_chat_' + Date.now(),
        isDemo: false,
        fromChat: true,
        renderMode: state.settings.renderMode,
        subject: plan.subject,
        subjectCategory: plan.subjectCategory,
        proportionTip: plan.proportionTip,
        referenceImage: '',
        originalImage: null,
        highlightColor: highlightColor,
        difficulty: difficulty,
        provider: provider,
        visionModel: visionModel,
        imageModel: imageModel,
        steps: plan.steps.map(function (s, idx) {
          return Object.assign({}, s, { loading: idx === 0 });
        })
      };
      state.currentStepIndex = 0;
      renderAll();

      var total = state.tutorial.steps.length;
      var activeMode = state.settings.renderMode === 'image' ? 'image' : 'vector';
      var fellBackFromImageQuota = false;

      if (activeMode === 'image') {
        var previousImage = null;
        for (var i = 0; i < total; i++) {
          var step = state.tutorial.steps[i];
          step.loading = true;
          state.currentStepIndex = i;
          renderStepStrip();
          renderCurrentStep();

          var pct = 18 + (i / total) * 80;
          setProgress(
            pct,
            'Phase 2/2 : Dessin HD de l’étape ' + (i + 1) + ' / ' + total,
            step.title
          );

          try {
            var imgResult = await window.CroquisAI.generateStepImage({
              provider: provider,
              apiKey: apiKey,
              imageModel: imageModel,
              originalImage: null,
              previousStepImage: previousImage,
              subject: plan.subject,
              stepPlan: step,
              stepIndex: i,
              totalSteps: total,
              highlightColor: highlightColor,
              difficulty: difficulty,
              signal: controller.signal,
              onStatus: function (msg) {
                setProgress(pct, 'Phase 2/2 : Dessin HD de l’étape ' + (i + 1) + ' / ' + total, msg);
              }
            });

            step.loading = false;
            step.imageUrl = imgResult.dataUrl;
            step.imageBase64 = imgResult.base64;
            step.imageMimeType = imgResult.mimeType;

            previousImage = imgResult.base64
              ? { base64: imgResult.base64, mimeType: imgResult.mimeType || 'image/png' }
              : null;

            renderStepStrip();
            renderCurrentStep();
            if (state.viewMode === 'sheet') renderSheetView();
          } catch (imgErr) {
            if (i === 0 && window.CroquisAI.isFreeTierImageQuotaError(imgErr && imgErr.message)) {
              fellBackFromImageQuota = true;
              activeMode = 'vector';
              state.tutorial.renderMode = 'vector';
              step.loading = false;
              break;
            }
            throw imgErr;
          }
        }
      }

      if (activeMode === 'vector') {
        state.tutorial.steps.forEach(function (s) { s.loading = true; });
        renderStepStrip();
        renderCurrentStep();
        setProgress(
          45,
          'Phase 2/2 : Dessin vectoriel IA…',
          fellBackFromImageQuota
            ? 'Quota image HD absent sur l’offre gratuite — bascule automatique vers le mode Vectoriel IA gratuit…'
            : 'Création des ' + total + ' calques de dessin progressifs (gratuit).'
        );

        var vecResult = await window.CroquisAI.generateVectorDrawingSteps({
          provider: provider,
          apiKey: apiKey,
          visionModel: visionModel,
          originalImage: null,
          textPrompt: text,
          previousLayers: previousLayers,
          extraNote: previousLayers ? text : '',
          plan: plan,
          highlightColor: highlightColor,
          difficulty: difficulty,
          signal: controller.signal,
          onStatus: function (msg) {
            setProgress(55, 'Phase 2/2 : Dessin vectoriel IA…', msg);
          }
        });

        state.tutorial.rawLayers = vecResult.rawLayers;
        state.tutorial.steps.forEach(function (s, idx) {
          var vImg = vecResult.stepImages[idx];
          s.loading = false;
          s.imageUrl = vImg ? vImg.dataUrl : null;
          s.imageBase64 = null;
          s.imageMimeType = vImg ? vImg.mimeType : 'image/svg+xml';
        });
      }

      // En mode chat (sans photo), le dessin final sert de calque modèle
      var finalStep = state.tutorial.steps[state.tutorial.steps.length - 1];
      if (finalStep && finalStep.imageUrl) {
        state.tutorial.referenceImage = finalStep.imageUrl;
      }

      var reply = plan.assistantReply || ('Voilà ! J’ai préparé « ' + plan.subject + ' » en ' + total + ' étapes. Vous pouvez utiliser « Plein écran » pour recopier confortablement, ou me demander une modification !');
      state.chatHistory.push({ role: 'user', text: text });
      state.chatHistory.push({ role: 'assistant', text: reply });
      if (state.chatHistory.length > 12) {
        state.chatHistory = state.chatHistory.slice(-12);
      }
      appendChatMessage('ai', reply);

      await saveCurrentTutorialToLibrary();
      setProgress(100, 'Terminé !', 'Votre tutoriel « ' + plan.subject + ' » est prêt.');
      if (fellBackFromImageQuota) {
        setStatus(
          el.statusBanner,
          'info',
          'Le mode Image HD n’est pas inclus dans l’offre gratuite Google Gemini (limit: 0). Votre dessin a été généré automatiquement en mode Vectoriel IA (Gratuit) ! Enregistré dans votre bibliothèque.'
        );
      } else {
        setStatus(
          el.statusBanner,
          'success',
          'Tutoriel généré depuis le chat en mode ' + (activeMode === 'vector' ? 'Vectoriel IA (Gratuit)' : 'Image HD') + ' ! Enregistré dans votre bibliothèque.'
        );
      }

      state.currentStepIndex = 0;
      renderHeaderInfo();
      renderStepStrip();
      renderCurrentStep();
      renderSheetView();
      setTimeout(hideProgress, 2400);

      if (window.innerWidth <= 960 && el.studioSection && typeof el.studioSection.scrollIntoView === 'function') {
        el.studioSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (err) {
      if (state.tutorial && state.tutorial.steps) {
        state.tutorial.steps.forEach(function (s) { s.loading = false; });
        renderStepStrip();
        renderCurrentStep();
      }
      hideProgress();
      if (err && err.name === 'AbortError') {
        appendChatMessage('ai', 'Génération annulée.');
        setStatus(el.statusBanner, 'info', 'Génération annulée.');
      } else {
        var errMsg = (err && err.message) || 'Une erreur est survenue pendant la génération.';
        appendChatMessage('ai', errMsg, true);
        setStatus(el.statusBanner, 'error', errMsg);
      }
    } finally {
      state.abortController = null;
      setGeneratingUI(false);
    }
  }

  async function startGeneration() {
    if (state.isGenerating) return;
    if (!state.uploadedImage) {
      setStatus(el.statusBanner, 'error', 'Importez d’abord une photo (ou prenez-en une) avant de lancer la génération.');
      el.dropZone.focus();
      return;
    }

    var numSteps = state.settings.numSteps;
    var difficulty = state.settings.difficulty;
    var highlightColor = state.settings.highlightColor;
    var subjectFocus = el.photoFocusInput ? el.photoFocusInput.value.trim() : '';

    // Mode Serveur Python (SAM 2 + LineArt ONNX) : aucune clé Gemini/OpenAI requise
    if (state.settings.renderMode === 'python') {
      var pyUrl = (state.settings.pythonServerUrl || '').trim();
      if (!pyUrl) {
        openApiModal();
        setStatus(
          el.pythonServerStatus,
          'info',
          'Saisissez l’URL de votre serveur Hugging Face Spaces pour utiliser le mode Python IA.'
        );
        if (el.pythonServerUrl) el.pythonServerUrl.focus();
        return;
      }

      var pyController = new AbortController();
      state.abortController = pyController;
      setGeneratingUI(true);
      setStatus(el.statusBanner, '', '');
      setProgress(
        18,
        'Serveur Python IA : détourage SAM 2…',
        (state.maskPoints.pos.length + state.maskPoints.neg.length) > 0
          ? 'Application de vos ' + state.maskPoints.pos.length + ' point(s) (+) et ' + state.maskPoints.neg.length + ' point(s) (−)…'
          : 'Détourage automatique du sujet central (astuce : utilisez « Isoler (+ / −) » pour être très précis).'
      );

      try {
        var pyRes = await window.CroquisPythonServer.generateSteps({
          serverUrl: pyUrl,
          imageDataUrl: state.uploadedImage.dataUrl,
          positivePoints: state.maskPoints.pos,
          negativePoints: state.maskPoints.neg,
          numSteps: numSteps,
          highlightColor: highlightColor,
          difficulty: difficulty,
          subjectFocus: subjectFocus,
          signal: pyController.signal
        });

        setProgress(88, 'Mise en forme des étapes…', 'Enregistrement dans votre bibliothèque…');
        state.tutorial = {
          id: 'py_' + Date.now(),
          isDemo: false,
          renderMode: 'python-server',
          subjectFocus: subjectFocus,
          subject: pyRes.subject || subjectFocus || 'Mon sujet photo',
          subjectCategory: pyRes.subjectCategory || 'Photo détourée (SAM 2)',
          proportionTip: pyRes.proportionTip || '',
          referenceImage: pyRes.referenceImage || state.uploadedImage.dataUrl,
          originalImage: {
            base64: state.uploadedImage.base64,
            mimeType: state.uploadedImage.mimeType,
            dataUrl: state.uploadedImage.dataUrl
          },
          highlightColor: highlightColor,
          difficulty: difficulty,
          provider: 'python-server',
          visionModel: 'sam2-hiera-tiny',
          imageModel: 'informative-drawings-lineart',
          steps: pyRes.steps.map(function (s, idx) {
            return Object.assign({}, s, {
              stepNumber: Number(s.stepNumber) || (idx + 1),
              loading: false,
              imageBase64: null,
              imageMimeType: s.imageMimeType || 'image/png'
            });
          })
        };
        state.currentStepIndex = 0;
        renderAll();
        await saveCurrentTutorialToLibrary();

        var totalMs = pyRes.stats && pyRes.stats.total_ms ? pyRes.stats.total_ms : 0;
        var secText = totalMs ? ' en ' + (totalMs / 1000).toFixed(1).replace('.', ',') + ' s' : '';
        setProgress(100, 'Terminé !', 'Votre tutoriel Python IA en ' + state.tutorial.steps.length + ' étapes est prêt.');
        setStatus(
          el.statusBanner,
          'success',
          'Tutoriel généré via Serveur Python IA (SAM 2 + LineArt)' + secText + ' ! Enregistré dans votre bibliothèque.'
        );
        setTimeout(hideProgress, 2400);
      } catch (pyErr) {
        hideProgress();
        if (pyErr && pyErr.name === 'AbortError') {
          setStatus(el.statusBanner, 'info', 'Génération annulée.');
        } else {
          setStatus(el.statusBanner, 'error', (pyErr && pyErr.message) || 'Erreur du serveur Python.');
        }
      } finally {
        state.abortController = null;
        setGeneratingUI(false);
      }
      return;
    }

    var apiKey = getActiveApiKey();
    if (!apiKey) {
      openApiModal();
      setStatus(el.apiTestStatus, 'info', 'Ajoutez votre clé API pour décomposer votre photo avec l’IA.');
      return;
    }

    var provider = state.settings.provider;
    var visionModel = state.settings.visionModels[provider];
    var imageModel = state.settings.imageModels[provider];

    var controller = new AbortController();
    state.abortController = controller;
    setGeneratingUI(true);
    setStatus(el.statusBanner, '', '');
    setProgress(8, 'Phase 1/2 : Analyse du sujet…', subjectFocus ? 'Repérage de « ' + subjectFocus + ' »…' : 'L’IA découpe votre photo en ' + numSteps + ' étapes pédagogiques.');

    try {
      var plan = await window.CroquisAI.planDrawingSteps({
        provider: provider,
        apiKey: apiKey,
        visionModel: visionModel,
        imageBase64: state.uploadedImage.base64,
        mimeType: state.uploadedImage.mimeType,
        numSteps: numSteps,
        difficulty: difficulty,
        highlightColor: highlightColor,
        subjectFocus: subjectFocus,
        signal: controller.signal,
        onStatus: function (msg) {
          setProgress(10, 'Phase 1/2 : Analyse du sujet…', msg);
        }
      });

      var activeMode = state.settings.renderMode === 'image' ? 'image' : 'vector';
      state.tutorial = {
        id: 'ai_' + Date.now(),
        isDemo: false,
        renderMode: activeMode === 'image' ? 'image' : 'photo-sketch',
        subjectFocus: subjectFocus,
        photoPlan: {
          subjectBox: plan.subjectBox || null,
          excludeBoxes: plan.excludeBoxes || [],
          constructionShapes: plan.constructionShapes || []
        },
        subject: plan.subject,
        subjectCategory: plan.subjectCategory,
        proportionTip: plan.proportionTip,
        referenceImage: state.uploadedImage.dataUrl,
        originalImage: {
          base64: state.uploadedImage.base64,
          mimeType: state.uploadedImage.mimeType,
          dataUrl: state.uploadedImage.dataUrl
        },
        highlightColor: highlightColor,
        difficulty: difficulty,
        provider: provider,
        visionModel: visionModel,
        imageModel: imageModel,
        steps: plan.steps.map(function (s, idx) {
          return Object.assign({}, s, { loading: idx === 0 });
        })
      };
      state.currentStepIndex = 0;
      renderAll();

      var total = state.tutorial.steps.length;
      var fellBackFromImageQuota = false;

      if (activeMode === 'image') {
        var previousImage = null;
        for (var i = 0; i < total; i++) {
          var step = state.tutorial.steps[i];
          step.loading = true;
          state.currentStepIndex = i;
          renderStepStrip();
          renderCurrentStep();

          var pct = 18 + (i / total) * 80;
          setProgress(
            pct,
            'Phase 2/2 : Dessin HD de l’étape ' + (i + 1) + ' / ' + total,
            step.title
          );

          try {
            var imgResult = await window.CroquisAI.generateStepImage({
              provider: provider,
              apiKey: apiKey,
              imageModel: imageModel,
              originalImage: state.tutorial.originalImage,
              previousStepImage: previousImage,
              subjectFocus: subjectFocus,
              stepPlan: step,
              stepIndex: i,
              totalSteps: total,
              highlightColor: highlightColor,
              difficulty: difficulty,
              signal: controller.signal,
              onStatus: function (msg) {
                setProgress(pct, 'Phase 2/2 : Dessin HD de l’étape ' + (i + 1) + ' / ' + total, msg);
              }
            });

            step.loading = false;
            step.imageUrl = imgResult.dataUrl;
            step.imageBase64 = imgResult.base64;
            step.imageMimeType = imgResult.mimeType;

            previousImage = imgResult.base64
              ? { base64: imgResult.base64, mimeType: imgResult.mimeType || 'image/png' }
              : null;

            renderStepStrip();
            renderCurrentStep();
            if (state.viewMode === 'sheet') renderSheetView();
          } catch (imgErr) {
            if (i === 0 && window.CroquisAI.isFreeTierImageQuotaError(imgErr && imgErr.message)) {
              fellBackFromImageQuota = true;
              activeMode = 'vector';
              state.tutorial.renderMode = 'photo-sketch';
              step.loading = false;
              break;
            }
            throw imgErr;
          }
        }
      }

      if (activeMode === 'vector') {
        state.tutorial.steps.forEach(function (s) { s.loading = true; });
        renderStepStrip();
        renderCurrentStep();
        setProgress(
          55,
          'Phase 2/2 : Extraction des traits fidèles…',
          fellBackFromImageQuota
            ? 'Quota image HD absent sur l’offre gratuite — bascule automatique vers les contours photo fidèles (gratuit)…'
            : 'Transformation progressive de votre photo en ' + total + ' étapes propres.'
        );

        var sketchSensitivity = difficulty === 'intermediate' ? 0.25 : -0.1;
        var sketchRes = await window.CroquisPhotoSketch.buildProgressivePhotoSteps({
          imageDataUrl: state.uploadedImage.dataUrl,
          plan: plan,
          highlightColor: highlightColor,
          useSubjectBox: Boolean(subjectFocus),
          sensitivity: sketchSensitivity
        });

        state.tutorial.renderMode = 'photo-sketch';
        state.tutorial.referenceImage = sketchRes.framedReferenceDataUrl || state.uploadedImage.dataUrl;
        state.tutorial.steps.forEach(function (s, idx) {
          var sImg = sketchRes.stepImages[idx];
          s.loading = false;
          s.imageUrl = sImg ? sImg.dataUrl : null;
          s.imageBase64 = null;
          s.imageMimeType = sImg ? sImg.mimeType : 'image/png';
        });
      }

      await saveCurrentTutorialToLibrary();
      setProgress(100, 'Terminé !', 'Votre tutoriel en ' + total + ' étapes est prêt.');
      if (fellBackFromImageQuota) {
        setStatus(
          el.statusBanner,
          'info',
          'Le mode Image HD n’est pas inclus dans l’offre gratuite Google Gemini (limit: 0). Votre tutoriel a été créé en Mode Gratuit (traits photo fidèles + guides IA) ! Enregistré dans votre bibliothèque.'
        );
      } else {
        setStatus(
          el.statusBanner,
          'success',
          'Tutoriel généré en ' + (activeMode === 'vector' ? 'Mode Gratuit (traits photo + guides IA)' : 'Image HD') + ' ! Enregistré dans votre bibliothèque.'
        );
      }
      state.currentStepIndex = 0;
      renderHeaderInfo();
      renderStepStrip();
      renderCurrentStep();
      renderSheetView();
      setTimeout(hideProgress, 2400);
    } catch (err) {
      if (state.tutorial && state.tutorial.steps) {
        state.tutorial.steps.forEach(function (s) { s.loading = false; });
        renderStepStrip();
        renderCurrentStep();
      }
      hideProgress();
      if (err && err.name === 'AbortError') {
        setStatus(el.statusBanner, 'info', 'Génération annulée.');
      } else {
        setStatus(el.statusBanner, 'error', err.message || 'Une erreur est survenue pendant la génération.');
      }
    } finally {
      state.abortController = null;
      setGeneratingUI(false);
    }
  }

  async function regenerateCurrentStep() {
    if (state.isGenerating || !state.tutorial || state.tutorial.isDemo) return;
    var apiKey = getActiveApiKey();
    if (!apiKey) {
      openApiModal();
      return;
    }

    var idx = state.currentStepIndex;
    var step = state.tutorial.steps[idx];
    var controller = new AbortController();
    state.abortController = controller;
    setGeneratingUI(true);
    step.loading = true;
    renderCurrentStep();
    renderStepStrip();
    setStatus(el.statusBanner, '', '');

    try {
      if (state.tutorial.renderMode === 'photo-sketch') {
        var note = String(el.regenNote.value || '').trim();
        var srcDataUrl = (state.tutorial.originalImage && state.tutorial.originalImage.dataUrl) || state.tutorial.referenceImage;
        var simMatch = /(plus simple|moins de traits|epure|épuré|net|propre|léger|leger)/i.test(note);
        var detMatch = /(plus de d[eé]tails?|plus fonc[eé]|plus marqu[eé]|plus pr[eé]cis)/i.test(note);
        var basePlan = {
          subject: state.tutorial.subject,
          subjectBox: (state.tutorial.photoPlan && state.tutorial.photoPlan.subjectBox) || null,
          excludeBoxes: (state.tutorial.photoPlan && state.tutorial.photoPlan.excludeBoxes) || [],
          constructionShapes: (state.tutorial.photoPlan && state.tutorial.photoPlan.constructionShapes) || [],
          steps: state.tutorial.steps
        };
        var sens = state.tutorial.difficulty === 'intermediate' ? 0.25 : -0.1;
        var useSubBox = Boolean(state.tutorial.subjectFocus);

        if (simMatch && !detMatch) {
          sens = -0.65;
          el.stageLoaderText.textContent = 'Simplification des traits…';
        } else if (detMatch && !simMatch) {
          sens = 0.65;
          el.stageLoaderText.textContent = 'Renforcement des détails…';
        } else if (note && state.tutorial.originalImage && state.tutorial.originalImage.base64) {
          el.stageLoaderText.textContent = 'Nouvelle analyse ciblée…';
          var newFocus = [state.tutorial.subjectFocus, note].filter(Boolean).join('. ');
          var newPlan = await window.CroquisAI.planDrawingSteps({
            provider: state.settings.provider,
            apiKey: apiKey,
            visionModel: state.settings.visionModels[state.settings.provider],
            imageBase64: state.tutorial.originalImage.base64,
            mimeType: state.tutorial.originalImage.mimeType,
            numSteps: state.tutorial.steps.length,
            difficulty: state.tutorial.difficulty || state.settings.difficulty,
            highlightColor: state.tutorial.highlightColor || state.settings.highlightColor,
            subjectFocus: newFocus,
            signal: controller.signal
          });
          basePlan = newPlan;
          state.tutorial.subjectFocus = newFocus;
          state.tutorial.subject = newPlan.subject;
          state.tutorial.proportionTip = newPlan.proportionTip;
          state.tutorial.photoPlan = {
            subjectBox: newPlan.subjectBox || null,
            excludeBoxes: newPlan.excludeBoxes || [],
            constructionShapes: newPlan.constructionShapes || []
          };
          newPlan.steps.forEach(function (ns, ni) {
            if (state.tutorial.steps[ni]) {
              state.tutorial.steps[ni].title = ns.title;
              state.tutorial.steps[ni].instruction = ns.instruction;
              state.tutorial.steps[ni].newElements = ns.newElements;
              state.tutorial.steps[ni].tip = ns.tip;
              state.tutorial.steps[ni].focusBoxes = ns.focusBoxes;
            }
          });
          useSubBox = true;
        }

        var reSketch = await window.CroquisPhotoSketch.buildProgressivePhotoSteps({
          imageDataUrl: srcDataUrl,
          plan: basePlan,
          highlightColor: state.tutorial.highlightColor || state.settings.highlightColor,
          useSubjectBox: useSubBox,
          sensitivity: sens
        });
        if (reSketch.framedReferenceDataUrl) {
          state.tutorial.referenceImage = reSketch.framedReferenceDataUrl;
        }
        state.tutorial.steps.forEach(function (s, i) {
          var sImg = reSketch.stepImages[i];
          s.imageUrl = sImg ? sImg.dataUrl : null;
          s.imageBase64 = null;
          s.imageMimeType = 'image/png';
        });
        el.regenNote.value = '';
        showToast('Traits photo ajustés sur toutes les étapes !');
      } else if (state.tutorial.renderMode === 'vector') {
        el.stageLoaderText.textContent = 'Affinage du dessin vectoriel IA…';
        var vecResult = await window.CroquisAI.generateVectorDrawingSteps({
          provider: state.settings.provider,
          apiKey: apiKey,
          visionModel: state.settings.visionModels[state.settings.provider],
          originalImage: state.tutorial.originalImage,
          previousLayers: state.tutorial.rawLayers || null,
          plan: {
            subject: state.tutorial.subject,
            steps: state.tutorial.steps
          },
          highlightColor: state.tutorial.highlightColor || state.settings.highlightColor,
          difficulty: state.tutorial.difficulty || state.settings.difficulty,
          extraNote: el.regenNote.value,
          signal: controller.signal,
          onStatus: function (msg) {
            el.stageLoaderText.textContent = msg;
          }
        });
        state.tutorial.rawLayers = vecResult.rawLayers;
        state.tutorial.steps.forEach(function (s, i) {
          var vImg = vecResult.stepImages[i];
          s.imageUrl = vImg ? vImg.dataUrl : null;
          s.imageBase64 = null;
          s.imageMimeType = vImg ? vImg.mimeType : 'image/svg+xml';
        });
        if (state.tutorial.fromChat) {
          var lastVec = state.tutorial.steps[state.tutorial.steps.length - 1];
          if (lastVec && lastVec.imageUrl) {
            state.tutorial.referenceImage = lastVec.imageUrl;
            renderHeaderInfo();
          }
        }
        el.regenNote.value = '';
        showToast('Dessin vectoriel affiné sur toutes les étapes !');
      } else {
        var prev = idx > 0 ? state.tutorial.steps[idx - 1] : null;
        var previousImage = prev && prev.imageBase64
          ? { base64: prev.imageBase64, mimeType: prev.imageMimeType || 'image/png' }
          : null;

        var imgResult = await window.CroquisAI.generateStepImage({
          provider: state.settings.provider,
          apiKey: apiKey,
          imageModel: state.settings.imageModels[state.settings.provider],
          originalImage: state.tutorial.originalImage,
          previousStepImage: previousImage,
          subject: state.tutorial.subject,
          stepPlan: step,
          stepIndex: idx,
          totalSteps: state.tutorial.steps.length,
          highlightColor: state.tutorial.highlightColor || state.settings.highlightColor,
          difficulty: state.tutorial.difficulty || state.settings.difficulty,
          extraNote: el.regenNote.value,
          signal: controller.signal,
          onStatus: function (msg) {
            el.stageLoaderText.textContent = msg;
          }
        });

        step.imageUrl = imgResult.dataUrl;
        step.imageBase64 = imgResult.base64;
        step.imageMimeType = imgResult.mimeType;
        if (state.tutorial.fromChat && idx === state.tutorial.steps.length - 1 && step.imageUrl) {
          state.tutorial.referenceImage = step.imageUrl;
          renderHeaderInfo();
        }
        el.regenNote.value = '';
        showToast('Étape ' + (idx + 1) + ' régénérée !');
      }
      await saveCurrentTutorialToLibrary();
      renderHeaderInfo();
    } catch (err) {
      if (err && err.name !== 'AbortError') {
        setStatus(el.statusBanner, 'error', err.message || 'Impossible de régénérer cette étape.');
      }
    } finally {
      step.loading = false;
      state.abortController = null;
      setGeneratingUI(false);
      renderCurrentStep();
      renderStepStrip();
      if (state.viewMode === 'sheet') renderSheetView();
    }
  }

  /* ==================== Exports PNG ==================== */
  function loadHtmlImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Impossible de charger une image pour l’export.')); };
      img.src = src;
    });
  }

  function triggerDownload(dataUrl, filename) {
    var a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function slugify(str) {
    return String(str || 'croquis')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'croquis';
  }

  async function downloadCurrentStepPng() {
    if (!state.tutorial) return;
    var step = state.tutorial.steps[state.currentStepIndex];
    if (!step || !step.imageUrl) return;
    try {
      var img = await loadHtmlImage(step.imageUrl);
      var canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 1024;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      var scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      var dw = img.width * scale;
      var dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      var fname = slugify(state.tutorial.subject) + '-etape-' + (state.currentStepIndex + 1) + '.png';
      triggerDownload(canvas.toDataURL('image/png'), fname);
      showToast('Image téléchargée : ' + fname);
    } catch (err) {
      setStatus(el.statusBanner, 'error', err.message || 'Échec du téléchargement de l’étape.');
    }
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var words = String(text || '').split(/\s+/);
    var line = '';
    var lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
        if (lines.length === maxLines - 1) break;
      } else {
        line = test;
      }
    }
    if (line) {
      if (lines.length === maxLines - 1 && i < words.length - 1) {
        line = line.replace(/[.,;:]?$/, '') + '…';
      }
      lines.push(line);
    }
    lines.forEach(function (ln, idx) {
      ctx.fillText(ln, x, y + idx * lineHeight);
    });
  }

  async function exportSheetPng() {
    if (!state.tutorial) return;
    var readySteps = state.tutorial.steps.filter(function (s) { return Boolean(s.imageUrl); });
    if (!readySteps.length) {
      showToast('Aucune étape prête à exporter pour le moment.');
      return;
    }

    try {
      showToast('Préparation de la planche PNG…');
      var cards = [
        {
          badge: 'MODÈLE',
          badgeColor: '#C24D2C',
          title: state.tutorial.subject,
          text: state.tutorial.proportionTip || '',
          src: state.tutorial.referenceImage
        }
      ];
      readySteps.forEach(function (s, idx) {
        cards.push({
          badge: 'ÉTAPE ' + (idx + 1),
          badgeColor: '#1F1C18',
          title: s.title,
          text: s.instruction,
          src: s.imageUrl
        });
      });

      var cols = 3;
      var rows = Math.ceil(cards.length / cols);
      var pad = 48;
      var gap = 28;
      var cardW = 460;
      var imgSize = 420;
      var textH = 128;
      var cardH = 20 + imgSize + textH;
      var headerH = 140;

      var totalW = pad * 2 + cols * cardW + (cols - 1) * gap;
      var totalH = headerH + rows * cardH + (rows - 1) * gap + pad + 24;

      var canvas = document.createElement('canvas');
      canvas.width = totalW;
      canvas.height = totalH;
      var ctx = canvas.getContext('2d');

      // Fond papier chaud
      ctx.fillStyle = '#FAF6F0';
      ctx.fillRect(0, 0, totalW, totalH);

      // En-tête
      ctx.fillStyle = '#1F1C18';
      ctx.font = 'bold 42px Georgia, serif';
      ctx.fillText('Atelier Croquis — ' + state.tutorial.subject, pad, 68);
      ctx.fillStyle = '#6A6157';
      ctx.font = '21px system-ui, -apple-system, sans-serif';
      wrapCanvasText(ctx, state.tutorial.proportionTip || '', pad, 106, totalW - pad * 2, 26, 2);

      // Chargement de toutes les images
      var loadedImgs = await Promise.all(
        cards.map(function (c) {
          return loadHtmlImage(c.src).catch(function () { return null; });
        })
      );

      cards.forEach(function (card, index) {
        var col = index % cols;
        var row = Math.floor(index / cols);
        var x = pad + col * (cardW + gap);
        var y = headerH + row * (cardH + gap);

        // Carte
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#E6DDD0';
        ctx.lineWidth = 2;
        roundRect(ctx, x, y, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        // Image centrée
        var img = loadedImgs[index];
        var ix = x + 20;
        var iy = y + 18;
        if (img) {
          var sc = Math.min(imgSize / img.width, imgSize / img.height);
          var dw = img.width * sc;
          var dh = img.height * sc;
          ctx.drawImage(img, ix + (imgSize - dw) / 2, iy + (imgSize - dh) / 2, dw, dh);
        }

        // Séparateur
        ctx.strokeStyle = '#EFE8DC';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 16, y + imgSize + 20);
        ctx.lineTo(x + cardW - 16, y + imgSize + 20);
        ctx.stroke();

        // Badge
        ctx.fillStyle = card.badgeColor;
        roundRect(ctx, x + 16, y + 16, card.badge.length > 6 ? 104 : 92, 30, 15);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(card.badge, x + 16 + (card.badge.length > 6 ? 52 : 46), y + 36);
        ctx.textAlign = 'left';

        // Titre & consigne
        ctx.fillStyle = '#1F1C18';
        ctx.font = 'bold 21px Georgia, serif';
        ctx.fillText(card.title, x + 20, y + imgSize + 52, cardW - 40);

        ctx.fillStyle = '#554E45';
        ctx.font = '16px system-ui, -apple-system, sans-serif';
        wrapCanvasText(ctx, card.text, x + 20, y + imgSize + 78, cardW - 40, 22, 3);
      });

      var fname = 'planche-' + slugify(state.tutorial.subject) + '.png';
      triggerDownload(canvas.toDataURL('image/png'), fname);
      showToast('Planche PNG exportée : ' + fname);
    } catch (err) {
      setStatus(el.statusBanner, 'error', err.message || 'Échec de l’export de la planche PNG.');
    }
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ==================== Modale API ==================== */
  function populateModelSelect(selectEl, customWrap, customInput, models, selectedId) {
    selectEl.innerHTML = '';
    var found = false;
    models.forEach(function (m) {
      var opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = m.label;
      if (m.id === selectedId) found = true;
      selectEl.appendChild(opt);
    });
    var customOpt = document.createElement('option');
    customOpt.value = '__custom__';
    customOpt.textContent = 'Autre modèle personnalisé…';
    selectEl.appendChild(customOpt);

    if (found || !selectedId) {
      selectEl.value = found ? selectedId : models[0].id;
      customWrap.hidden = true;
      customInput.value = '';
    } else {
      selectEl.value = '__custom__';
      customWrap.hidden = false;
      customInput.value = selectedId;
    }
  }

  function refreshModalForProvider(provider) {
    state.modalProvider = provider === 'openai' ? 'openai' : 'gemini';
    var meta = window.CroquisAI.PROVIDERS[state.modalProvider];

    Array.prototype.forEach.call(el.apiModal.querySelectorAll('.provider-card'), function (btn) {
      btn.classList.toggle('is-active', btn.dataset.provider === state.modalProvider);
    });

    el.apiProviderName.textContent = meta.label;
    el.apiEndpointHint.textContent = meta.label;
    el.apiKeyInput.placeholder = meta.apiKeyPlaceholder;
    el.apiKeyInput.value = state.settings.keys[state.modalProvider] || '';
    el.apiKeyLink.href = meta.apiKeyUrl;

    populateModelSelect(
      el.visionModelSelect,
      el.visionCustomWrap,
      el.visionModelCustom,
      meta.visionModels,
      state.settings.visionModels[state.modalProvider]
    );
    populateModelSelect(
      el.imageModelSelect,
      el.imageCustomWrap,
      el.imageModelCustom,
      meta.imageModels,
      state.settings.imageModels[state.modalProvider]
    );
    setStatus(el.apiTestStatus, '', '');
  }

  function updatePythonServerBadge() {
    if (!el.pythonServerBadge) return;
    if (hasPythonServer()) {
      el.pythonServerBadge.textContent = 'Configuré';
      el.pythonServerBadge.className = 'lib-source-badge is-chat';
    } else {
      el.pythonServerBadge.textContent = 'Optionnel';
      el.pythonServerBadge.className = 'lib-source-badge';
    }
  }

  function openApiModal() {
    el.apiModal.hidden = false;
    el.apiKeyInput.type = 'password';
    el.toggleKeyVisBtn.textContent = 'Afficher';
    if (el.pythonServerUrl) el.pythonServerUrl.value = state.settings.pythonServerUrl || '';
    if (el.pythonServerStatus) setStatus(el.pythonServerStatus, '', '');
    updatePythonServerBadge();
    refreshModalForProvider(state.settings.provider);
    el.apiKeyInput.focus();
  }

  function closeApiModal() {
    el.apiModal.hidden = true;
  }

  function readModalModels() {
    var vision = el.visionModelSelect.value === '__custom__'
      ? el.visionModelCustom.value.trim()
      : el.visionModelSelect.value;
    var image = el.imageModelSelect.value === '__custom__'
      ? el.imageModelCustom.value.trim()
      : el.imageModelSelect.value;
    return { vision: vision, image: image };
  }

  /* ==================== Écouteurs d'événements ==================== */
  function bindEvents() {
    // Modale API
    el.openApiBtn.addEventListener('click', openApiModal);
    el.calloutApiBtn.addEventListener('click', openApiModal);
    el.closeApiBtn.addEventListener('click', closeApiModal);
    el.apiModal.addEventListener('click', function (e) {
      if (e.target === el.apiModal) closeApiModal();
    });

    Array.prototype.forEach.call(el.apiModal.querySelectorAll('.provider-card'), function (btn) {
      btn.addEventListener('click', function () {
        refreshModalForProvider(btn.dataset.provider);
      });
    });

    el.toggleKeyVisBtn.addEventListener('click', function () {
      var showing = el.apiKeyInput.type === 'text';
      el.apiKeyInput.type = showing ? 'password' : 'text';
      el.toggleKeyVisBtn.textContent = showing ? 'Afficher' : 'Masquer';
    });

    el.visionModelSelect.addEventListener('change', function () {
      el.visionCustomWrap.hidden = el.visionModelSelect.value !== '__custom__';
    });
    el.imageModelSelect.addEventListener('change', function () {
      el.imageCustomWrap.hidden = el.imageModelSelect.value !== '__custom__';
    });

    el.testApiBtn.addEventListener('click', async function () {
      var key = el.apiKeyInput.value.trim();
      el.testApiBtn.disabled = true;
      setStatus(el.apiTestStatus, 'info', 'Test de la connexion en cours…');
      var res = await window.CroquisAI.testApiConnection({
        provider: state.modalProvider,
        apiKey: key
      });
      el.testApiBtn.disabled = false;
      setStatus(el.apiTestStatus, res.ok ? 'success' : 'error', res.message);
    });

    if (el.testPythonServerBtn && el.pythonServerUrl) {
      el.testPythonServerBtn.addEventListener('click', async function () {
        var rawUrl = el.pythonServerUrl.value.trim();
        el.testPythonServerBtn.disabled = true;
        setStatus(el.pythonServerStatus, 'info', 'Vérification du serveur Python…');
        var res = await window.CroquisPythonServer.testServerConnection(rawUrl);
        el.testPythonServerBtn.disabled = false;
        if (res.ok && res.url) {
          el.pythonServerUrl.value = res.url;
        }
        setStatus(el.pythonServerStatus, res.ok ? 'success' : 'error', res.message);
      });
    }

    el.saveApiBtn.addEventListener('click', function () {
      var p = state.modalProvider;
      var meta = window.CroquisAI.PROVIDERS[p];
      var chosen = readModalModels();

      var pyRaw = el.pythonServerUrl ? el.pythonServerUrl.value.trim() : '';
      var pyNorm = '';
      if (pyRaw) {
        try {
          pyNorm = window.CroquisPythonServer.normalizeServerUrl(pyRaw);
        } catch (err) {
          setStatus(el.pythonServerStatus, 'error', err.message);
          if (el.pythonServerUrl) el.pythonServerUrl.focus();
          return;
        }
      }

      state.settings.provider = p;
      state.settings.keys[p] = el.apiKeyInput.value.trim();
      state.settings.visionModels[p] = chosen.vision || meta.defaultVisionModel;
      state.settings.imageModels[p] = chosen.image || meta.defaultImageModel;
      state.settings.pythonServerUrl = pyNorm;
      saveSettings();
      updatePythonServerBadge();
      updateApiBadge();
      updateRenderModeHint();
      closeApiModal();
      showToast(pyNorm ? 'Configuration ' + meta.shortLabel + ' + Serveur Python enregistrée.' : 'Configuration ' + meta.shortLabel + ' enregistrée.');
    });

    el.clearApiBtn.addEventListener('click', function () {
      var p = state.modalProvider;
      state.settings.keys[p] = '';
      el.apiKeyInput.value = '';
      saveSettings();
      updateApiBadge();
      setStatus(el.apiTestStatus, 'info', 'Clé ' + window.CroquisAI.PROVIDERS[p].label + ' supprimée de ce navigateur.');
    });

    // Import photo
    el.pickFileBtn.addEventListener('click', function () { el.fileInput.click(); });
    el.changePhotoBtn.addEventListener('click', function () { el.fileInput.click(); });
    el.pickCameraBtn.addEventListener('click', function () { el.cameraInput.click(); });
    el.clearPhotoBtn.addEventListener('click', clearUploadedPhoto);

    el.fileInput.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) handleSelectedFile(e.target.files[0]);
    });
    el.cameraInput.addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) handleSelectedFile(e.target.files[0]);
    });

    ['dragenter', 'dragover'].forEach(function (ev) {
      el.dropZone.addEventListener(ev, function (e) {
        e.preventDefault();
        el.dropZone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      el.dropZone.addEventListener(ev, function (e) {
        e.preventDefault();
        el.dropZone.classList.remove('is-dragover');
      });
    });
    el.dropZone.addEventListener('drop', function (e) {
      var dt = e.dataTransfer;
      if (dt && dt.files && dt.files[0]) handleSelectedFile(dt.files[0]);
    });

    // Paramètres
    Array.prototype.forEach.call(el.stepsCountGroup.querySelectorAll('.seg-btn'), function (btn) {
      btn.addEventListener('click', function () {
        state.settings.numSteps = Number(btn.dataset.steps);
        saveSettings();
        syncSettingsUI();
      });
    });
    if (el.renderModeGroup) {
      Array.prototype.forEach.call(el.renderModeGroup.querySelectorAll('.seg-btn'), function (btn) {
        btn.addEventListener('click', function () {
          var nextMode = btn.dataset.mode;
          state.settings.renderMode = nextMode === 'image' ? 'image' : (nextMode === 'python' ? 'python' : 'vector');
          saveSettings();
          syncSettingsUI();
        });
      });
    }
    Array.prototype.forEach.call(el.difficultyGroup.querySelectorAll('.seg-btn'), function (btn) {
      btn.addEventListener('click', function () {
        state.settings.difficulty = btn.dataset.difficulty;
        saveSettings();
        syncSettingsUI();
      });
    });
    Array.prototype.forEach.call(el.highlightGroup.querySelectorAll('.swatch-btn'), function (btn) {
      btn.addEventListener('click', function () {
        state.settings.highlightColor = btn.dataset.color;
        saveSettings();
        syncSettingsUI();
      });
    });

    // Génération / annulation / régénération
    el.generateBtn.addEventListener('click', startGeneration);
    el.cancelBtn.addEventListener('click', function () {
      if (state.abortController) state.abortController.abort();
    });
    el.regenStepBtn.addEventListener('click', regenerateCurrentStep);

    // Onglets Photo / Chat IA
    if (el.sourceTabPhoto) {
      el.sourceTabPhoto.addEventListener('click', function () { setSourceTab('photo'); });
    }
    if (el.sourceTabChat) {
      el.sourceTabChat.addEventListener('click', function () { setSourceTab('chat'); });
    }
    if (el.chatResetBtn) {
      el.chatResetBtn.addEventListener('click', resetChat);
    }
    if (el.chatForm) {
      el.chatForm.addEventListener('submit', function (e) {
        e.preventDefault();
        sendChatMessage(el.chatInput ? el.chatInput.value : '');
      });
    }
    if (el.chatInput) {
      el.chatInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          sendChatMessage(el.chatInput.value);
        }
      });
    }
    Array.prototype.forEach.call(document.querySelectorAll('.chat-chip'), function (chip) {
      chip.addEventListener('click', function () {
        sendChatMessage(chip.dataset.prompt || chip.textContent || '');
      });
    });

    // Onglets de vue
    el.tabStep.addEventListener('click', function () { setViewMode('step'); });
    el.tabSheet.addEventListener('click', function () { setViewMode('sheet'); });

    // Exports & impression
    el.downloadStepBtn.addEventListener('click', downloadCurrentStepPng);
    el.exportSheetBtn.addEventListener('click', exportSheetPng);
    el.printBtn.addEventListener('click', function () {
      setViewMode('sheet');
      setTimeout(function () { window.print(); }, 80);
    });

    // Grille & calque photo
    el.toggleGridBtn.addEventListener('click', function () {
      state.gridEnabled = !state.gridEnabled;
      applyOverlays();
    });
    el.gridSizeSelect.addEventListener('change', function () {
      state.gridSize = Number(el.gridSizeSelect.value) === 4 ? 4 : 3;
      applyOverlays();
    });
    el.toggleOverlayBtn.addEventListener('click', function () {
      state.overlayEnabled = !state.overlayEnabled;
      applyOverlays();
    });
    el.overlayOpacity.addEventListener('input', function () {
      state.overlayOpacity = Number(el.overlayOpacity.value);
      applyOverlays();
    });

    // Plein écran
    if (el.openFullscreenBtn) {
      el.openFullscreenBtn.addEventListener('click', openFullscreen);
    }
    if (el.closeFullscreenBtn) {
      el.closeFullscreenBtn.addEventListener('click', closeFullscreen);
    }
    if (el.fsGridBtn) {
      el.fsGridBtn.addEventListener('click', function () {
        state.gridEnabled = !state.gridEnabled;
        applyOverlays();
      });
    }
    if (el.fsOverlayBtn) {
      el.fsOverlayBtn.addEventListener('click', function () {
        state.overlayEnabled = !state.overlayEnabled;
        applyOverlays();
      });
    }
    if (el.fsZoomBtn) {
      el.fsZoomBtn.addEventListener('click', cycleFullscreenZoom);
    }
    if (el.fsPrevBtn) {
      el.fsPrevBtn.addEventListener('click', function () {
        if (state.currentStepIndex > 0) {
          state.currentStepIndex--;
          renderCurrentStep();
          renderStepStrip();
        }
      });
    }
    if (el.fsNextBtn) {
      el.fsNextBtn.addEventListener('click', function () {
        if (state.tutorial && state.currentStepIndex < state.tutorial.steps.length - 1) {
          state.currentStepIndex++;
          renderCurrentStep();
          renderStepStrip();
        }
      });
    }

    // Navigation étapes
    el.prevStepBtn.addEventListener('click', function () {
      if (state.currentStepIndex > 0) {
        state.currentStepIndex--;
        renderCurrentStep();
        renderStepStrip();
      }
    });
    el.nextStepBtn.addEventListener('click', function () {
      if (state.tutorial && state.currentStepIndex < state.tutorial.steps.length - 1) {
        state.currentStepIndex++;
        renderCurrentStep();
        renderStepStrip();
      }
    });

    // Swipe tactile sur la feuille de croquis (normale & plein écran quand zoom 1x)
    var touchStartX = 0;
    var touchStartY = 0;
    el.sketchStage.addEventListener('touchstart', function (e) {
      if (e.touches && e.touches[0]) {
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }
    }, { passive: true });
    el.sketchStage.addEventListener('touchend', function (e) {
      if (!e.changedTouches || !e.changedTouches[0] || !state.tutorial) return;
      var dx = e.changedTouches[0].clientX - touchStartX;
      var dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && state.currentStepIndex < state.tutorial.steps.length - 1) {
          state.currentStepIndex++;
          renderCurrentStep();
          renderStepStrip();
        } else if (dx > 0 && state.currentStepIndex > 0) {
          state.currentStepIndex--;
          renderCurrentStep();
          renderStepStrip();
        }
      }
    }, { passive: true });

    if (el.fsStage) {
      var fsTouchStartX = 0;
      var fsTouchStartY = 0;
      el.fsStage.addEventListener('touchstart', function (e) {
        if (state.fsZoom !== 1) return;
        if (e.touches && e.touches[0]) {
          fsTouchStartX = e.touches[0].clientX;
          fsTouchStartY = e.touches[0].clientY;
        }
      }, { passive: true });
      el.fsStage.addEventListener('touchend', function (e) {
        if (state.fsZoom !== 1) return;
        if (!e.changedTouches || !e.changedTouches[0] || !state.tutorial) return;
        var dx = e.changedTouches[0].clientX - fsTouchStartX;
        var dy = e.changedTouches[0].clientY - fsTouchStartY;
        if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0 && state.currentStepIndex < state.tutorial.steps.length - 1) {
            state.currentStepIndex++;
            renderCurrentStep();
            renderStepStrip();
          } else if (dx > 0 && state.currentStepIndex > 0) {
            state.currentStepIndex--;
            renderCurrentStep();
            renderStepStrip();
          }
        }
      }, { passive: true });
    }

    // Bibliothèque / Historique
    if (el.openLibraryBtn) {
      el.openLibraryBtn.addEventListener('click', openLibraryModal);
    }
    if (el.sidebarLibraryAllBtn) {
      el.sidebarLibraryAllBtn.addEventListener('click', openLibraryModal);
    }
    if (el.closeLibraryBtn) {
      el.closeLibraryBtn.addEventListener('click', closeLibraryModal);
    }
    if (el.libraryModal) {
      el.libraryModal.addEventListener('click', function (e) {
        if (e.target === el.libraryModal) closeLibraryModal();
      });
    }
    if (el.librarySearch) {
      el.librarySearch.addEventListener('input', function () {
        state.libraryQuery = el.librarySearch.value;
        renderLibraryUI();
      });
    }
    if (el.libraryFilterGroup) {
      Array.prototype.forEach.call(el.libraryFilterGroup.querySelectorAll('.seg-btn'), function (btn) {
        btn.addEventListener('click', function () {
          state.libraryFilter = btn.dataset.filter || 'all';
          renderLibraryUI();
        });
      });
    }
    if (el.clearLibraryBtn) {
      el.clearLibraryBtn.addEventListener('click', handleClearLibraryClick);
    }

    // Recadrage photo
    if (el.cropPhotoBtn) {
      el.cropPhotoBtn.addEventListener('click', openCropModal);
    }
    if (el.closeCropBtn) {
      el.closeCropBtn.addEventListener('click', closeCropModal);
    }
    if (el.cropCancelBtn) {
      el.cropCancelBtn.addEventListener('click', closeCropModal);
    }
    if (el.cropResetBtn) {
      el.cropResetBtn.addEventListener('click', function () {
        state.cropRect = { x: 0, y: 0, w: 1, h: 1 };
        renderCropBox();
      });
    }
    if (el.cropApplyBtn) {
      el.cropApplyBtn.addEventListener('click', applyCropSelection);
    }
    if (el.cropModal) {
      el.cropModal.addEventListener('click', function (e) {
        if (e.target === el.cropModal) closeCropModal();
      });
    }
    if (el.cropBox && el.cropStage) {
      el.cropBox.addEventListener('pointerdown', function (e) {
        var handle = e.target && e.target.dataset ? e.target.dataset.handle : '';
        var rect = el.cropStage.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        e.preventDefault();
        state.cropDrag = {
          mode: handle || 'move',
          startX: e.clientX,
          startY: e.clientY,
          stageW: rect.width,
          stageH: rect.height,
          orig: Object.assign({}, state.cropRect)
        };
        if (el.cropBox.setPointerCapture && e.pointerId != null) {
          try { el.cropBox.setPointerCapture(e.pointerId); } catch (_err) {}
        }
      });

      el.cropBox.addEventListener('pointermove', function (e) {
        if (!state.cropDrag) return;
        var d = state.cropDrag;
        var dx = (e.clientX - d.startX) / d.stageW;
        var dy = (e.clientY - d.startY) / d.stageH;
        var o = d.orig;
        var minSize = 0.12;
        var x = o.x;
        var y = o.y;
        var w = o.w;
        var h = o.h;

        if (d.mode === 'move') {
          x = clampCropVal(o.x + dx, 0, 1 - o.w);
          y = clampCropVal(o.y + dy, 0, 1 - o.h);
        } else {
          if (d.mode.indexOf('w') !== -1) {
            var nx = clampCropVal(o.x + dx, 0, o.x + o.w - minSize);
            w = o.x + o.w - nx;
            x = nx;
          }
          if (d.mode.indexOf('e') !== -1) {
            w = clampCropVal(o.w + dx, minSize, 1 - o.x);
          }
          if (d.mode.indexOf('n') !== -1) {
            var ny = clampCropVal(o.y + dy, 0, o.y + o.h - minSize);
            h = o.y + o.h - ny;
            y = ny;
          }
          if (d.mode.indexOf('s') !== -1) {
            h = clampCropVal(o.h + dy, minSize, 1 - o.y);
          }
        }
        state.cropRect = { x: x, y: y, w: w, h: h };
        renderCropBox();
      });

      function endCropDrag() {
        state.cropDrag = null;
      }
      el.cropBox.addEventListener('pointerup', endCropDrag);
      el.cropBox.addEventListener('pointercancel', endCropDrag);
    }

    // Modale d'isolation du sujet (+ / −)
    if (el.selectSubjectBtn) {
      el.selectSubjectBtn.addEventListener('click', openMaskModal);
    }
    if (el.closeMaskBtn) {
      el.closeMaskBtn.addEventListener('click', closeMaskModal);
    }
    if (el.maskCancelBtn) {
      el.maskCancelBtn.addEventListener('click', closeMaskModal);
    }
    if (el.maskApplyBtn) {
      el.maskApplyBtn.addEventListener('click', function () {
        closeMaskModal();
        var p = state.maskPoints.pos.length;
        var n = state.maskPoints.neg.length;
        if (p + n > 0) {
          showToast(p + ' point(s) (+) et ' + n + ' point(s) (−) enregistrés pour Python IA.');
        }
      });
    }
    if (el.maskModal) {
      el.maskModal.addEventListener('click', function (e) {
        if (e.target === el.maskModal) closeMaskModal();
      });
    }
    if (el.maskModePos) {
      el.maskModePos.addEventListener('click', function () { setMaskMode('pos'); });
    }
    if (el.maskModeNeg) {
      el.maskModeNeg.addEventListener('click', function () { setMaskMode('neg'); });
    }
    if (el.maskUndoBtn) {
      el.maskUndoBtn.addEventListener('click', function () {
        var last = state.maskHistory.pop();
        if (!last) return;
        if (state.maskPoints[last.kind] && state.maskPoints[last.kind].length > 0) {
          state.maskPoints[last.kind].splice(last.idx, 1);
        }
        updateSelectSubjectBtnLabel();
        renderMaskPins();
        if (state.maskPoints.pos.length + state.maskPoints.neg.length === 0) {
          abortMaskPreview();
          state.maskPreviewUrl = null;
          if (state.uploadedImage && el.maskImg) el.maskImg.src = state.uploadedImage.dataUrl;
          updateMaskStatus('');
        } else {
          scheduleMaskPreview(120);
        }
      });
    }
    if (el.maskClearBtn) {
      el.maskClearBtn.addEventListener('click', function () {
        resetMaskSelection();
        if (state.uploadedImage && el.maskImg) el.maskImg.src = state.uploadedImage.dataUrl;
        renderMaskPins();
        updateMaskStatus('');
      });
    }
    if (el.maskPreviewBtn) {
      el.maskPreviewBtn.addEventListener('click', function () {
        requestMaskPreview();
      });
    }
    if (el.maskStage) {
      el.maskStage.addEventListener('click', function (e) {
        if (!state.uploadedImage || !el.maskImg) return;
        if (e.target && e.target.classList && e.target.classList.contains('mask-pin')) return;
        var rect = el.maskImg.getBoundingClientRect();
        if (rect.width < 10 || rect.height < 10) return;
        var nx = (e.clientX - rect.left) / rect.width;
        var ny = (e.clientY - rect.top) / rect.height;
        if (nx < 0 || nx > 1 || ny < 0 || ny > 1) return;
        var kind = state.maskMode === 'neg' ? 'neg' : 'pos';
        var clamped = [
          Math.round(Math.max(0, Math.min(1, nx)) * 1000) / 1000,
          Math.round(Math.max(0, Math.min(1, ny)) * 1000) / 1000
        ];
        state.maskPoints[kind].push(clamped);
        state.maskHistory.push({ kind: kind, idx: state.maskPoints[kind].length - 1 });
        updateSelectSubjectBtnLabel();
        renderMaskPins();
        updateMaskStatus('');
        scheduleMaskPreview(160);
      });
    }

    // Clavier
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (state.fullscreenOpen) {
          closeFullscreen();
          return;
        }
        if (el.maskModal && !el.maskModal.hidden) {
          closeMaskModal();
          return;
        }
        if (el.cropModal && !el.cropModal.hidden) {
          closeCropModal();
          return;
        }
        if (el.libraryModal && !el.libraryModal.hidden) {
          closeLibraryModal();
          return;
        }
        if (!el.apiModal.hidden) {
          closeApiModal();
          return;
        }
      }
      var tag = e.target && e.target.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        !el.apiModal.hidden ||
        (el.libraryModal && !el.libraryModal.hidden) ||
        (el.cropModal && !el.cropModal.hidden) ||
        (el.maskModal && !el.maskModal.hidden)
      ) return;
      if ((!state.fullscreenOpen && state.viewMode !== 'step') || !state.tutorial) return;

      if (e.key === 'ArrowLeft' && state.currentStepIndex > 0) {
        state.currentStepIndex--;
        renderCurrentStep();
        renderStepStrip();
      } else if (e.key === 'ArrowRight' && state.currentStepIndex < state.tutorial.steps.length - 1) {
        state.currentStepIndex++;
        renderCurrentStep();
        renderStepStrip();
      }
    });
  }

  /* ==================== Démarrage ==================== */
  bindEvents();
  try {
    var params = new URLSearchParams(window.location.search || '');
    var srvParam = params.get('server');
    if (srvParam && window.CroquisPythonServer) {
      var normalizedSrv = window.CroquisPythonServer.normalizeServerUrl(srvParam);
      state.settings.pythonServerUrl = normalizedSrv;
      state.settings.renderMode = 'python';
      saveSettings();
      showToast('Serveur Python connecté automatiquement via le lien.');
    }
  } catch (_e) {
    // Ignore param invalid
  }
  loadDemo('gaulois');
  refreshLibrary().then(function () {
    if (state.libraryItems.length > 0 && !state.isGenerating && state.tutorial && state.tutorial.isDemo) {
      openSavedTutorial(state.libraryItems[0].id, { silent: true });
    }
  });
})();
