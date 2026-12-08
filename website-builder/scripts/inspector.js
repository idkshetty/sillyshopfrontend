import {
  BLEND_MODES,
  COLOR_SWATCHES,
  TEXTURE_PRESETS,
  buildTextureLayerStyle,
} from './textures.js';
import { ANIMATION_PRESETS, store } from './state.js';

const FONT_CHOICES = [
  { label: 'Instrument Serif (Editorial)', value: '"Instrument Serif", Georgia, serif' },
  { label: 'Cormorant Garamond (Luxury)', value: '"Cormorant Garamond", Georgia, serif' },
  { label: 'Playfair Display (Classic)', value: '"Playfair Display", Georgia, serif' },
  { label: 'Fraunces (Warm Craft)', value: '"Fraunces", Georgia, serif' },
  { label: 'Syne (Avant-Garde)', value: '"Syne", sans-serif' },
  { label: 'Bricolage Grotesque (Modern)', value: '"Bricolage Grotesque", sans-serif' },
  { label: 'Space Grotesk (Tech)', value: '"Space Grotesk", sans-serif' },
  { label: 'Plus Jakarta Sans (Nordic)', value: '"Plus Jakarta Sans", sans-serif' },
  { label: 'DM Sans (Clean)', value: '"DM Sans", -apple-system, sans-serif' },
  { label: 'Inter (Minimal)', value: '"Inter", -apple-system, sans-serif' },
  { label: 'IBM Plex Mono (Swiss)', value: '"IBM Plex Mono", ui-monospace, monospace' },
];

function getTargetContext(state) {
  const page = store.getActivePage(state);
  if (state.selectedTarget === 'page') {
    return {
      isPage: true,
      title: 'Page Background',
      subtitle: `${page.name} · Global theme & canvas`,
      pill: 'Global',
      bg: state.pageBackground,
      section: null,
    };
  }
  const section = page.sections.find((s) => s.id === state.selectedTarget);
  if (!section) {
    return {
      isPage: true,
      title: 'Page Background',
      subtitle: `${page.name} · Global theme & canvas`,
      pill: 'Global',
      bg: state.pageBackground,
      section: null,
    };
  }
  return {
    isPage: false,
    title: section.label,
    subtitle: `${page.name} · ${section.group} group`,
    pill: section.type,
    bg: section.background,
    section,
  };
}

function mutateTargetSection(secId, updater, recordHistory = true) {
  store.update(
    (s) => {
      const page = store.getActivePage(s);
      const target = page.sections.find((sec) => sec.id === secId);
      if (target) updater(target);
    },
    { recordHistory }
  );
}

function mutateTargetBg(ctx, updater, recordHistory = true) {
  store.update(
    (s) => {
      const page = store.getActivePage(s);
      const targetBg = ctx.isPage
        ? s.pageBackground
        : page.sections.find((sec) => sec.id === ctx.section.id)?.background;
      if (targetBg) updater(targetBg);
    },
    { recordHistory }
  );
}

function createAccordion(title, { open = true, rightEl = null } = {}) {
  const details = document.createElement('details');
  details.className = 'accordion';
  if (open) details.open = true;

  const summary = document.createElement('summary');
  summary.className = 'accordion-summary';

  const titleSpan = document.createElement('span');
  titleSpan.textContent = title;
  summary.appendChild(titleSpan);

  if (rightEl) {
    rightEl.addEventListener('click', (e) => e.stopPropagation());
    summary.appendChild(rightEl);
  }

  const body = document.createElement('div');
  body.className = 'accordion-body';

  details.append(summary, body);
  return { details, body };
}

function createColorField(label, value, onChange) {
  const row = document.createElement('div');
  row.className = 'control-row';

  const lbl = document.createElement('label');
  lbl.className = 'control-label';
  lbl.textContent = label;

  const field = document.createElement('div');
  field.className = 'color-field';

  const picker = document.createElement('input');
  picker.type = 'color';
  picker.className = 'color-swatch-input';
  picker.value = /^#[0-9a-f]{6}$/i.test(value) ? value : '#ffffff';

  const text = document.createElement('input');
  text.type = 'text';
  text.className = 'polaris-input';
  text.value = value || '';

  picker.addEventListener('input', () => {
    text.value = picker.value;
    onChange(picker.value, false);
  });
  picker.addEventListener('change', () => onChange(picker.value, true));
  text.addEventListener('change', () => {
    const val = text.value.trim();
    if (/^#[0-9a-f]{6}$/i.test(val)) picker.value = val;
    onChange(val, true);
  });

  field.append(picker, text);
  row.append(lbl, field);
  return row;
}

function createRangeField(label, value, min, max, step, unit, onChange) {
  const row = document.createElement('div');
  row.className = 'control-row';

  const lbl = document.createElement('label');
  lbl.className = 'control-label';
  const nameSpan = document.createElement('span');
  nameSpan.textContent = label;
  const valSpan = document.createElement('span');
  valSpan.textContent = `${value}${unit}`;
  lbl.append(nameSpan, valSpan);

  const range = document.createElement('input');
  range.type = 'range';
  range.className = 'range-input';
  range.min = String(min);
  range.max = String(max);
  range.step = String(step);
  range.value = String(value);

  range.addEventListener('input', () => {
    const n = Number(range.value);
    valSpan.textContent = `${n}${unit}`;
    onChange(n, false);
  });
  range.addEventListener('change', () => onChange(Number(range.value), true));

  row.append(lbl, range);
  return row;
}

export function renderInspector(titleEl, subtitleEl, pillEl, bodyEl, state) {
  const ctx = getTargetContext(state);
  titleEl.textContent = ctx.title;
  subtitleEl.textContent = ctx.subtitle;
  pillEl.textContent = ctx.pill;
  bodyEl.innerHTML = '';

  const bg = ctx.bg;

  // A. Color Scheme Picker (native sections)
  if (!ctx.isPage && ctx.section && ctx.section.type !== 'cloned-site') {
    const sec = ctx.section;
    const { details, body } = createAccordion('Color Scheme', { open: true });

    const grid = document.createElement('div');
    grid.className = 'scheme-picker-grid';

    const inheritBtn = document.createElement('button');
    inheritBtn.type = 'button';
    inheritBtn.className = `scheme-pill-btn ${sec.schemeId === 'inherit' ? 'is-active' : ''}`;
    inheritBtn.innerHTML = `<span class="scheme-mini-chip" style="background:transparent">Aa</span><span>Page Default</span>`;
    inheritBtn.addEventListener('click', () => {
      mutateTargetSection(sec.id, (t) => { t.schemeId = 'inherit'; });
    });
    grid.appendChild(inheritBtn);

    for (const sc of state.schemes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `scheme-pill-btn ${sec.schemeId === sc.id ? 'is-active' : ''}`;
      btn.innerHTML = `<span class="scheme-mini-chip" style="background:${sc.bg};color:${sc.text}">Aa</span><span>${sc.name}</span>`;
      btn.addEventListener('click', () => {
        mutateTargetSection(sec.id, (t) => { t.schemeId = sc.id; });
      });
      grid.appendChild(btn);
    }

    body.appendChild(grid);
    bodyEl.appendChild(details);
  }

  // B. Background Fill Accordion (Solid / Linear / Radial / Image + Scrim)
  let overrideToggle = null;
  if (!ctx.isPage) {
    overrideToggle = document.createElement('label');
    overrideToggle.className = 'toggle-label';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = Boolean(bg.enabled);
    cb.addEventListener('change', () => {
      mutateTargetBg(ctx, (b) => { b.enabled = cb.checked; });
    });
    overrideToggle.append(cb, document.createTextNode('Custom'));
  }

  const bgAcc = createAccordion('Background Fill', { open: true, rightEl: overrideToggle });

  if (ctx.isPage || bg.enabled) {
    const seg = document.createElement('div');
    seg.className = 'segmented';
    for (const m of [
      { id: 'solid', label: 'Solid' },
      { id: 'linear', label: 'Linear' },
      { id: 'radial', label: 'Radial' },
      { id: 'image', label: 'Image' },
    ]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `segmented-btn ${bg.mode === m.id ? 'is-active' : ''}`;
      btn.textContent = m.label;
      btn.addEventListener('click', () => {
        mutateTargetBg(ctx, (b) => { b.mode = m.id; });
      });
      seg.appendChild(btn);
    }
    bgAcc.body.appendChild(seg);

    if (bg.mode === 'solid') {
      bgAcc.body.appendChild(
        createColorField('Background Color', bg.color, (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.color = val; }, rec);
        })
      );

      const swatches = document.createElement('div');
      swatches.className = 'swatch-row';
      for (const hex of COLOR_SWATCHES) {
        const sw = document.createElement('button');
        sw.type = 'button';
        sw.className = 'swatch-btn';
        sw.style.backgroundColor = hex;
        sw.title = hex;
        sw.addEventListener('click', () => {
          mutateTargetBg(ctx, (b) => { b.color = hex; });
        });
        swatches.appendChild(sw);
      }
      bgAcc.body.appendChild(swatches);
    }

    if (bg.mode === 'linear' || bg.mode === 'radial') {
      bgAcc.body.appendChild(
        createColorField(bg.mode === 'radial' ? 'Center Color' : 'Start Color', bg.gradientFrom, (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.gradientFrom = val; }, rec);
        })
      );
      bgAcc.body.appendChild(
        createColorField(bg.mode === 'radial' ? 'Outer Color' : 'End Color', bg.gradientTo, (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.gradientTo = val; }, rec);
        })
      );
      if (bg.mode === 'linear') {
        bgAcc.body.appendChild(
          createRangeField('Gradient Angle', bg.gradientAngle ?? 135, 0, 360, 5, '°', (val, rec) => {
            mutateTargetBg(ctx, (b) => { b.gradientAngle = val; }, rec);
          })
        );
      }
    }

    if (bg.mode === 'image') {
      const urlRow = document.createElement('div');
      urlRow.className = 'control-row';
      urlRow.innerHTML = `<label class="control-label">Image URL</label>`;
      const urlInput = document.createElement('input');
      urlInput.type = 'url';
      urlInput.className = 'polaris-input';
      urlInput.placeholder = 'https://images.unsplash.com/…';
      urlInput.value = bg.imageUrl || '';
      urlInput.addEventListener('change', () => {
        mutateTargetBg(ctx, (b) => { b.imageUrl = urlInput.value.trim(); });
      });
      urlRow.appendChild(urlInput);
      bgAcc.body.appendChild(urlRow);

      const fileRow = document.createElement('div');
      fileRow.className = 'control-row';
      fileRow.innerHTML = `<label class="control-label">Upload Image</label>`;
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/*';
      fileInput.className = 'polaris-input';
      fileInput.addEventListener('change', () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => mutateTargetBg(ctx, (b) => { b.imageUrl = String(r.result || ''); });
        r.readAsDataURL(f);
      });
      fileRow.appendChild(fileInput);
      bgAcc.body.appendChild(fileRow);

      const fitRow = document.createElement('div');
      fitRow.className = 'control-row';
      fitRow.innerHTML = `<label class="control-label">Image Fit</label>`;
      const fitSel = document.createElement('select');
      fitSel.className = 'polaris-select';
      for (const opt of [
        { v: 'cover', l: 'Cover (Fill)' },
        { v: 'contain', l: 'Contain' },
        { v: 'repeat', l: 'Tile / Repeat' },
      ]) {
        const o = document.createElement('option');
        o.value = opt.v;
        o.textContent = opt.l;
        if (bg.imageSize === opt.v) o.selected = true;
        fitSel.appendChild(o);
      }
      fitSel.addEventListener('change', () => {
        mutateTargetBg(ctx, (b) => { b.imageSize = fitSel.value; });
      });
      fitRow.appendChild(fitSel);
      bgAcc.body.appendChild(fitRow);
    }

    bgAcc.body.appendChild(
      createRangeField('Color Overlay Scrim', Math.round((bg.scrimOpacity || 0) * 100), 0, 85, 5, '%', (val, rec) => {
        mutateTargetBg(ctx, (b) => { b.scrimOpacity = val / 100; }, rec);
      })
    );
    if ((bg.scrimOpacity || 0) > 0) {
      bgAcc.body.appendChild(
        createColorField('Overlay Color', bg.scrimColor || '#000000', (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.scrimColor = val; }, rec);
        })
      );
    }
  } else {
    const note = document.createElement('div');
    note.className = 'control-label';
    note.style.fontWeight = '400';
    note.textContent =
      ctx.section?.type === 'cloned-site'
        ? 'Enable "Custom" to override the cloned website background with your own color, gradient, or texture.'
        : 'Enable "Custom" to set a gradient, photo, or texture on this section.';
    bgAcc.body.appendChild(note);
  }

  bodyEl.appendChild(bgAcc.details);

  // C. Background Texture Accordion
  if (ctx.isPage || bg.enabled) {
    const tex = bg.texture || { enabled: false, id: 'grain', color: '#1f2937', opacity: 0.12, scale: 24, blendMode: 'normal', customUrl: '' };

    const texToggle = document.createElement('label');
    texToggle.className = 'toggle-label';
    const texCb = document.createElement('input');
    texCb.type = 'checkbox';
    texCb.checked = Boolean(tex.enabled);
    texCb.addEventListener('change', () => {
      mutateTargetBg(ctx, (b) => {
        b.texture.enabled = texCb.checked;
        if (texCb.checked && b.texture.id === 'none' && !b.texture.customUrl) {
          b.texture.id = 'grain';
        }
      });
    });
    texToggle.append(texCb, document.createTextNode('Enable'));

    const texAcc = createAccordion('Background Texture', { open: tex.enabled, rightEl: texToggle });

    if (tex.enabled) {
      const grid = document.createElement('div');
      grid.className = 'texture-grid';

      for (const preset of TEXTURE_PRESETS) {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `texture-card ${!tex.customUrl && tex.id === preset.id ? 'is-active' : ''}`;

        const prev = document.createElement('div');
        prev.className = 'texture-preview';
        const previewStyle = buildTextureLayerStyle({
          enabled: preset.id !== 'none',
          id: preset.id,
          color: '#1e293b',
          opacity: 0.5,
          scale: 16,
          blendMode: 'normal',
        });
        prev.style.backgroundImage = previewStyle.backgroundImage;
        prev.style.backgroundSize = previewStyle.backgroundSize || 'auto';
        prev.style.backgroundRepeat = previewStyle.backgroundRepeat || 'repeat';

        const name = document.createElement('span');
        name.className = 'texture-name';
        name.textContent = preset.name;

        card.append(prev, name);
        card.addEventListener('click', () => {
          mutateTargetBg(ctx, (b) => {
            b.texture.customUrl = '';
            b.texture.id = preset.id;
            if (preset.id === 'none') b.texture.enabled = false;
          });
        });
        grid.appendChild(card);
      }
      texAcc.body.appendChild(grid);

      const customTexRow = document.createElement('div');
      customTexRow.className = 'control-row';
      customTexRow.innerHTML = `<label class="control-label">Custom Texture Tile (PNG/SVG)</label>`;
      const customTexInput = document.createElement('input');
      customTexInput.type = 'file';
      customTexInput.accept = 'image/*';
      customTexInput.className = 'polaris-input';
      customTexInput.addEventListener('change', () => {
        const f = customTexInput.files?.[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => {
          mutateTargetBg(ctx, (b) => {
            b.texture.enabled = true;
            b.texture.customUrl = String(r.result || '');
          });
        };
        r.readAsDataURL(f);
      });
      customTexRow.appendChild(customTexInput);
      texAcc.body.appendChild(customTexRow);

      if (!tex.customUrl) {
        texAcc.body.appendChild(
          createColorField('Texture Ink Color', tex.color, (val, rec) => {
            mutateTargetBg(ctx, (b) => { b.texture.color = val; }, rec);
          })
        );
      }

      texAcc.body.appendChild(
        createRangeField('Opacity', Math.round((tex.opacity ?? 0.14) * 100), 0, 100, 2, '%', (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.texture.opacity = val / 100; }, rec);
        })
      );

      texAcc.body.appendChild(
        createRangeField('Scale / Density', tex.scale ?? 24, 8, 64, 2, 'px', (val, rec) => {
          mutateTargetBg(ctx, (b) => { b.texture.scale = val; }, rec);
        })
      );

      const blendRow = document.createElement('div');
      blendRow.className = 'control-row';
      blendRow.innerHTML = `<label class="control-label">Blend Mode</label>`;
      const blendSel = document.createElement('select');
      blendSel.className = 'polaris-select';
      for (const m of BLEND_MODES) {
        const o = document.createElement('option');
        o.value = m;
        o.textContent = m;
        if (tex.blendMode === m) o.selected = true;
        blendSel.appendChild(o);
      }
      blendSel.addEventListener('change', () => {
        mutateTargetBg(ctx, (b) => { b.texture.blendMode = blendSel.value; });
      });
      blendRow.appendChild(blendSel);
      texAcc.body.appendChild(blendRow);
    }

    bodyEl.appendChild(texAcc.details);
  }

  // D. Section Entrance Animation Accordion
  if (!ctx.isPage && ctx.section) {
    const sec = ctx.section;
    const anim = sec.animation || { type: 'none', duration: 650, delay: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
    const animAcc = createAccordion('Motion & Animation', { open: false });

    const typeRow = document.createElement('div');
    typeRow.className = 'control-row';
    typeRow.innerHTML = `<label class="control-label">Entrance Animation</label>`;
    const typeSel = document.createElement('select');
    typeSel.className = 'polaris-select';
    for (const preset of ANIMATION_PRESETS) {
      const o = document.createElement('option');
      o.value = preset.id;
      o.textContent = preset.label;
      if (anim.type === preset.id) o.selected = true;
      typeSel.appendChild(o);
    }
    typeSel.addEventListener('change', () => {
      mutateTargetSection(sec.id, (t) => {
        if (!t.animation) t.animation = { type: 'none', duration: 650, delay: 0, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
        t.animation.type = typeSel.value;
      });
    });
    typeRow.appendChild(typeSel);
    animAcc.body.appendChild(typeRow);

    if (anim.type !== 'none') {
      animAcc.body.appendChild(
        createRangeField('Duration', anim.duration ?? 650, 200, 1400, 50, 'ms', (val, rec) => {
          mutateTargetSection(sec.id, (t) => { t.animation.duration = val; }, rec);
        })
      );
      animAcc.body.appendChild(
        createRangeField('Delay', anim.delay ?? 0, 0, 600, 50, 'ms', (val, rec) => {
          mutateTargetSection(sec.id, (t) => { t.animation.delay = val; }, rec);
        })
      );
    }

    const replayBtn = document.createElement('button');
    replayBtn.type = 'button';
    replayBtn.className = 'polaris-btn polaris-btn--full';
    replayBtn.textContent = 'Replay Page Animations';
    replayBtn.addEventListener('click', () => store.replayAnimations());
    animAcc.body.appendChild(replayBtn);

    bodyEl.appendChild(animAcc.details);
  }

  // E. Global Theme Tokens OR Section Layout Accordion
  if (ctx.isPage) {
    const themeAcc = createAccordion('Typography & Layout', { open: true });

    const makeFontSelect = (label, currentVal, key) => {
      const row = document.createElement('div');
      row.className = 'control-row';
      row.innerHTML = `<label class="control-label">${label}</label>`;
      const sel = document.createElement('select');
      sel.className = 'polaris-select';
      for (const f of FONT_CHOICES) {
        const o = document.createElement('option');
        o.value = f.value;
        o.textContent = f.label;
        if (currentVal === f.value) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        store.update((s) => { s.theme[key] = sel.value; });
      });
      row.appendChild(sel);
      return row;
    };

    themeAcc.body.appendChild(makeFontSelect('Heading Font', state.theme.fontHeading, 'fontHeading'));
    themeAcc.body.appendChild(makeFontSelect('Body Font', state.theme.fontBody, 'fontBody'));

    const baseScheme = state.schemes[0];
    if (baseScheme) {
      themeAcc.body.appendChild(
        createColorField('Primary Text Color', baseScheme.text, (val, rec) => {
          store.update((s) => { s.schemes[0].text = val; }, { recordHistory: rec });
        })
      );
      themeAcc.body.appendChild(
        createColorField('Primary Accent / Buttons', baseScheme.accent, (val, rec) => {
          store.update((s) => { s.schemes[0].accent = val; }, { recordHistory: rec });
        })
      );
    }

    themeAcc.body.appendChild(
      createRangeField('Page Container Width', state.theme.containerMax, 880, 1440, 20, 'px', (val, rec) => {
        store.update((s) => { s.theme.containerMax = val; }, { recordHistory: rec });
      })
    );

    themeAcc.body.appendChild(
      createRangeField('Card & Button Radius', state.theme.radius, 0, 24, 2, 'px', (val, rec) => {
        store.update((s) => { s.theme.radius = val; }, { recordHistory: rec });
      })
    );

    bodyEl.appendChild(themeAcc.details);
  } else if (ctx.section && ctx.section.type !== 'cloned-site') {
    const sec = ctx.section;
    const layoutAcc = createAccordion('Section Layout', { open: true });

    layoutAcc.body.appendChild(
      createRangeField('Vertical Padding', sec.paddingY, 8, 140, 4, 'px', (val, rec) => {
        mutateTargetSection(sec.id, (t) => { t.paddingY = val; }, rec);
      })
    );

    const alignRow = document.createElement('div');
    alignRow.className = 'control-row';
    alignRow.innerHTML = `<label class="control-label">Content Alignment</label>`;
    const alignSeg = document.createElement('div');
    alignSeg.className = 'segmented segmented--2';
    for (const a of ['left', 'center']) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `segmented-btn ${sec.align === a ? 'is-active' : ''}`;
      btn.textContent = a[0].toUpperCase() + a.slice(1);
      btn.addEventListener('click', () => {
        mutateTargetSection(sec.id, (t) => { t.align = a; });
      });
      alignSeg.appendChild(btn);
    }
    alignRow.appendChild(alignSeg);
    layoutAcc.body.appendChild(alignRow);

    if (sec.type === 'split') {
      const posRow = document.createElement('div');
      posRow.className = 'control-row';
      posRow.innerHTML = `<label class="control-label">Media Placement</label>`;
      const posSeg = document.createElement('div');
      posSeg.className = 'segmented segmented--2';
      for (const p of ['left', 'right']) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `segmented-btn ${sec.mediaPosition === p ? 'is-active' : ''}`;
        btn.textContent = p === 'left' ? 'Image Left' : 'Image Right';
        btn.addEventListener('click', () => {
          mutateTargetSection(sec.id, (t) => { t.mediaPosition = p; });
        });
        posSeg.appendChild(btn);
      }
      posRow.appendChild(posSeg);
      layoutAcc.body.appendChild(posRow);
    }

    bodyEl.appendChild(layoutAcc.details);
  }
}
