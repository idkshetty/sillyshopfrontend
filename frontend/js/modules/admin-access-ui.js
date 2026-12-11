import { escapeHTML as e } from '../commerce.js';

function cleanEmail(val = '') {
  return String(val || '').trim().toLowerCase();
}

export function mountAdminAccessTab(container, { load, save, toast }) {
  if (!container) return { destroy() {} };
  let destroyed = false;
  let loading = true;
  let saving = false;
  let error = '';
  let state = {
    masterEmail: '',
    admins: [],
    isMasterAdmin: false,
    envBootstrapActive: true,
    updatedAt: 0
  };
  let newEmail = '';
  let newLabel = '';
  let newNotify = true;

  async function refresh() {
    loading = true;
    error = '';
    render();
    try {
      const res = await load();
      if (destroyed) return;
      state = {
        masterEmail: cleanEmail(res?.masterEmail || ''),
        admins: Array.isArray(res?.admins) ? res.admins.map(a => ({ ...a })) : [],
        isMasterAdmin: Boolean(res?.isMasterAdmin),
        envBootstrapActive: Boolean(res?.envBootstrapActive),
        updatedAt: Number(res?.updatedAt || 0)
      };
    } catch (err) {
      if (destroyed) return;
      error = err?.message || 'Could not load administrator team configuration.';
    } finally {
      loading = false;
      if (!destroyed) render();
    }
  }

  async function handleSave() {
    if (!state.isMasterAdmin || saving) return;
    saving = true;
    error = '';
    render();
    try {
      const res = await save({
        masterEmail: state.masterEmail,
        admins: state.admins
      });
      if (destroyed) return;
      state = {
        masterEmail: cleanEmail(res?.masterEmail || state.masterEmail),
        admins: Array.isArray(res?.admins) ? res.admins.map(a => ({ ...a })) : state.admins,
        isMasterAdmin: Boolean(res?.isMasterAdmin),
        envBootstrapActive: false,
        updatedAt: Number(res?.updatedAt || Date.now())
      };
      toast?.('Administrator access & order alert list saved.');
    } catch (err) {
      if (destroyed) return;
      error = err?.message || 'Could not save administrator access.';
    } finally {
      saving = false;
      if (!destroyed) render();
    }
  }

  function render() {
    if (destroyed) return;
    if (loading) {
      container.innerHTML = `<div class="admin-title"><div><h1>Team &amp; access</h1><p>Loading administrator accounts and order notification recipients…</p></div></div>`;
      return;
    }
    const readOnly = !state.isMasterAdmin;
    const updatedLabel = state.updatedAt
      ? `Last saved ${new Date(state.updatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`
      : 'Using environment bootstrap defaults until saved';

    container.innerHTML = `<div class="admin-title">
        <div>
          <h1>Team &amp; access</h1>
          <p>Manage verified Google/email accounts with Admin panel access and choose who receives paid order email alerts.</p>
        </div>
        <div class="admin-title-actions">
          ${state.isMasterAdmin ? '<span class="master-admin-pill">Master Admin</span>' : ''}
          <button type="button" class="button outline small" data-access-action="refresh" ${saving ? 'disabled' : ''}>Refresh</button>
        </div>
      </div>

      ${error ? `<div class="notice error" role="alert" style="margin-bottom:14px">${e(error)}</div>` : ''}
      ${readOnly ? '<div class="notice" style="margin-bottom:14px"><strong>View-only:</strong> Only the Master Admin can add, remove, or change administrator permissions.</div>' : ''}

      <section class="card" style="padding:18px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
          <div>
            <p class="eyebrow" style="margin:0 0 4px">Primary Owner</p>
            <strong style="font-size:1.05rem">${e(state.masterEmail || 'Not set (configure MASTER_ADMIN_EMAIL env)')}</strong>
            <p class="small muted" style="margin:4px 0 0">${e(updatedLabel)}</p>
          </div>
          ${state.envBootstrapActive ? '<span class="status-pill is-unpaid">Env bootstrap active</span>' : '<span class="status-pill is-paid">Saved in database</span>'}
        </div>
      </section>

      <section class="card" style="padding:18px;margin-bottom:16px">
        <h2 style="margin:0 0 12px;font-size:1.05rem">Administrators (${state.admins.length}/25)</h2>
        <div class="admin-access-list" style="display:grid;gap:10px">
          ${state.admins.map((item, idx) => {
            const isMaster = cleanEmail(item.email) === state.masterEmail;
            return `<div class="admin-access-row" data-idx="${idx}" style="display:grid;grid-template-columns:minmax(200px,1.3fr) minmax(140px,1fr) auto auto;gap:10px;align-items:center;padding:12px;border:1px solid #e2ddd2;border-radius:12px;background:#fff">
              <div>
                <div style="font-weight:600;word-break:break-all">${e(item.email)}</div>
                <div class="small muted">${isMaster ? 'Master Admin (locked)' : 'Studio Admin'}</div>
              </div>
              <label class="field" style="margin:0">
                <span class="sr-only">Display label</span>
                <input type="text" maxlength="60" placeholder="Role / name label" value="${e(item.label || '')}" data-access-label="${idx}" ${readOnly || saving ? 'disabled' : ''}>
              </label>
              <label class="checkbox" style="margin:0;white-space:nowrap">
                <input type="checkbox" data-access-notify="${idx}" ${item.notifyOnOrder !== false ? 'checked' : ''} ${readOnly || saving ? 'disabled' : ''}>
                <span>Order email alerts</span>
              </label>
              <button type="button" class="button outline small danger-button" data-access-remove="${idx}" ${readOnly || saving || isMaster ? 'disabled' : ''} title="${isMaster ? 'Master Admin cannot be removed' : 'Remove administrator'}">${isMaster ? 'Locked' : 'Remove'}</button>
            </div>`;
          }).join('')}
        </div>

        ${!readOnly ? `<form data-access-add-form style="display:grid;grid-template-columns:minmax(220px,1.4fr) minmax(140px,1fr) auto auto;gap:10px;align-items:end;margin-top:16px;padding-top:16px;border-top:1px solid #e2ddd2">
          <label class="field" style="margin:0"><span>Add admin email</span><input type="email" required placeholder="teammate@example.com" value="${e(newEmail)}" data-access-new-email></label>
          <label class="field" style="margin:0"><span>Label (optional)</span><input type="text" maxlength="60" placeholder="e.g. Studio ops" value="${e(newLabel)}" data-access-new-label></label>
          <label class="checkbox" style="margin:0 0 8px"><input type="checkbox" data-access-new-notify ${newNotify ? 'checked' : ''}><span>Order alerts</span></label>
          <button type="submit" class="button outline small" ${saving ? 'disabled' : ''}>+ Add to list</button>
        </form>` : ''}

        ${!readOnly ? `<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:18px">
          <button type="button" class="button" data-access-action="save" ${saving ? 'disabled' : ''}>${saving ? 'Saving…' : 'Save team & access'}</button>
        </div>` : ''}
      </section>`;

    container.querySelector('[data-access-action="refresh"]')?.addEventListener('click', () => { void refresh(); });
    container.querySelector('[data-access-action="save"]')?.addEventListener('click', () => { void handleSave(); });

    container.querySelectorAll('[data-access-label]').forEach(input => {
      input.addEventListener('input', () => {
        const i = Number(input.dataset.accessLabel);
        if (state.admins[i]) state.admins[i].label = input.value;
      });
    });

    container.querySelectorAll('[data-access-notify]').forEach(cb => {
      cb.addEventListener('change', () => {
        const i = Number(cb.dataset.accessNotify);
        if (state.admins[i]) state.admins[i].notifyOnOrder = cb.checked;
      });
    });

    container.querySelectorAll('[data-access-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.accessRemove);
        const item = state.admins[i];
        if (!item || cleanEmail(item.email) === state.masterEmail) return;
        state.admins.splice(i, 1);
        render();
      });
    });

    const addForm = container.querySelector('[data-access-add-form]');
    addForm?.addEventListener('submit', ev => {
      ev.preventDefault();
      const emailIn = container.querySelector('[data-access-new-email]');
      const labelIn = container.querySelector('[data-access-new-label]');
      const notifyIn = container.querySelector('[data-access-new-notify]');
      const email = cleanEmail(emailIn?.value || '');
      const label = String(labelIn?.value || '').trim().slice(0, 60);
      const notifyOnOrder = notifyIn ? notifyIn.checked : true;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
        error = 'Enter a valid email address.';
        render();
        return;
      }
      if (state.admins.some(a => cleanEmail(a.email) === email)) {
        error = `${email} is already in the administrator list.`;
        render();
        return;
      }
      if (state.admins.length >= 25) {
        error = 'Maximum 25 administrators supported.';
        render();
        return;
      }
      error = '';
      state.admins.push({ email, label, notifyOnOrder, addedAt: Date.now(), addedBy: state.masterEmail });
      newEmail = '';
      newLabel = '';
      newNotify = true;
      render();
    });
  }

  void refresh();
  return { destroy() { destroyed = true; } };
}
