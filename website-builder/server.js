/**
 * SiteFrame Studio Local Server + Full-Fidelity Website Cloner & Asset Proxy
 * Preserves CSS @keyframes, Webflow IX2, GSAP, ES Module scripts, fonts, and videos.
 *
 * Usage:
 *   node website-builder/server.js
 *   Open http://localhost:4173
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';

const PORT = Number(process.env.PORT) || 4173;
const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));

// In-memory store of cloned HTML documents served at /api/cloned-doc/:id
const clonedDocs = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

const BLOCKED_SCRIPT_PATTERNS = [
  /recaptcha/i,
  /googletagmanager/i,
  /google-analytics/i,
  /gtag\/js/i,
  /facebook\.net/i,
  /fbevents/i,
  /hotjar/i,
  /clarity\.ms/i,
  /intercom/i,
  /segment\.com/i,
  /doubleclick/i,
  /intellimize/i,
];

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    ...extra,
  };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, corsHeaders({
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  }));
  res.end(body);
}

function readRequestBody(req, maxBytes = 1024 * 512) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function resolveUrlSafe(rawUrl, baseUrl) {
  if (!rawUrl) return rawUrl;
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('#') ||
    trimmed.startsWith('javascript:')
  ) {
    return trimmed;
  }
  try {
    return new URL(trimmed, baseUrl).href;
  } catch {
    return trimmed;
  }
}

function rewriteCssUrls(cssText, cssBaseUrl) {
  return cssText
    .replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (match, quote, rawPath) => {
      const resolved = resolveUrlSafe(rawPath, cssBaseUrl);
      return `url("${resolved}")`;
    })
    .replace(/@import\s+(?:url\()?(['"])([^'"]+)\1\)?/gi, (match, quote, rawPath) => {
      const resolved = resolveUrlSafe(rawPath, cssBaseUrl);
      return `@import url("${resolved}")`;
    });
}

function rewriteDocumentHtml(rawHtml, finalUrl, cloneId) {
  let out = rawHtml;

  // Remove any existing <base> tag so we control URL resolution cleanly
  out = out.replace(/<base\b[^>]*>/gi, '');

  // Remove tracking / recaptcha scripts that fail or throw errors on localhost
  out = out.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, inner) => {
    const srcMatch = attrs.match(/\bsrc\s*=\s*(["'])([^"']+)\1/i);
    if (srcMatch) {
      const absSrc = resolveUrlSafe(srcMatch[2], finalUrl);
      if (BLOCKED_SCRIPT_PATTERNS.some((re) => re.test(absSrc))) {
        return '';
      }
      // Proxy JS scripts through localhost so ES modules & crossorigin="anonymous" never hit CORS errors
      const proxied = `/api/proxy?url=${encodeURIComponent(absSrc)}`;
      const cleanedAttrs = attrs
        .replace(/\bsrc\s*=\s*(["'])([^"']+)\1/i, `src="${proxied}"`)
        .replace(/\bintegrity\s*=\s*(["'])[^"']*\1/gi, '')
        .replace(/\bcrossorigin(?:\s*=\s*(["'])[^"']*\1)?/gi, '');
      return `<script${cleanedAttrs}>${inner}</script>`;
    }
    if (BLOCKED_SCRIPT_PATTERNS.some((re) => re.test(inner))) {
      return '';
    }
    return full;
  });

  // Rewrite stylesheet <link> tags to proxy CSS (with rewritten url() paths) and strip integrity checks
  out = out.replace(/<link\b([^>]*)>/gi, (full, attrs) => {
    const hrefMatch = attrs.match(/\bhref\s*=\s*(["'])([^"']+)\1/i);
    if (!hrefMatch) return full;
    const absHref = resolveUrlSafe(hrefMatch[2], finalUrl);
    const isStylesheet =
      /\brel\s*=\s*["'][^"']*stylesheet[^"']*["']/i.test(attrs) ||
      (/\brel\s*=\s*["'][^"']*preload[^"']*["']/i.test(attrs) && /\bas\s*=\s*["']style["']/i.test(attrs));

    const targetHref = isStylesheet
      ? `/api/proxy?url=${encodeURIComponent(absHref)}&type=css`
      : absHref;

    const cleaned = attrs
      .replace(/\bhref\s*=\s*(["'])([^"']+)\1/i, `href="${targetHref}"`)
      .replace(/\bintegrity\s*=\s*(["'])[^"']*\1/gi, '')
      .replace(/\bcrossorigin(?:\s*=\s*(["'])[^"']*\1)?/gi, '');
    return `<link${cleaned}>`;
  });

  // Rewrite src, poster, srcset on images, videos, sources
  out = out.replace(/\b(src|poster)\s*=\s*(["'])([^"']+)\2/gi, (match, attr, quote, val) => {
    if (val.startsWith('/api/proxy?')) return match;
    const resolved = resolveUrlSafe(val, finalUrl);
    return `${attr}=${quote}${resolved}${quote}`;
  });

  out = out.replace(/\bsrcset\s*=\s*(["'])([^"']+)\1/gi, (match, quote, val) => {
    const rewritten = val
      .split(',')
      .map((entry) => {
        const parts = entry.trim().split(/\s+/);
        if (!parts[0]) return entry;
        parts[0] = resolveUrlSafe(parts[0], finalUrl);
        return parts.join(' ');
      })
      .join(', ');
    return `srcset=${quote}${rewritten}${quote}`;
  });

  // Rewrite inline <style> url() paths
  out = out.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (full, attrs, css) => {
    return `<style${attrs}>${rewriteCssUrls(css, finalUrl)}</style>`;
  });

  // Rewrite inline style="...url(...)..."
  out = out.replace(/\bstyle\s*=\s*(["'])([^"']*url\([^"']*)\1/gi, (match, quote, styleVal) => {
    return `style=${quote}${rewriteCssUrls(styleVal, finalUrl)}${quote}`;
  });

  // Inject <base>, live background/texture override bridge, and ResizeObserver height sync
  const bridgeHead = `
    <base href="${finalUrl}" />
    <style id="sf-live-bg-override"></style>
    <script>
      (function () {
        // Listen for live background/texture overrides from SiteFrame Inspector without reloading!
        window.addEventListener('message', function (ev) {
          if (!ev.data || ev.data.type !== 'sf-apply-bg') return;
          var styleEl = document.getElementById('sf-live-bg-override');
          if (styleEl) styleEl.textContent = ev.data.css || '';
        });

        function postHeight() {
          var h = Math.max(
            document.body ? document.body.scrollHeight : 0,
            document.documentElement ? document.documentElement.scrollHeight : 0
          );
          if (h > 300) {
            window.parent.postMessage({ type: 'sf-clone-height', cloneId: ${JSON.stringify(cloneId)}, height: h }, '*');
          }
        }
        window.addEventListener('load', function () {
          postHeight();
          document.querySelectorAll('video').forEach(function (v) {
            v.muted = true;
            v.playsInline = true;
            v.play && v.play().catch(function () {});
          });
          if ('ResizeObserver' in window && document.body) {
            new ResizeObserver(postHeight).observe(document.body);
          }
        });
        setTimeout(postHeight, 400);
        setTimeout(postHeight, 1500);
      })();
    </script>
  `;

  if (/<head\b[^>]*>/i.test(out)) {
    out = out.replace(/<head\b[^>]*>/i, (m) => `${m}\n${bridgeHead}`);
  } else {
    out = `${bridgeHead}\n${out}`;
  }

  return out;
}

function extractKeyframesCount(text) {
  const names = new Set();
  const re = /@(?:-[a-z]+-)?keyframes\s+([a-zA-Z0-9_-]+)/gi;
  let m;
  while ((m = re.exec(text)) !== null) names.add(m[1]);
  return names.size;
}

async function fetchWithTimeout(targetUrl, timeoutMs = 14000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(targetUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,text/css,application/javascript,*/*;q=0.8',
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function cloneWebsiteFromUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl.startsWith('http') ? rawUrl : `https://${rawUrl}`);
  } catch {
    throw new Error('Please enter a valid http:// or https:// URL.');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only http:// and https:// URLs are supported.');
  }

  const response = await fetchWithTimeout(parsed.href, 15000);
  if (!response.ok) {
    throw new Error(`Target site responded with HTTP ${response.status} ${response.statusText}`);
  }

  const finalUrl = response.url || parsed.href;
  const rawHtml = await response.text();
  const titleMatch = rawHtml.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : parsed.hostname;

  const cloneId = `cl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const fullDocumentHtml = rewriteDocumentHtml(rawHtml, finalUrl, cloneId);

  // Store on server so iframe can load it from a real HTTP origin (/api/cloned-doc/:id)
  clonedDocs.set(cloneId, fullDocumentHtml);
  if (clonedDocs.size > 20) {
    const oldestKey = clonedDocs.keys().next().value;
    clonedDocs.delete(oldestKey);
  }

  const scriptCount = (fullDocumentHtml.match(/<script\b/gi) || []).length;
  const stylesheetCount = (fullDocumentHtml.match(/type=css/gi) || []).length;
  const inlineKeyframes = extractKeyframesCount(rawHtml);

  return {
    cloneId,
    previewUrl: `/api/cloned-doc/${cloneId}`,
    sourceUrl: finalUrl,
    hostname: new URL(finalUrl).hostname,
    title,
    fullDocumentHtml,
    stats: {
      stylesheetsFetched: stylesheetCount,
      scriptsPreserved: scriptCount,
      keyframesDetected: inlineKeyframes,
    },
  };
}

async function handleProxy(reqUrl, res) {
  const parsed = new URL(reqUrl, `http://localhost:${PORT}`);
  const target = parsed.searchParams.get('url');
  const typeHint = parsed.searchParams.get('type');
  if (!target) {
    res.writeHead(400, corsHeaders());
    res.end('Missing url parameter');
    return;
  }

  try {
    const upstream = await fetchWithTimeout(target, 12000);
    if (!upstream.ok) {
      res.writeHead(upstream.status, corsHeaders());
      res.end('');
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    if (typeHint === 'css' || contentType.includes('text/css')) {
      const cssText = await upstream.text();
      const rewritten = rewriteCssUrls(cssText, upstream.url || target);
      res.writeHead(200, corsHeaders({ 'Content-Type': 'text/css; charset=utf-8' }));
      res.end(rewritten);
      return;
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.writeHead(200, corsHeaders({ 'Content-Type': contentType }));
    res.end(buf);
  } catch {
    res.writeHead(502, corsHeaders());
    res.end('');
  }
}

function serveStaticFile(reqPath, res) {
  let cleanPath = reqPath.split('?')[0];
  if (cleanPath === '/') cleanPath = '/index.html';

  const filePath = path.normalize(path.join(ROOT_DIR, cleanPath));
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, corsHeaders());
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/api/clone-url') {
    try {
      const raw = await readRequestBody(req);
      const { url } = JSON.parse(raw || '{}');
      if (!url) return sendJson(res, 400, { error: 'Missing "url" in request body.' });
      const result = await cloneWebsiteFromUrl(url);
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 422, { error: err.message || 'Failed to clone website.' });
    }
  }

  if (req.method === 'GET' && req.url.startsWith('/api/cloned-doc/')) {
    const id = req.url.slice('/api/cloned-doc/'.length).split('?')[0];
    const html = clonedDocs.get(id);
    if (!html) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<p style="font-family:sans-serif;padding:24px">Cloned session expired. Please click Clone URL again.</p>');
      return;
    }
    res.writeHead(200, corsHeaders({ 'Content-Type': 'text/html; charset=utf-8' }));
    res.end(html);
    return;
  }

  if (req.method === 'GET' && req.url.startsWith('/api/proxy?')) {
    return handleProxy(req.url, res);
  }

  if (req.method === 'GET' && req.url === '/api/health') {
    return sendJson(res, 200, { ok: true, clonerReady: true });
  }

  serveStaticFile(req.url || '/', res);
});

server.listen(PORT, () => {
  console.log(`SiteFrame Studio running at http://localhost:${PORT}`);
  console.log(`URL Cloner + Animation Proxy ready at http://localhost:${PORT}/api/clone-url`);
});
