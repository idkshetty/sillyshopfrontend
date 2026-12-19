import { backendURL } from './backend-config.js';
import { POLICY_DEFAULTS } from './policy-defaults.js';

const guideKey = document.body?.dataset?.guideKey || '';

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderBlockLines(lines) {
  const out = [];
  let listItems = [];
  const flushList = () => {
    if (!listItems.length) return;
    out.push(`<ul class="guide-live-list">${listItems.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`);
    listItems = [];
  };
  for (const line of lines) {
    if (line.startsWith('•') || line.startsWith('- ')) {
      listItems.push(line.replace(/^[•-]\s*/, '').trim());
    } else {
      flushList();
      out.push(`<p>${esc(line)}</p>`);
    }
  }
  flushList();
  return out.join('');
}

async function applyPublishedGuideContent() {
  if (!guideKey) return;
  let data;
  try {
    const res = await fetch(backendURL('/public-store'), { cache: 'no-store' });
    if (!res.ok) return;
    data = await res.json();
  } catch {
    return;
  }

  const pages = data?.content?.pages;
  if (!pages || typeof pages !== 'object') return;

  const publishedTitle = String(pages[guideKey + 'Title'] || '').trim();
  const publishedBody = String(pages[guideKey + 'Body'] || '').trim();
  const defaultBody = String(POLICY_DEFAULTS[guideKey + 'Body'] || '').trim();

  if (publishedTitle) {
    const h1 = document.querySelector('.policy-hero-header h1');
    if (h1 && h1.textContent.trim() !== publishedTitle) {
      h1.textContent = publishedTitle;
      document.title = `${publishedTitle} | hehe.cafe`;
    }
  }

  // Only replace the static editorial sections when admin has customized the guide body.
  if (!publishedBody || publishedBody === defaultBody) return;

  const mainCol = document.querySelector('.policy-main-col');
  const catalogSec = document.getElementById('catalogue');
  const faqSec = document.getElementById('faq');
  if (!mainCol) return;

  const blocks = publishedBody.split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  if (!blocks.length) return;

  const customSections = [];
  const tocEntries = [];
  blocks.forEach((block, idx) => {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const first = lines[0];
    const isHeading = lines.length >= 2 && first.length <= 90 && !first.startsWith('•') && !first.startsWith('- ') && !/[.:]$/.test(first);
    const secId = `guide-live-sec-${idx + 1}`;
    const sec = document.createElement('section');
    sec.id = secId;
    sec.className = 'guide-sec';
    if (isHeading) {
      tocEntries.push({ id: secId, label: first });
      sec.innerHTML = `<p class="sec-kicker">${String(tocEntries.length).padStart(2, '0')} / Studio Guide</p><h2>${esc(first)}</h2>${renderBlockLines(lines.slice(1))}`;
    } else {
      sec.innerHTML = renderBlockLines(lines);
    }
    customSections.push(sec);
  });

  // Remove old static editorial sections while preserving #catalogue and #faq nodes intact.
  mainCol.querySelectorAll('.guide-sec').forEach(el => {
    if (el !== catalogSec && el !== faqSec) el.remove();
  });

  const anchor = catalogSec || faqSec || null;
  if (anchor) {
    // Insert first block (overview) before #catalogue, remaining blocks after #catalogue (before #faq).
    const firstSec = customSections.shift();
    if (firstSec) mainCol.insertBefore(firstSec, anchor);
    const afterAnchor = faqSec && anchor === catalogSec ? faqSec : null;
    for (const sec of customSections) {
      if (afterAnchor) mainCol.insertBefore(sec, afterAnchor);
      else mainCol.append(sec);
    }
  } else {
    for (const sec of customSections) mainCol.append(sec);
  }

  // Rebuild sticky TOC to match published headings + preserved sections.
  const tocHost = document.querySelector('.policy-toc-chips');
  if (tocHost) {
    const allToc = [...tocEntries];
    if (catalogSec) allToc.splice(Math.min(1, allToc.length), 0, { id: 'catalogue', label: 'Live Catalogue' });
    if (faqSec) allToc.push({ id: 'faq', label: 'FAQ' });
    tocHost.innerHTML = allToc
      .map((item, i) => `<a class="policy-toc-chip" href="#${esc(item.id)}"><span>${esc(item.label)}</span><span class="policy-toc-num">${String(i + 1).padStart(2, '0')}</span></a>`)
      .join('');
  }
}

void applyPublishedGuideContent();
