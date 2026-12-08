import { store, createSectionTemplate, SECTION_CATALOG, THEME_PRESETS } from './state.js';
import { renderCanvas } from './renderer.js';
import { renderInspector } from './inspector.js';
import { exportStandaloneHtml, exportBuilderJson } from './exporter.js';

const els = {
  app: document.body,
  siteRoot: document.getElementById('site-root'),
  canvasFrame: document.getElementById('canvas-frame'),
  pageSwitcher: document.getElementById('page-switcher'),
  presetSelect: document.getElementById('theme-preset-select'),
  leftPanelTitle: document.getElementById('left-panel-title'),
  sectionCount: document.getElementById('section-count'),
  leftPanelSections: document.getElementById('left-panel-sections'),
  leftPanelPages: document.getElementById('left-panel-pages'),
  leftPanelTheme: document.getElementById('left-panel-theme'),
  pageList: document.getElementById('page-list'),
  btnNewPage: document.getElementById('btn-new-page'),
  btnCloneFromPages: document.getElementById('btn-clone-from-pages'),
  themeGallery: document.getElementById('theme-gallery'),
  themeSchemeList: document.getElementById('theme-scheme-list'),
  btnFocusPageBg: document.getElementById('btn-focus-page-bg'),
  structurePageRoot: document.getElementById('structure-page-root'),
  treeHeader: document.getElementById('tree-header-list'),
  treeTemplate: document.getElementById('tree-template-list'),
  treeFooter: document.getElementById('tree-footer-list'),
  btnOpenPicker: document.getElementById('btn-open-section-picker'),
  pickerModal: document.getElementById('section-picker-modal'),
  btnClosePicker: document.getElementById('btn-close-picker'),
  pickerSearch: document.getElementById('picker-search'),
  pickerGrid: document.getElementById('picker-grid'),
  btnOpenClone: document.getElementById('btn-open-clone'),
  cloneModal: document.getElementById('clone-modal'),
  btnCloseClone: document.getElementById('btn-close-clone'),
  btnCancelClone: document.getElementById('btn-cancel-clone'),
  btnRunClone: document.getElementById('btn-run-clone'),
  cloneUrlInput: document.getElementById('clone-url-input'),
  cloneStatus: document.getElementById('clone-status'),
  btnReplayAnim: document.getElementById('btn-replay-anim'),
  inspectorTitle: document.getElementById('inspector-title'),
  inspectorSubtitle: document.getElementById('inspector-subtitle'),
  inspectorPill: document.getElementById('inspector-target-pill'),
  inspectorBody: document.getElementById('inspector-body'),
  btnUndo: document.getElementById('btn-undo'),
  btnRedo: document.getElementById('btn-redo'),
  btnPreview: document.getElementById('btn-preview'),
  btnReset: document.getElementById('btn-reset'),
  btnExport: document.getElementById('btn-export'),
  exportModal: document.getElementById('export-modal'),
  exportOutput: document.getElementById('export-output'),
  btnCloseExport: document.getElementById('btn-close-export'),
  btnCopyExport: document.getElementById('btn-copy-export'),
  btnDownloadExport: document.getElementById('btn-download-export'),
  inputImportJson: document.getElementById('input-import-json'),
};

let activeExportTab = 'html';
let draggedSectionId = null;

function createTreeRow(sec, state, draggable = false) {
  const li = document.createElement('li');
  const row = document.createElement('div');
  row.className = 'tree-row';
  row.setAttribute('role', 'option');
  if (state.selectedTarget === sec.id) row.classList.add('is-selected');
  if (!sec.visible) row.classList.add('is-hidden-section');

  if (draggable) {
    row.draggable = true;
    const grip = document.createElement('span');
    grip.className = 'tree-drag-handle';
    grip.textContent = '⋮⋮';
    row.appendChild(grip);

    row.addEventListener('dragstart', () => {
      draggedSectionId = sec.id;
      row.classList.add('is-dragging');
    });
    row.addEventListener('dragend', () => {
      draggedSectionId = null;
      row.classList.remove('is-dragging');
      document.querySelectorAll('.tree-row.is-drag-over').forEach((el) => el.classList.remove('is-drag-over'));
    });
    row.addEventListener('dragover', (e) => {
      if (!draggedSectionId || draggedSectionId === sec.id) return;
      e.preventDefault();
      row.classList.add('is-drag-over');
    });
    row.addEventListener('dragleave', () => row.classList.remove('is-drag-over'));
    row.addEventListener('drop', (e) => {
      e.preventDefault();
      row.classList.remove('is-drag-over');
      if (!draggedSectionId || draggedSectionId === sec.id) return;
      store.update((s) => {
        const p = store.getActivePage(s);
        const fromIdx = p.sections.findIndex((x) => x.id === draggedSectionId);
        const toIdx = p.sections.findIndex((x) => x.id === sec.id);
        if (fromIdx < 0 || toIdx < 0) return;
        const [moved] = p.sections.splice(fromIdx, 1);
        p.sections.splice(toIdx, 0, moved);
      });
    });
  }

  const label = document.createElement('span');
  label.className = 'tree-label';
  label.textContent = sec.label;
  row.appendChild(label);

  if (sec.background?.enabled) {
    const dot = document.createElement('span');
    dot.className = 'tree-pill';
    dot.title = 'Custom background / texture active';
    row.appendChild(dot);
  }

  const actions = document.createElement('span');
  actions.className = 'tree-row-actions';

  const visBtn = document.createElement('button');
  visBtn.type = 'button';
  visBtn.className = 'tree-mini-btn';
  visBtn.textContent = sec.visible ? 'Hide' : 'Show';
  visBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    store.update((s) => {
      const target = store.getActivePage(s).sections.find((x) => x.id === sec.id);
      if (target) target.visible = !target.visible;
    });
  });

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'tree-mini-btn';
  delBtn.textContent = '✕';
  delBtn.title = 'Remove section';
  delBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    store.update((s) => {
      const p = store.getActivePage(s);
      p.sections = p.sections.filter((x) => x.id !== sec.id);
      if (s.selectedTarget === sec.id) s.selectedTarget = 'page';
    });
  });

  actions.append(visBtn, delBtn);
  row.appendChild(actions);

  row.addEventListener('click', () => {
    store.update((s) => { s.selectedTarget = sec.id; }, { recordHistory: false });
  });

  li.appendChild(row);
  return li;
}

function renderLeftPanel(state) {
  const page = store.getActivePage(state);
  const tab = state.activeRailTab;

  els.leftPanelSections.hidden = tab !== 'sections';
  els.leftPanelPages.hidden = tab !== 'pages';
  els.leftPanelTheme.hidden = tab !== 'theme';

  if (tab === 'pages') {
    els.leftPanelTitle.textContent = 'Pages';
    els.sectionCount.textContent = `${state.pages.length} pages`;
  } else if (tab === 'theme') {
    els.leftPanelTitle.textContent = 'Theme settings';
    els.sectionCount.textContent = `${state.schemes.length} schemes`;
  } else {
    els.leftPanelTitle.textContent = page.name;
    els.sectionCount.textContent = `${page.sections.length} sections`;
  }

  document.querySelectorAll('[data-rail-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.railTab === tab);
  });

  // 1. Sections Tree
  els.structurePageRoot.classList.toggle('is-selected', state.selectedTarget === 'page');
  els.treeHeader.innerHTML = '';
  els.treeTemplate.innerHTML = '';
  els.treeFooter.innerHTML = '';

  for (const sec of page.sections) {
    if (sec.group === 'header') {
      els.treeHeader.appendChild(createTreeRow(sec, state, false));
    } else if (sec.group === 'footer') {
      els.treeFooter.appendChild(createTreeRow(sec, state, false));
    } else {
      els.treeTemplate.appendChild(createTreeRow(sec, state, true));
    }
  }

  // 2. Pages List
  els.pageList.innerHTML = '';
  for (const p of state.pages) {
    const card = document.createElement('div');
    card.className = `page-card ${p.id === page.id ? 'is-active' : ''}`;
    card.innerHTML = `
      <div class="page-card-meta">
        <span class="page-card-name">${p.name}</span>
        <span class="page-card-slug">${p.slug}</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        ${p.kind === 'cloned' ? '<span class="page-kind-tag">Cloned</span>' : ''}
      </div>
    `;

    if (state.pages.length > 1) {
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'tree-mini-btn';
      del.textContent = '✕';
      del.title = 'Delete page';
      del.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm(`Delete page "${p.name}"?`)) store.deletePage(p.id);
      });
      card.lastElementChild.appendChild(del);
    }

    card.addEventListener('click', () => store.switchPage(p.id));
    els.pageList.appendChild(card);
  }

  // 3. Curated Theme Gallery (10 Themes)
  if (els.themeGallery) {
    els.themeGallery.innerHTML = '';
    for (const [key, preset] of Object.entries(THEME_PRESETS)) {
      const s0 = preset.schemes[0];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `theme-card ${state.presetKey === key ? 'is-active' : ''}`;
      btn.innerHTML = `
        <div class="theme-card-swatch" style="background:${s0.bg};color:${s0.text};font-family:${preset.theme.fontHeading}">
          Aa
          <span class="theme-card-dot" style="background:${s0.accent}"></span>
        </div>
        <div class="theme-card-info">
          <span class="theme-card-name">${preset.name}</span>
          <span class="theme-card-tag">${preset.tag || ''}</span>
        </div>
      `;
      btn.addEventListener('click', () => store.applyPreset(key));
      els.themeGallery.appendChild(btn);
    }
  }

  // 4. Active Color Schemes List
  els.themeSchemeList.innerHTML = '';
  for (const sc of state.schemes) {
    const card = document.createElement('div');
    card.className = 'scheme-card';
    card.innerHTML = `
      <div class="scheme-preview" style="background:${sc.bg};color:${sc.text}">Aa</div>
      <div class="scheme-meta">
        <strong>${sc.name}</strong>
        <small>BG ${sc.bg} · Accent ${sc.accent}</small>
      </div>
    `;
    els.themeSchemeList.appendChild(card);
  }
}

function renderSectionPicker(query = '') {
  const q = query.trim().toLowerCase();
  els.pickerGrid.innerHTML = '';

  const filtered = SECTION_CATALOG.filter(
    (item) => !q || item.name.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q)
  );

  for (const item of filtered) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'picker-card';
    btn.innerHTML = `
      <span class="picker-card-title">${item.name}</span>
      <span class="picker-card-desc">${item.desc}</span>
    `;
    btn.addEventListener('click', () => {
      store.update((s) => {
        const p = store.getActivePage(s);
        const count = p.sections.filter((x) => x.type === item.type).length + 1;
        const created = createSectionTemplate(item.type, count);
        if (created.group === 'header') {
          p.sections.unshift(created);
        } else {
          const footerIdx = p.sections.findIndex((x) => x.group === 'footer');
          if (footerIdx >= 0) p.sections.splice(footerIdx, 0, created);
          else p.sections.push(created);
        }
        s.selectedTarget = created.id;
      });
      els.pickerModal.hidden = true;
    });
    els.pickerGrid.appendChild(btn);
  }
}

function syncTopbar(state) {
  const page = store.getActivePage(state);
  els.app.classList.toggle('is-preview', state.previewMode);
  els.btnPreview.classList.toggle('is-active', state.previewMode);
  els.canvasFrame.dataset.viewport = state.viewport;

  // Populate topbar Page Switcher
  els.pageSwitcher.innerHTML = '';
  for (const p of state.pages) {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.slug})`;
    if (p.id === page.id) opt.selected = true;
    els.pageSwitcher.appendChild(opt);
  }

  document.querySelectorAll('button[data-viewport]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.viewport === state.viewport);
  });

  els.btnUndo.disabled = !store.canUndo();
  els.btnRedo.disabled = !store.canRedo();
}

function renderAll(state) {
  syncTopbar(state);
  renderLeftPanel(state);
  renderCanvas(els.siteRoot, state);
  renderInspector(
    els.inspectorTitle,
    els.inspectorSubtitle,
    els.inspectorPill,
    els.inspectorBody,
    state
  );
}

function openCloneModal() {
  els.cloneStatus.className = 'clone-status';
  els.cloneStatus.innerHTML =
    'Enter any public website URL. SiteFrame fetches its HTML, linked stylesheets, assets, and <code>@keyframes</code> animations into a new page where you can also override its background color &amp; texture.';
  els.cloneModal.hidden = false;
  els.cloneUrlInput.focus();
}

async function runCloneUrl() {
  const url = els.cloneUrlInput.value.trim();
  if (!url) {
    els.cloneStatus.className = 'clone-status is-error';
    els.cloneStatus.textContent = 'Please enter a website URL (e.g. https://example.com).';
    return;
  }

  els.btnRunClone.disabled = true;
  els.btnRunClone.textContent = 'Cloning…';
  els.cloneStatus.className = 'clone-status';
  els.cloneStatus.textContent = `Fetching ${url}, stylesheets, images, and CSS animations…`;

  try {
    // Try same-origin first; if opened via Live Server / another port, fall back to localhost:4173
    const endpoints = ['/api/clone-url', 'http://localhost:4173/api/clone-url'];
    let res = null;
    for (const endpoint of endpoints) {
      try {
        const attempt = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url }),
        });
        if (attempt.status !== 404 && attempt.status !== 405) {
          res = attempt;
          break;
        }
      } catch {
        // Try next endpoint
      }
    }

    if (!res) {
      throw new Error(
        'Clone API not running. Start it with "node website-builder/server.js" and open http://localhost:4173.'
      );
    }

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || `Clone failed (HTTP ${res.status})`);
    }

    store.createClonedPage(data);
    els.cloneStatus.className = 'clone-status is-success';
    els.cloneStatus.textContent = `Cloned ${data.hostname} (${data.stats?.stylesheetsFetched || 0} stylesheets, ${data.stats?.scriptsPreserved || 0} animation scripts preserved).`;
    setTimeout(() => {
      els.cloneModal.hidden = true;
    }, 550);
  } catch (err) {
    els.cloneStatus.className = 'clone-status is-error';
    els.cloneStatus.textContent = err.message || 'Could not clone URL.';
  } finally {
    els.btnRunClone.disabled = false;
    els.btnRunClone.textContent = 'Clone Website';
  }
}

function refreshExportOutput() {
  const state = store.getState();
  els.exportOutput.value =
    activeExportTab === 'html' ? exportStandaloneHtml(state) : exportBuilderJson(state);
}

// Event Wiring
els.pageSwitcher.addEventListener('change', () => store.switchPage(els.pageSwitcher.value));

document.querySelectorAll('[data-rail-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    store.update((s) => {
      s.activeRailTab = btn.dataset.railTab;
      if (s.activeRailTab === 'theme') s.selectedTarget = 'page';
    }, { recordHistory: false });
  });
});

document.querySelectorAll('button[data-viewport]').forEach((btn) => {
  btn.addEventListener('click', () => {
    store.update((s) => { s.viewport = btn.dataset.viewport; }, { recordHistory: false });
  });
});

els.presetSelect.addEventListener('change', () => {
  if (!els.presetSelect.value) return;
  store.applyPreset(els.presetSelect.value);
  els.presetSelect.value = '';
});

els.btnNewPage.addEventListener('click', () => {
  const name = prompt('Enter new page name (e.g. Lookbook, Pricing, FAQ):', 'Lookbook');
  if (name && name.trim()) store.createPage(name);
});

els.btnOpenClone.addEventListener('click', openCloneModal);
els.btnCloneFromPages.addEventListener('click', openCloneModal);
els.btnCloseClone.addEventListener('click', () => { els.cloneModal.hidden = true; });
els.btnCancelClone.addEventListener('click', () => { els.cloneModal.hidden = true; });
els.cloneModal.addEventListener('click', (e) => {
  if (e.target === els.cloneModal) els.cloneModal.hidden = true;
});
els.btnRunClone.addEventListener('click', runCloneUrl);
els.cloneUrlInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runCloneUrl();
});

els.btnReplayAnim.addEventListener('click', () => store.replayAnimations());

const focusPageBg = () => {
  store.update((s) => { s.selectedTarget = 'page'; }, { recordHistory: false });
};
els.structurePageRoot.addEventListener('click', focusPageBg);
els.btnFocusPageBg.addEventListener('click', focusPageBg);

els.btnOpenPicker.addEventListener('click', () => {
  els.pickerSearch.value = '';
  renderSectionPicker('');
  els.pickerModal.hidden = false;
  els.pickerSearch.focus();
});

els.btnClosePicker.addEventListener('click', () => { els.pickerModal.hidden = true; });
els.pickerModal.addEventListener('click', (e) => {
  if (e.target === els.pickerModal) els.pickerModal.hidden = true;
});
els.pickerSearch.addEventListener('input', () => renderSectionPicker(els.pickerSearch.value));

els.btnUndo.addEventListener('click', () => store.undo());
els.btnRedo.addEventListener('click', () => store.redo());
els.btnPreview.addEventListener('click', () => {
  store.update((s) => { s.previewMode = !s.previewMode; }, { recordHistory: false });
});

els.btnReset.addEventListener('click', () => {
  if (confirm('Reset all pages, color schemes, animations, and background textures to defaults?')) {
    store.reset();
  }
});

els.btnExport.addEventListener('click', () => {
  refreshExportOutput();
  els.exportModal.hidden = false;
});
els.btnCloseExport.addEventListener('click', () => { els.exportModal.hidden = true; });
els.exportModal.addEventListener('click', (e) => {
  if (e.target === els.exportModal) els.exportModal.hidden = true;
});

document.querySelectorAll('[data-export-tab]').forEach((tab) => {
  tab.addEventListener('click', () => {
    activeExportTab = tab.dataset.exportTab;
    document.querySelectorAll('[data-export-tab]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.exportTab === activeExportTab);
    });
    refreshExportOutput();
  });
});

els.btnCopyExport.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(els.exportOutput.value);
    els.btnCopyExport.textContent = 'Copied!';
    setTimeout(() => { els.btnCopyExport.textContent = 'Copy Code'; }, 1400);
  } catch {
    els.exportOutput.select();
    document.execCommand('copy');
  }
});

els.btnDownloadExport.addEventListener('click', () => {
  const isHtml = activeExportTab === 'html';
  const page = store.getActivePage();
  const safeName = (page.name || 'page').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const blob = new Blob([els.exportOutput.value], {
    type: isHtml ? 'text/html;charset=utf-8' : 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = isHtml ? `${safeName}.html` : 'siteframe-theme.json';
  a.click();
  URL.revokeObjectURL(url);
});

els.inputImportJson.addEventListener('change', () => {
  const file = els.inputImportJson.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ''));
      store.importState(parsed);
      els.exportModal.hidden = true;
    } catch (err) {
      alert(`Could not import theme JSON: ${err.message}`);
    }
  };
  reader.readAsText(file);
  els.inputImportJson.value = '';
});

window.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'sf-clone-height' && e.data.height) {
    const sel = e.data.cloneId
      ? `iframe[data-clone-id="${CSS.escape(e.data.cloneId)}"]`
      : `iframe[data-clone-frame-id="${CSS.escape(e.data.sectionId || '')}"]`;
    const frame = document.querySelector(sel);
    if (frame) {
      frame.style.height = `${Math.min(Math.max(e.data.height + 40, 700), 18000)}px`;
    }
  }
});

window.addEventListener('keydown', (e) => {
  const isMod = e.ctrlKey || e.metaKey;
  if (!isMod) return;
  if (e.key.toLowerCase() === 'z' && !e.shiftKey) {
    e.preventDefault();
    store.undo();
  } else if (e.key.toLowerCase() === 'y' || (e.key.toLowerCase() === 'z' && e.shiftKey)) {
    e.preventDefault();
    store.redo();
  }
});

store.subscribe(renderAll);
renderAll(store.getState());
