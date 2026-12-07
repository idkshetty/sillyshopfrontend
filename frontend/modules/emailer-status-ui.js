import { escapeHTML as e } from '../commerce.js';

const STATE_LABELS = {
  sent: 'Sent',
  pending: 'Queued',
  mailforge_queued: 'Queued on Pi',
  awaiting_review: 'Awaiting Pi review',
  sending: 'Sending',
  manual_review: 'Manual review',
  skipped: 'Skipped (unverified)',
  cancelled: 'Cancelled'
};

function fmtIst(ms) {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '—';
  }
}

export function mountEmailerStatusTab(container, { load, onOpenOrder }) {
  if (!container) return { destroy() {} };
  let destroyed = false;
  let loading = true;
  let error = '';
  let filter = 'all';
  let query = '';
  let data = null;

  async function refresh() {
    loading = true;
    error = '';
    render();
    try {
      const res = await load();
      if (destroyed) return;
      data = res || null;
    } catch (err) {
      if (destroyed) return;
      error = err?.message || 'Could not load emailer status.';
    } finally {
      loading = false;
      if (!destroyed) render();
    }
  }

  function filteredEvents() {
    const list = Array.isArray(data?.events) ? data.events : [];
    const q = String(query || '').trim().toLowerCase();
    return list.filter(ev => {
      if (filter === 'queued' && !['pending', 'mailforge_queued', 'sending'].includes(ev.state)) return false;
      if (filter === 'awaiting_review' && ev.state !== 'awaiting_review') return false;
      if (filter === 'sent' && ev.state !== 'sent') return false;
      if (filter === 'manual_review' && ev.state !== 'manual_review') return false;
      if (filter === 'other' && !['skipped', 'cancelled'].includes(ev.state)) return false;
      if (!q) return true;
      const hay = [ev.requestId, ev.requestId?.slice(0, 8), ev.recipient, ev.customerName, ev.kind, ev.subject, ev.lastError]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  function render() {
    if (destroyed) return;
    if (loading && !data) {
      container.innerHTML = `<div class="admin-title"><div><h1>Emailer &amp; queue</h1><p>Checking outbox status, MailForge Pi heartbeat, and per-order delivery logs…</p></div></div>`;
      return;
    }

    const em = data?.emailer || {};
    const c = data?.counts || {};
    const queuedCount = (c.pending || 0) + (c.mailforge_queued || 0) + (c.sending || 0);
    const otherCount = (c.skipped || 0) + (c.cancelled || 0);
    const statusText = !em.enabled
      ? 'Paused (EMAIL_ENABLED=false)'
      : !em.configured
        ? 'Degraded (credentials missing)'
        : em.provider === 'mailforge'
          ? (em.bridgeOnline ? 'Operational · MailForge Pi online' : 'Degraded · MailForge Pi offline')
          : `Operational · ${em.provider || 'smtp'}`;
    const statusPillCls = !em.enabled ? 'is-unpaid' : (!em.configured || (em.provider === 'mailforge' && !em.bridgeOnline) || (c.manual_review || 0) > 0) ? 'is-unpaid' : 'is-paid';
    const pollInfo = em.provider === 'mailforge'
      ? (em.lastBridgePullAt ? `Last Pi poll: ${fmtIst(Date.parse(em.lastBridgePullAt))} (${em.bridgeAgeMin ?? 0}m ago)` : 'No Pi bridge poll recorded yet')
      : `Provider: ${em.provider || 'gmail'}`;

    const rows = filteredEvents();

    container.innerHTML = `<div class="admin-title">
        <div>
          <h1>Emailer &amp; queue</h1>
          <p>Real-time health of the transactional emailer and per-order / per-recipient delivery status.</p>
        </div>
        <div class="admin-title-actions">
          <button type="button" class="button outline small" data-emailer-refresh ${loading ? 'disabled' : ''}>${loading ? 'Refreshing…' : 'Refresh'}</button>
        </div>
      </div>

      ${error ? `<div class="notice error" role="alert" style="margin-bottom:14px">${e(error)}</div>` : ''}

      <section class="card" style="padding:18px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <span class="status-pill ${statusPillCls}">${e(statusText)}</span>
            <p class="small muted" style="margin:8px 0 0">${e(pollInfo)}</p>
          </div>
          <div class="small muted">Provider: <strong>${e(em.provider || 'unknown')}</strong> · Enabled: <strong>${em.enabled ? 'Yes' : 'No'}</strong></div>
        </div>
      </section>

      <div class="stats-grid" style="margin-bottom:16px">
        <div class="stat"><span>Sent</span><strong>${c.sent || 0}</strong></div>
        <div class="stat"><span>Queued / Sending</span><strong>${queuedCount}</strong></div>
        <div class="stat"><span>Awaiting Pi review</span><strong>${c.awaiting_review || 0}</strong></div>
        <div class="stat"><span>Manual review</span><strong>${c.manual_review || 0}</strong></div>
      </div>

      <div class="orders-filter-bar" style="margin-bottom:14px">
        <div class="orders-search-row">
          <input id="emailer-search-input" type="search" placeholder="Search by order #, recipient email, customer name, or error…" value="${e(query)}">
        </div>
        <div class="orders-filter-chips" role="group" aria-label="Filter email events">
          ${[
            ['all', 'All', c.total || 0],
            ['queued', 'Queued', queuedCount],
            ['awaiting_review', 'Awaiting review', c.awaiting_review || 0],
            ['sent', 'Sent', c.sent || 0],
            ['manual_review', 'Manual review', c.manual_review || 0],
            ['other', 'Skipped / Cancelled', otherCount]
          ].map(([k, lbl, cnt]) => `<button type="button" class="orders-filter-chip ${filter === k ? 'is-active' : ''}" data-emailer-filter="${k}">${e(lbl)} <span>${cnt}</span></button>`).join('')}
        </div>
      </div>

      <section class="card" style="padding:0;overflow:auto">
        ${rows.length ? `<table class="admin-table" style="width:100%;border-collapse:collapse;font-size:0.88rem">
          <thead>
            <tr>
              <th style="text-align:left;padding:10px 12px">Order</th>
              <th style="text-align:left;padding:10px 12px">Audience</th>
              <th style="text-align:left;padding:10px 12px">Recipient</th>
              <th style="text-align:left;padding:10px 12px">Type</th>
              <th style="text-align:left;padding:10px 12px">Status</th>
              <th style="text-align:left;padding:10px 12px">Attempts</th>
              <th style="text-align:left;padding:10px 12px">Updated (IST)</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(ev => {
              const ref = ev.requestId ? `#${ev.requestId.slice(0, 8).toUpperCase()}` : '—';
              const pill = ev.state === 'sent' ? 'is-paid' : ev.state === 'manual_review' ? 'is-unpaid' : 'is-refunded';
              const ts = ev.sentAt || ev.createdAt;
              return `<tr style="border-top:1px solid #ece6dc">
                <td style="padding:10px 12px;white-space:nowrap">${ev.requestId ? `<button type="button" class="text-link" data-emailer-order="${e(ev.requestId)}">${e(ref)}</button>` : '—'}</td>
                <td style="padding:10px 12px">${ev.audience === 'admin' ? 'Admin alert' : 'Customer'}</td>
                <td style="padding:10px 12px">
                  <div>${e(ev.recipient || '—')}</div>
                  ${ev.customerName && ev.audience !== 'admin' ? `<div class="small muted">${e(ev.customerName)}</div>` : ''}
                </td>
                <td style="padding:10px 12px">${e(ev.kind)}${ev.orderStatus ? ` <span class="small muted">(${e(ev.orderStatus)})</span>` : ''}</td>
                <td style="padding:10px 12px">
                  <span class="status-pill ${pill}">${e(STATE_LABELS[ev.state] || ev.state)}</span>
                  ${ev.lastError ? `<div class="small muted" style="margin-top:4px">${e(ev.lastError)}</div>` : ''}
                </td>
                <td style="padding:10px 12px">${ev.attempts}</td>
                <td style="padding:10px 12px;white-space:nowrap">${e(fmtIst(ts))}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>` : '<p class="muted" style="padding:20px;margin:0">No matching email outbox events found.</p>'}
      </section>`;

    container.querySelector('[data-emailer-refresh]')?.addEventListener('click', () => { void refresh(); });
    container.querySelectorAll('[data-emailer-filter]').forEach(btn => {
      btn.addEventListener('click', () => { filter = btn.dataset.emailerFilter || 'all'; render(); });
    });
    const searchInput = container.querySelector('#emailer-search-input');
    searchInput?.addEventListener('input', () => {
      query = searchInput.value;
      const pos = searchInput.selectionStart;
      render();
      const nextIn = container.querySelector('#emailer-search-input');
      if (nextIn) {
        nextIn.focus();
        try { nextIn.setSelectionRange(pos, pos); } catch {}
      }
    });
    container.querySelectorAll('[data-emailer-order]').forEach(btn => {
      btn.addEventListener('click', () => onOpenOrder?.(btn.dataset.emailerOrder));
    });
  }

  void refresh();
  return { destroy() { destroyed = true; } };
}
