'use strict';

(() => {
  const qa = (scope, selector) => [...scope.querySelectorAll(selector)];
  const qs = (scope, selector) => scope.querySelector(selector);
  const on = (el, event, handler, options) => el?.addEventListener(event, handler, options);
  const setText = (el, value) => { if (el) el.textContent = value; };

  const nav = qs(document, '#nav');
  const menuToggle = qs(document, '.mobile-toggle');
  const menuGroups = nav ? qa(nav, '.nav-group') : [];
  const contact = qs(document, '.float-contact');
  const contactToggle = contact ? qs(contact, 'summary') : null;
  const closeNavGroups = (except) => {
    menuGroups.forEach(el => { if (el !== except && el.open) el.open = false; });
  };
  const navOpen = () => menuToggle?.getAttribute('aria-expanded') === 'true';
  const mobile = () => !!menuToggle && getComputedStyle(menuToggle).display !== 'none';
  function toggleNav(open, focus = false) {
    menuToggle?.setAttribute('aria-expanded', String(open));
    nav?.classList.toggle('is-open', open);
    if (!open) closeNavGroups();
    if (focus) menuToggle?.focus();
  }
  on(menuToggle, 'click', () => toggleNav(!navOpen()));
  menuGroups.forEach(group => on(group, 'toggle', () => {
    if (group.open) closeNavGroups(group);
  }));
  on(nav, 'click', event => {
    if (!event.target.closest('a')) return;
    if (navOpen()) toggleNav(false);
    else closeNavGroups();
  });
  on(contact, 'click', event => {
    if (event.target.closest('a')) contact.open = false;
  });
  on(document, 'pointerdown', event => {
    if (!nav?.contains(event.target) && !menuToggle?.contains(event.target)) {
      if (navOpen()) toggleNav(false);
      else closeNavGroups();
    }
    if (contact?.open && !contact.contains(event.target)) contact.open = false;
  });
  on(window, 'resize', () => { if (navOpen() && !mobile()) toggleNav(false); });
  on(document, 'keydown', event => {
    if (event.key !== 'Escape') return;
    const groups = menuGroups.filter(group => group.open);
    const openGroup = groups.find(group => group.contains(document.activeElement));
    if (contact?.open && (contact.contains(document.activeElement) || (!groups.length && !navOpen()))) {
      contact.open = false;
      contactToggle?.focus();
    } else if (openGroup || groups.length) {
      closeNavGroups();
      qs(openGroup || groups[0], 'summary')?.focus();
    } else if (navOpen()) {
      toggleNav(false, true);
    } else if (contact?.open) {
      contact.open = false;
      contactToggle?.focus();
    } else {
      return;
    }
    event.preventDefault();
  });

  qa(document, '[data-slider]').forEach(slider => {
    const slides = qa(slider, '.slide[data-index]');
    const indicators = qa(slider, '[data-slide]');
    const rotation = qs(slider, '[data-rotation]');
    const slideList = qs(slider, '[data-slide-list]');
    if (slides.length < 2) {
      if (rotation) rotation.hidden = true;
      return;
    }
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let index = Math.max(0, slides.findIndex(slide => !slide.hidden));
    let autoplay = !media.matches;
    let pointerInside = false;
    let focusPaused = false;
    let timer = null;
    let touch = null;
    const canRotate = () => autoplay && !focusPaused && !pointerInside && !document.hidden;
    function controlLabel() {
      if (rotation) {
        const label = autoplay ? 'Остановить автопрокрутку' : 'Запустить автопрокрутку';
        rotation.setAttribute('aria-label', label);
        rotation.setAttribute('aria-pressed', String(!autoplay));
        rotation.title = label;
        const text = qs(rotation, '[data-rotation-label]');
        if (text) setText(text, autoplay ? 'Ⅱ' : '▶');
        else if (!rotation.children.length) setText(rotation, autoplay ? 'Пауза' : 'Пуск');
      }
      slideList?.setAttribute('aria-live', canRotate() ? 'off' : 'polite');
    }
    function schedule() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      controlLabel();
      if (canRotate()) timer = setTimeout(() => set(index + 1), 6500);
    }
    function set(next) {
      index = (next + slides.length) % slides.length;
      slides.forEach((slide, i) => { slide.hidden = i !== index; });
      indicators.forEach((button, i) => {
        if (i === index) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      schedule();
    }
    indicators.forEach((indicator, i) => on(indicator, 'click', () => set(i)));
    on(qs(slider, '[data-prev]'), 'click', () => set(index - 1));
    on(qs(slider, '[data-next]'), 'click', () => set(index + 1));
    on(rotation, 'click', () => {
      autoplay = !autoplay;
      if (autoplay) {
        focusPaused = false;
        pointerInside = false;
      }
      schedule();
    });
    on(slider, 'pointerenter', event => { if (event.pointerType === 'mouse') { pointerInside = true; schedule(); } });
    on(slider, 'pointerleave', event => { if (event.pointerType === 'mouse') { pointerInside = false; schedule(); } });
    on(slider, 'focusin', () => { focusPaused = true; schedule(); });
    on(slider, 'focusout', event => { if (!slider.contains(event.relatedTarget)) { focusPaused = false; schedule(); } });
    on(document, 'visibilitychange', schedule);
    on(media, 'change', event => { if (event.matches) autoplay = false; schedule(); });
    on(slider, 'keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      if (!event.target.closest('[data-slide], [data-prev], [data-next], [data-rotation]')) return;
      event.preventDefault();
      const direction = event.key === 'ArrowLeft' ? -1 : 1;
      set(event.key === 'Home' ? 0 : event.key === 'End' ? slides.length - 1 : index + direction);
      if (event.target.matches('[data-slide]')) indicators[index]?.focus();
    });
    on(slider, 'touchstart', event => { 
      if (event.touches.length !== 1) { touch = null; return; }
      const point = event.touches[0];
      touch = { x: point.clientX, y: point.clientY };
    }, { passive: true });
    on(slider, 'touchend', event => {
      if (!touch || event.changedTouches.length !== 1) { touch = null; return; }
      const point = event.changedTouches[0];
      const dx = point.clientX - touch.x;
      const dy = point.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) >= 55 && Math.abs(dx) > Math.abs(dy) * 1.25) set(index + (dx < 0 ? 1 : -1));
    }, { passive: true });
    on(slider, 'touchcancel', () => { touch = null; }, { passive: true });
    set(index);
  });

  const normalize = value => String(value || '').normalize('NFKC').toLowerCase().replace(/ё/g, 'е');
  const compact = value => normalize(value).replace(/[^\p{L}\p{N}]+/gu, '');
  const phonetic = {
    iphone: 'айфон', apple: 'эпл эппл', samsung: 'самсунг', galaxy: 'галакси',
    xiaomi: 'сяоми ксиаоми шаоми', redmi: 'редми', note: 'нот ноут', poco: 'поко',
    honor: 'хонор онор', magic: 'мэджик мэджик маджик магик', lite: 'лайт',
    pro: 'про', max: 'макс', plus: 'плюс', mini: 'мини', ultra: 'ультра',
    fold: 'фолд', flip: 'флип', se: 'се сэ', fe: 'фе', xs: 'икс эс хс', xr: 'икс эр хр',
    '5g': '5джи 5г', '4g': '4джи 4г',
  };
  const variant = {
    'сяоми': 'xiaomi', 'ксиаоми': 'xiaomi', 'шаоми': 'xiaomi', 'хуавей': 'huawei',
    'айфон': 'iphone', 'эппл': 'apple', 'эпл': 'apple', 'самсунг': 'samsung',
    'галакси': 'galaxy', 'гэлэкси': 'galaxy', 'редми': 'redmi', 'поко': 'poco',
    'хонор': 'honor', 'онор': 'honor', 'мэджик': 'magic', 'маджик': 'magic', 'магик': 'magic',
    'ноут': 'note', 'нот': 'note', 'эйр': 'air', 'аир': 'air', 'дуо': 'duo', 'лайт': 'lite', 'макс': 'max', 'плюс': 'plus',
    'мини': 'mini', 'ультра': 'ultra', 'фолд': 'fold', 'флип': 'flip', 'про': 'pro',
    'иксэс': 'xs', 'иксэр': 'xr', 'сэ': 'se', 'се': 'se', 'фе': 'fe',
  };
  const cyrillic = {а:'a', б:'b', в:'v', г:'g', д:'d', е:'e', ж:'zh', з:'z', и:'i', й:'i', к:'k', л:'l', м:'m', н:'n', о:'o', п:'p', р:'r', с:'s', т:'t', у:'u', ф:'f', х:'h', ц:'ts', ч:'ch', ш:'sh', щ:'shch', ъ:'', ы:'y', ь:'', э:'e', ю:'yu', я:'ya'};
  const phoneme = new RegExp(Object.keys(variant).sort((a,b) => b.length-a.length).join('|'), 'g');
  const searchKey = value => compact(String(value || '').replaceAll('+', ' plus'))
    .replace(/([45])джи/g, '$1g').replace(phoneme, fragment => variant[fragment])
    // Cyrillic х and «икс» refer to the X line in model names.
    .replace(/^(iphone|honor)?(?:икс|х)/, (_, prefix) => (prefix || '') + 'x')
    .replace(/[а-я]/g, letter => cyrillic[letter] ?? letter);
  const nameParts = value => normalize(String(value || '').replaceAll('+', ' plus')).match(/[\p{L}\p{N}]+/gu) || [];
  function modelMatches(name, aliases, query, brand) {
    if (!query) return true;
    const raw = [name, ...([aliases].flat().filter(Boolean))];
    if (brand) raw.push(brand + ' ' + name);
    if (raw.some(label => searchKey(label).includes(query))) return true;
    // Alternative family terms can precede the model name ("Samsung A54"/"Galaxy A54").
    const words = nameParts(name);
    const withoutBrand = words.filter(word => word !== brand && !(word === 'galaxy' && brand === 'samsung'));
    return !!brand && (searchKey(brand + withoutBrand.join('')).includes(query)
      || searchKey(withoutBrand.join('')).includes(query)
      || raw.some(label => searchKey(nameParts(label).map(word => phonetic[word]?.split(' ')[0] || word).join(' ')).includes(query)));
  }
  qa(document, '[data-catalog]').forEach(catalog => {
    const input = qs(catalog, '[data-filter-search]');
    const buttons = qa(catalog, '[data-series]');
    const cards = qa(catalog, '[data-model][data-name][data-family]');
    const count = qs(catalog, '[data-filter-count]');
    const empty = qs(catalog, '[data-filter-empty]');
    const groups = qa(catalog, '[data-model-group]');
    if (!cards.length) return;
    let current = 'all';
    function filter() {
      const query = searchKey(input?.value);
      let visible = 0;
      cards.forEach(card => {
        const family = card.dataset.family;
        const name = card.dataset.name;
        const brand = card.dataset.brand || catalog.dataset.brand || ((/^(iphone|apple)\b/i.test(name) && 'apple') ||
          (/^(samsung|galaxy)\b/i.test(name) && 'samsung') ||
          (/^(xiaomi|redmi|poco)\b/i.test(name) && 'xiaomi') ||
          (/^honor\b/i.test(name) && 'honor') || '');
        const valid = (current === 'all' || family === current) &&
          modelMatches(name, card.dataset.aliases, query, brand);
        card.hidden = !valid;
        if (valid) visible++;
      });
      groups.forEach(group => { group.hidden = !qs(group, '[data-model]:not([hidden])'); });
      if (empty) empty.hidden = visible > 0;
      setText(count, visible ? 'Найдено моделей: ' + visible : 'Модели не найдены.');
    }
    buttons.forEach(button => on(button, 'click', () => {
      current = button.dataset.series || 'all';
      buttons.forEach(item => {
        const active = item === button;
        item.setAttribute('aria-pressed', String(active));
        item.classList.toggle('is-active', active);
      });
      filter();
    }));
    on(input, 'input', filter);
    filter();
  });

  const form = qs(document, '#repair-form');
  const data = qs(document, '#repair-data');
  if (!form || !data) return;
  let catalog;
  try { catalog = JSON.parse(data.textContent); } catch { return; }
  const models = Array.isArray(catalog.models) ? catalog.models : [];
  const serviceNames = new Map((Array.isArray(catalog.services) ? catalog.services : []).map(service => [service.id, service.name]));
  const stages = qa(form, '[data-stage]');
  const progress = qa(form, '[data-progress]');
  const brandRoot = qs(form, '#wizard-brand') || form;
  const brands = qa(brandRoot, 'input[name="brand"]');
  const issues = qa(form, 'input[name="issue"]');
  if (!issues.some(issue => issue.value === 'diagnostics') && serviceNames.has('diagnostics')) {
    const choices = issues[0]?.closest('.choices') || issues[0]?.parentElement?.parentElement;
    if (choices) {
      const label = document.createElement('label');
      const input = document.createElement('input');
      const text = document.createElement('span');
      input.type = 'radio';
      input.name = 'issue';
      input.value = 'diagnostics';
      text.textContent = serviceNames.get('diagnostics');
      label.append(input, text);
      choices.append(label);
      issues.push(input);
    }
  }
  const modelSelect = qs(form, '#wizard-model');
  const manual = qs(form, '#wizard-manual');
  const manualField = manual?.closest('[data-manual-field], .field');
  const modelField = modelSelect?.closest('[data-model-field], .field');
  const detail = qs(form, '#wizard-detail');
  const status = qs(form, '#wizard-status');
  const statusLocal = qs(form, '[data-wizard-validation]');
  const result = qs(form, '#wizard-summary');
  const message = qs(form, '#wizard-message');
  const btnCopy = qs(form, '#wizard-copy');
  if (stages.length !== 3 || !brands.length || !issues.length || !modelSelect || !manual || !message) return;
  const modelLabel = modelSelect.labels?.[0];
  const manualLabel = manual.labels?.[0];
  let modelSearch = qs(form, '#wizard-model-search');
  if (!modelSearch) {
    const label = document.createElement('label');
    label.className = 'field';
    label.textContent = 'Поиск по моделям';
    modelSearch = document.createElement('input');
    modelSearch.type = 'search';
    modelSearch.id = 'wizard-model-search';
    modelSearch.placeholder = 'Например, айфон 13';
    modelSearch.autocomplete = 'off';
    label.append(modelSearch);
    (modelField || modelLabel || modelSelect).before(label);
  }
  const searchLabel = modelSearch.labels?.[0];
  let manualToggle = qs(form, '[data-manual-model]');
  if (!manualToggle) {
    manualToggle = document.createElement('button');
    manualToggle.type = 'button';
    manualToggle.className = 'button outline';
    manualToggle.dataset.manualModel = '';
    manualToggle.textContent = 'Ввести модель вручную';
    (manualField || manualLabel || manual).before(manualToggle);
  }
  manualToggle.setAttribute('aria-controls', manual.id);

  const key = 'epairs-repair-choices-v2';
  const brandById = new Map(brands.map(input => [input.value, input]));
  const issueById = new Map(issues.map(input => [input.value, input]));
  const getModel = (id, brand) => models.find(model => model.id === id && (!brand || brand === model.brand));
  const selectRadio = (list, value) => list.forEach(input => { input.checked = value === input.value; });
  const selected = list => list.find(input => input.checked)?.value || '';
  const issueLabel = input => input?.dataset.label || input?.labels?.[0]?.textContent?.trim() || '';
  const option = (value, label) => { const el = document.createElement('option'); el.value = value; el.textContent = label; return el; };
  let step = 1;
  let stored = {};
  try { stored = JSON.parse(sessionStorage.getItem(key) || '{}') || {}; } catch {}
  const params = new URLSearchParams(location.search);
  const paramModel = params.get('model');
  const paramManual = params.get('manual') === '1';
  // Compatibility with old deep links where model carried the display name.
  const linkedModel = getModel(paramModel) || models.find(model => searchKey(model.name) === searchKey(paramModel));
  const requestedBrand = params.get('brand') || linkedModel?.brand;
  const qpIssue = params.get('issue');
  // A service link from the general price list has no device of its own.
  // Never attach a previous customer's choice to a new service request.
  let pendingService = !paramManual && !params.has('model') && issueById.has(qpIssue) ? qpIssue : '';
  const explicitContext = params.has('brand') || params.has('model') || paramManual || !!pendingService;
  const initialBrand = brandById.has(requestedBrand) ? requestedBrand
    : paramManual && brandById.has('other') ? 'other' : !explicitContext && brandById.has(stored.brand) ? stored.brand : '';
  const sameNamedModel = !paramManual && linkedModel?.id === stored.model && linkedModel?.brand === stored.brand
    && linkedModel?.brand === initialBrand;
  const initialIssue = issueById.has(qpIssue) ? qpIssue
    : (!explicitContext || sameNamedModel) && !params.has('issue') && issueById.has(stored.issue) ? stored.issue : '';
  // Keep the requested work distinct from a symptom inferred from it.
  // Some services share a radio value with a symptom. Only restore the service
  // for the same saved model and issue. URL parameters always take priority.
  const resumeService = !params.has('issue') && stored.model && stored.isService === true
    && initialIssue === stored.issue && serviceNames.has(initialIssue)
    && (sameNamedModel || (!explicitContext && getModel(stored.model, initialBrand)));
  let serviceId = serviceNames.has(qpIssue) ? qpIssue : resumeService ? initialIssue : '';
  const serviceLabel = issueById.get(serviceId)?.closest('label')?.querySelector('span');
  const symptomText = serviceLabel?.textContent;
  if (serviceLabel) setText(serviceLabel, serviceNames.get(serviceId));
  let manualMode = paramManual;
  let brandModels = [];

  function applyMode() {
    modelInputs(manualMode, brandModels.length > 0 && !manualMode);
    const showSearch = brandModels.length > 1 && !manualMode;
    modelSearch.hidden = !showSearch;
    modelSearch.disabled = !showSearch;
    if (searchLabel) searchLabel.hidden = !showSearch;
    manualToggle.hidden = manualMode && !brandModels.length;
    manualToggle.textContent = manualMode ? 'Выбрать модель из списка' : 'Ввести модель вручную';
    manualToggle.setAttribute('aria-expanded', String(manualMode));
  }

  function modelInputs(showManual, showSelect) {
    modelSelect.disabled = !showSelect;
    modelSelect.hidden = !showSelect;
    manual.hidden = !showManual;
    manual.disabled = !showManual;
    if (manualField && manualField !== modelField) manualField.hidden = !showManual;
    if (modelField && manualField !== modelField) modelField.hidden = !showSelect;
    [...(manual.labels || [])].forEach(label => { label.hidden = !showManual; });
    [...(modelSelect.labels || [])].forEach(label => { label.hidden = !showSelect; });
  }
  function populate(brand, wanted) {
    brandModels = models.filter(model => model.brand === brand);
    modelSearch.value = '';
    renderModelOptions(wanted);
    applyMode();
  }
  function renderModelOptions(wanted = modelSelect.value) {
    const query = searchKey(modelSearch.value);
    const matches = brandModels.filter(model => modelMatches(model.name, model.aliases, query, model.brand));
    modelSelect.replaceChildren(option('', matches.length ? 'Выберите модель' : 'Нет подходящих моделей'));
    matches.forEach(model => modelSelect.append(option(model.id, model.name)));
    if (brandModels.length) modelSelect.append(option('manual', 'Нет в списке — ввести вручную'));
    modelSelect.value = matches.some(model => model.id === wanted) ? wanted : '';
  }
  function clearIssue() {
    // The first device completes a service-only link. Later device changes
    // must clear both the previous issue and the customer's private note.
    if (!pendingService) {
      serviceId = '';
      if (serviceLabel) setText(serviceLabel, symptomText);
    }
    selectRadio(issues, pendingService);
    if (detail) detail.value = '';
  }
  function toggleManual(enabled, focus = true) {
    if (enabled === manualMode) return;
    manualMode = enabled;
    if (enabled && !selected(brands) && brandById.has('other')) selectRadio(brands, 'other');
    if (enabled) modelSelect.value = '';
    else manual.value = '';
    clearIssue();
    clearStatus();
    applyMode();
    save();
    if (focus) (enabled ? manual : (modelSearch.hidden ? modelSelect : modelSearch)).focus();
  }
  function save() {
    const brand = selected(brands);
    const model = manualMode ? null : getModel(modelSelect.value, brand);
    const issue = selected(issues);
    const isService = !!model && !!serviceId && issue === serviceId;
    try { sessionStorage.setItem(key, JSON.stringify({ brand, model: model?.id || '', issue, isService })); } catch {}
  }
  function clearStatus() {
    setText(statusLocal, '');
    setText(status, '');
  }
  function fieldError(text, field) {
    if (statusLocal) setText(statusLocal, text);
    else if (status && !status.closest('[hidden]')) setText(status, text);
    else if (field && typeof field.reportValidity === 'function') {
      field.setCustomValidity(text);
      field.reportValidity();
      field.setCustomValidity('');
    }
    field?.focus();
  }
  function renderSummary() {
    const brand = selected(brands);
    const model = manualMode ? null : getModel(modelSelect.value, brand);
    const name = model?.name || manual.value.trim();
    const issue = selected(issues);
    const isService = issue === 'diagnostics' || (serviceId && issue === serviceId);
    const symptom = isService
      ? serviceNames.get(issue) || issueLabel(issueById.get(issue))
      : issueLabel(issueById.get(issue));
    const note = (detail?.value || '').trim();
    if (result) {
      const deviceEl = qs(result, '[data-summary-model]');
      const symptomEl = qs(result, '[data-summary-issue]');
      if (deviceEl || symptomEl) {
        setText(deviceEl, name);
        setText(symptomEl, symptom);
      } else setText(result, 'Устройство: ' + name + ' · Запрос: ' + symptom);
    }
    const caption = isService ? 'Услуга' : 'Неисправность';
    message.value = 'Здравствуйте! Хочу уточнить ремонт: ' + name + '.\n' + caption + ': ' + symptom +
      (note ? '.\nОписание: ' + note : '.') + '\nПодскажите, пожалуйста, стоимость и возможный срок.';
    setText(status, 'Сообщение подготовлено. Оно ещё не отправлено.');
  }
  function show(next, focus = true) {
    step = next;
    clearStatus();
    stages.forEach(stage => {
      const active = Number(stage.dataset.stage) === step;
      stage.hidden = !active;
      stage.disabled = !active;
    });
    progress.forEach(marker => {
      const position = Number(marker.dataset.progress);
      if (position === step) marker.setAttribute('aria-current', 'step');
      else marker.removeAttribute('aria-current');
      marker.classList.toggle('is-complete', position < step);
    });
    if (step === 3) renderSummary();
    if (focus) {
      const panel = stages.find(el => Number(el.dataset.stage) === step);
      const focusTarget = qs(panel || form, 'legend, [data-stage-heading]') || panel;
      if (focusTarget) { focusTarget.tabIndex = -1; focusTarget.focus({ preventScroll: true }); }
    }
  }
  function advance() {
    if (step === 1) {
      const brand = selected(brands);
      if (!brand) { fieldError('Выберите производителя.', brands[0]); return; }
      const needsManual = manualMode;
      if (needsManual ? !manual.value.trim() : !getModel(modelSelect.value, brand)) {
        fieldError(needsManual ? 'Укажите модель телефона.' : 'Выберите модель телефона.', needsManual ? manual : modelSelect);
        return;
      }
    }
    if (step === 1) pendingService = '';
    if (step === 2 && !selected(issues)) { fieldError('Выберите неисправность.', issues[0]); return; }
    save();
    if (step < 3) show(step + 1);
  }
  form.noValidate = true;
  on(form, 'submit', event => { event.preventDefault(); advance(); });
  qa(form, '[data-forward]').forEach(button => on(button, 'click', event => { event.preventDefault(); advance(); }));
  qa(form, '[data-back]').forEach(button => on(button, 'click', event => { event.preventDefault(); if (step > 1) show(step - 1); }));
  brands.forEach(input => on(input, 'change', () => {
    manual.value = '';
    manualMode = !models.some(model => model.brand === input.value);
    clearIssue();
    populate(input.value, '');
    clearStatus();
    save();
    if (manualMode) manual.focus();
  }));
  issues.forEach(input => on(input, 'change', () => {
    clearStatus();
    save();
  }));
  on(modelSearch, 'input', () => {
    const before = modelSelect.value;
    renderModelOptions();
    if (before && before !== modelSelect.value) { clearIssue(); save(); }
    clearStatus();
  });
  on(modelSearch, 'keydown', event => { if (event.key === 'Enter') { event.preventDefault(); modelSelect.focus(); } });
  on(modelSelect, 'change', () => {
    if (modelSelect.value === 'manual') { toggleManual(true); return; }
    clearIssue();
    clearStatus();
    save();
  });
  on(manualToggle, 'click', () => toggleManual(!manualMode));
  on(manual, 'input', () => { clearIssue(); clearStatus(); save(); });
  on(detail, 'input', clearStatus);
  on(btnCopy, 'click', async () => {
    if (!message.value) return;
    try {
      await navigator.clipboard.writeText(message.value);
      setText(status, 'Текст скопирован. Его можно вставить в SMS.');
    } catch {
      message.focus();
      message.select();
      message.setSelectionRange?.(0, message.value.length);
      setText(status, 'Выделенный текст можно скопировать вручную.');
    }
  });
  selectRadio(brands, initialBrand);
  selectRadio(issues, initialIssue);
  if (initialBrand && !models.some(model => model.brand === initialBrand)) manualMode = true;
  populate(initialBrand, !manualMode && linkedModel?.brand === initialBrand ? linkedModel.id
    : !explicitContext && stored.brand === initialBrand ? stored.model : '');
  if (explicitContext || params.has('issue')) save();
  show(1, false);
})();
