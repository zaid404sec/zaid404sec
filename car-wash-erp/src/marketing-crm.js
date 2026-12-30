(() => {
  'use strict';
  const TABLE_LEADS = 'marketing_leads';
  const TABLE_LOGS = 'agent_activity_logs';
  const state = {
    workspace: null,
    filter: 'Interested',
    leads: [],
    drafts: [],
    draftSchemaReady: false,
    campaigns: [],
    campaignSchemaReady: false,
    campaignCopyStatus: '',
    logs: [],
    kpis: { enquiries: 0, drafts: 0, interested: 0, bookings: 0, queued: 0, accepted: 0, delivered: 0, failed: 0 },
    loading: false,
    error: '',
    backendSchemaReady: false,
    dataStatus: 'Not checked',
    realtime: 'Disconnected',
    unsubscribe: [],
    busy: new Set(),
    lastLoadedAt: null,
    runner: { pair: null, token: '', webhookUrl: '', busy: false, error: '', statusKnown: false }
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[ch]));
  const dateKeyIST = date => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(date);
  const localDayRange = () => {
    const today = dateKeyIST(new Date());
    const start = new Date(today + 'T00:00:00+05:30').toISOString();
    const nextDay = new Date(new Date(start).getTime() + 86400000).toISOString();
    return { start, nextDay };
  };
  const formatIST = value => {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-IN', {
      timeZone:'Asia/Kolkata', day:'2-digit', month:'short',
      hour:'2-digit', minute:'2-digit'
    }).format(date);
  };
  function normalisePhone(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.length === 10 && /^[6-9]/.test(digits)) digits = '91' + digits;
    if (digits.length === 11 && digits.startsWith('0')) digits = '91' + digits.slice(1);
    if (digits.length < 8 || digits.length > 15) return '';
    return digits;
  }
  async function context() {
    const cloud = window.WashDeskCloud;
    if (typeof cloud?.getApiContext !== 'function') {
      throw new Error('The shared Prime Auto Care cloud module is not ready. Update the app and reopen it.');
    }
    const ctx = await cloud.getApiContext();
    if (!ctx?.url || !ctx?.anonKey || !ctx?.accessToken || !ctx?.workspace?.workspace_id) {
      throw new Error('Sign in and reconnect this device to the Prime Auto Care shared workspace.');
    }
    if (ctx.workspace.role !== 'owner') {
      throw new Error('AI Marketing & CRM is available to the Workspace Owner only.');
    }
    return ctx;
  }
  async function rest(table, query, options = {}) {
    const ctx = options.ctx || await context();
    const headers = {
      apikey: ctx.anonKey,
      Authorization: 'Bearer ' + ctx.accessToken,
      Accept: 'application/json'
    };
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      headers.Prefer = options.prefer || 'return=representation';
    } else if (options.count) {
      headers.Prefer = 'count=exact';
      headers.Range = '0-0';
    }
    const url = ctx.url + '/rest/v1/' + table + (query ? '?' + query : '');
    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body)
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      const error = new Error(body.message || body.error || body.details || ('Supabase ' + table + ' request returned HTTP ' + response.status + '.'));
      error.status = response.status;
      throw error;
    }
    if (response.status === 204) return { data: null, count: null };
    const data = await response.json().catch(() => null);
    const range = response.headers.get('content-range') || '';
    const count = range.includes('/') ? Number(range.split('/').pop()) : null;
    return { data, count: Number.isFinite(count) ? count : null };
  }
  async function fetchCount(ctx, table, filters) {
    const query = new URLSearchParams();
    query.set('select','id');
    query.set('workspace_id','eq.' + ctx.workspace.workspace_id);
    for (const [key,value] of filters) query.append(key,value);
    const result = await rest(table, query.toString(), { ctx, count:true });
    return Number(result.count ?? (Array.isArray(result.data) ? result.data.length : 0));
  }
  async function loadData() {
    if (state.loading) return;
    state.loading = true;
    state.error = '';
    state.backendSchemaReady = false;
    state.dataStatus = 'Checking canonical Supabase data…';
    render();
    try {
      const ctx = await context();
      state.workspace = ctx.workspace;
      const today = localDayRange();
      const leadQuery = new URLSearchParams({
        select:'id,name,phone,email,source,status,ai_summary,last_contacted_at,next_followup_at,created_at,whatsapp_opt_in,whatsapp_opt_out_at',
        workspace_id:'eq.' + ctx.workspace.workspace_id,
        order:'created_at.desc',
        limit:'1000'
      });
      if (state.filter === 'Interested') leadQuery.set('status','eq.Interested');
      else if (state.filter === 'Booked') leadQuery.set('status','eq.Booked');
      const draftQuery = new URLSearchParams({
        select:'id,name,phone,source,ai_summary,ai_draft_text,ai_draft_status,ai_draft_created_at,created_at,whatsapp_opt_in,whatsapp_opt_out_at',
        workspace_id:'eq.' + ctx.workspace.workspace_id,
        ai_draft_status:'eq.awaiting_approval',
        order:'ai_draft_created_at.desc',
        limit:'100'
      });
      const campaignQuery = new URLSearchParams({
        select:'id,title,channel,objective,target_audience,draft_content,media_references,status,requires_manual_publish,created_at',
        workspace_id:'eq.' + ctx.workspace.workspace_id,
        status:'eq.awaiting_owner_approval',
        order:'created_at.desc',
        limit:'50'
      });
      const logsQuery = new URLSearchParams({
        select:'id,action_type,lead_id,description,created_at',
        workspace_id:'eq.' + ctx.workspace.workspace_id,
        order:'created_at.desc',
        limit:'60'
      });
      const dayFilters = [['created_at','gte.'+today.start],['created_at','lt.'+today.nextDay]];
      const [leads,logs,drafts,campaigns,enquiries,aiExplained,aiDrafted,interested,bookings,queued,accepted,delivered,failed] = await Promise.all([
        rest(TABLE_LEADS, leadQuery.toString(), { ctx }),
        rest(TABLE_LOGS, logsQuery.toString(), { ctx }),
        rest(TABLE_LEADS, draftQuery.toString(), { ctx }).catch(error => ({data:[],error})),
        rest('marketing_campaigns', campaignQuery.toString(), { ctx }).catch(error => ({data:[],error})),
        fetchCount(ctx,TABLE_LEADS,dayFilters),
        fetchCount(ctx,TABLE_LOGS,[['action_type','eq.AI_EXPLAINED'],...dayFilters]),
        fetchCount(ctx,TABLE_LOGS,[['action_type','eq.CAMPAIGN_DRAFTED'],...dayFilters]),
        fetchCount(ctx,TABLE_LEADS,[['status','eq.Interested']]),
        fetchCount(ctx,'pac_bookings',dayFilters),
        fetchCount(ctx,'pac_communication_jobs',[['status','eq.queued'],...dayFilters]),
        fetchCount(ctx,'pac_communication_jobs',[['status','eq.accepted'],...dayFilters]),
        fetchCount(ctx,'pac_communication_jobs',[['status','eq.delivered'],...dayFilters]),
        fetchCount(ctx,'pac_communication_jobs',[['status','eq.failed'],...dayFilters])
      ]);
      state.leads = Array.isArray(leads.data) ? leads.data : [];
      if (drafts.error) {
        const draftMessage = String(drafts.error?.message || drafts.error || '');
        if (/PGRST|column|schema cache|ai_draft_/i.test(draftMessage)) {
          state.drafts = [];
          state.draftSchemaReady = false;
        } else { throw drafts.error; }
      } else {
        state.drafts = Array.isArray(drafts.data) ? drafts.data : [];
        state.draftSchemaReady = true;
      }
      if (campaigns.error) {
        const campaignMessage = String(campaigns.error?.message || campaigns.error || '');
        if (/PGRST|schema cache|marketing_campaigns|42P01/i.test(campaignMessage)) {
          state.campaigns = [];
          state.campaignSchemaReady = false;
        } else { throw campaigns.error; }
      } else {
        state.campaigns = Array.isArray(campaigns.data) ? campaigns.data : [];
        state.campaignSchemaReady = true;
      }
      state.logs = Array.isArray(logs.data) ? logs.data : [];
      state.kpis = { enquiries, drafts:aiExplained+aiDrafted, interested, bookings, queued, accepted, delivered, failed };
      state.backendSchemaReady = true;
      state.dataStatus = (!state.draftSchemaReady || !state.campaignSchemaReady)
        ? 'Partial · lead/activity API verified; draft/campaign schema incomplete'
        : 'Connected · canonical data API verified';
      state.lastLoadedAt = new Date();
    } catch (error) {
      const message = String(error?.message || error || 'AI Marketing & CRM data could not be loaded.');
      const missingSchema = /relation .* does not exist|could not find the table|schema cache|PGRST205|PGRST200|42P01/i.test(message);
      const networkFailure = /failed to fetch|networkerror|load failed|fetch failed|timeout/i.test(message);
      state.backendSchemaReady = false;
      state.dataStatus = missingSchema ? 'Schema unavailable' : networkFailure ? 'API unreachable' : 'API request failed';
      state.leads = [];
      state.logs = [];
      state.drafts = [];
      state.campaigns = [];
      state.lastLoadedAt = null;
      state.error = missingSchema
        ? 'The canonical production CRM schema is not deployed. Leads and activity are unavailable; an empty list is not proof of zero leads. No customer or payment records were changed.'
        : networkFailure
          ? 'Failed to fetch the canonical Supabase CRM data API. Realtime subscription state is shown separately and does not prove that the data API is available.'
          : message;
    } finally {
      state.loading = false;
      render();
    }
  }
  function closeSubscriptions() {
    for (const stop of state.unsubscribe.splice(0)) {
      try { stop?.(); } catch { /* connection cleanup */ }
    }
  }
  function subscribe() {
    closeSubscriptions();
    const api = window.WashDeskCloud;
    if (typeof api?.subscribeWorkspaceChanges !== 'function') {
      state.realtime = 'Realtime unavailable in this app build';
      render();
      return;
    }
    for (const table of [TABLE_LEADS,TABLE_LOGS,'marketing_campaigns']) {
      try {
        const stop = api.subscribeWorkspaceChanges(table, () => {
          if (document.visibilityState === 'visible') void loadData();
        }, status => {
          state.realtime = status === 'SUBSCRIBED' ? 'Transport subscribed · data API checked separately' : 'Transport ' + String(status || 'connecting').toLowerCase();
          renderStatus();
        });
        state.unsubscribe.push(stop);
      } catch (error) {
        state.realtime = error?.message || 'Realtime could not start';
      }
    }
    renderStatus();
  }
  function statusPill() {
    return '<span class="badge">Data: ' + esc(state.dataStatus) + ' · Realtime: ' + esc(state.realtime) + '</span>';
  }
  function renderStatus() {
    const status = document.getElementById('pac-ai-crm-realtime-status');
    if (status) status.innerHTML = statusPill();
    const refreshed = document.getElementById('pac-ai-crm-refreshed');
    if (refreshed) refreshed.textContent = state.lastLoadedAt ? 'Updated ' + formatIST(state.lastLoadedAt) + ' IST' : '';
  }
  function renderLeads() {
    if (state.loading && !state.leads.length) return '<div class="empty">Loading customer leads…</div>';
    if (!state.backendSchemaReady) return '<div class="empty">Lead rows are unavailable until the canonical CRM data API passes its schema and permission checks. See Data status above; an empty result is not evidence that no leads exist.</div>';
    if (!state.leads.length) return '<div class="empty">No lead records exist in this view for the verified workspace query.</div>';
    return state.leads.map(lead => {
      const id = esc(lead.id);
      const phone = String(lead.phone || '');
      const phoneDigits = normalisePhone(phone);
      const email = String(lead.email || '').trim();
      const whatsapp = phoneDigits ? 'https://wa.me/' + phoneDigits : '';
      const call = phoneDigits ? 'tel:+' + phoneDigits : '';
      const mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ? 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent('Regarding Your Inquiry')
        : '';
      const booked = lead.status === 'Booked';
      const reviewRequested = lead.status === 'Review_Requested';
      const optOut = Boolean(lead.whatsapp_opt_out_at) || lead.whatsapp_opt_in !== true;
      return '<article class="card pac-ai-lead" data-lead-id="' + id + '">' +
        '<div class="pac-ai-lead-head"><div><h3>' + esc(lead.name || 'Customer') + '</h3><div class="help">' + esc(phone || 'No phone number') + (email ? ' · ' + esc(email) : '') + '</div></div>' +
        '<div class="pac-ai-source">' + esc(lead.source || 'Unknown source') + '</div></div>' +
        '<div class="pac-ai-lead-meta"><span class="badge">' + esc(lead.status || 'New') + '</span>' +
        '<span class="help">Added ' + esc(formatIST(lead.created_at)) + '</span>' +
        (lead.next_followup_at ? '<span class="help">Next follow-up ' + esc(formatIST(lead.next_followup_at)) + '</span>' : '') + '</div>' +
        '<div class="pac-ai-summary"><b>AI conversation summary</b><p>' + esc(lead.ai_summary || 'No AI summary recorded for this lead.') + '</p>' +
        (lead.ai_draft_text ? '<p><b>AI response draft · ' + esc(lead.ai_draft_status || 'none') + '</b><br>' + esc(lead.ai_draft_text) + '</p>' : '') + '</div>' +
        '<div class="pac-ai-actions">' +
        (whatsapp ? '<button type="button" class="btn small" data-pac-ai-open="' + esc(whatsapp) + '" title="' + (optOut?'Manual customer conversation only; marketing opt-in is not recorded.':'Open WhatsApp chat') + '">WhatsApp</button>' : '<button type="button" class="btn small" disabled>WhatsApp unavailable</button>') +
        (call ? '<button type="button" class="btn small" data-pac-ai-open="' + esc(call) + '">Call</button>' : '<button type="button" class="btn small" disabled>Call unavailable</button>') +
        (mail ? '<button type="button" class="btn small" data-pac-ai-open="' + esc(mail) + '">Email</button>' : '<button type="button" class="btn small" disabled>Email unavailable</button>') +
        '<button type="button" class="btn small primary" data-pac-ai-status="Booked" data-pac-ai-id="' + id + '" ' + (booked || state.busy.has(lead.id) ? 'disabled' : '') + '>Mark Booked</button>' +
        '<button type="button" class="btn small" data-pac-ai-status="Review_Requested" data-pac-ai-id="' + id + '" ' + (reviewRequested || state.busy.has(lead.id) ? 'disabled' : '') + '>Request Review</button>' +
        '</div>' +
        (lead.whatsapp_opt_in === true && !lead.whatsapp_opt_out_at
          ? '<button type="button" class="btn small danger" data-pac-ai-opt-out="' + id + '" ' + (state.busy.has(lead.id) ? 'disabled' : '') + '>Record WhatsApp Opt-Out</button>'
          : '<span class="help pac-ai-consent-note">WhatsApp marketing opt-out / no opt-in is recorded.</span>') +
        (optOut ? '<div class="help pac-ai-consent-note">Opening chat is manual; automated marketing messages must stay disabled.</div>' : '') +
        '</article>';
    }).join('');
  }
  function renderDraftQueue() {
    if (!state.draftSchemaReady) return '<div class="empty">Owner draft approval is waiting for the AI CRM schema migration. Existing lead data is not changed by this notice.</div>';
    if (!state.drafts.length) return '<div class="empty">No AI response drafts are waiting for Owner approval.</div>';
    return state.drafts.map(lead => {
      const id = esc(lead.id);
      const busy = state.busy.has(lead.id);
      return '<article class="card pac-ai-lead" data-lead-id="' + id + '">' +
        '<div class="pac-ai-lead-head"><div><h3>' + esc(lead.name || 'Customer') + '</h3><div class="help">' + esc(lead.phone || 'No phone number') + '</div></div><span class="badge">Awaiting Owner approval</span></div>' +
        '<div class="pac-ai-lead-meta"><span class="help">Source: ' + esc(lead.source || 'Unknown') + '</span><span class="help">Drafted ' + esc(formatIST(lead.ai_draft_created_at || lead.created_at)) + '</span></div>' +
        '<div class="pac-ai-summary"><b>Customer response draft</b><p>' + esc(lead.ai_draft_text || 'Draft text is missing. Reject this record and review the local AI runner.') + '</p></div>' +
        '<div class="help">Approval records Owner review only. It does not send or queue a message. Any WhatsApp conversation remains a manual handoff and requires valid customer consent.</div>' +
        '<div class="pac-ai-actions"><button type="button" class="btn small primary" data-pac-ai-draft-review="approved" data-pac-ai-draft-id="' + id + '" ' + (busy ? 'disabled' : '') + '>Approve draft</button>' +
        '<button type="button" class="btn small danger" data-pac-ai-draft-review="rejected" data-pac-ai-draft-id="' + id + '" ' + (busy ? 'disabled' : '') + '>Reject draft</button></div>' +
      '</article>';
    }).join('');
  }
  function renderCampaignDrafts() {
    if (!state.campaignSchemaReady) return '<div class="empty">Campaign draft storage is waiting for the approved CRM migration. No content has been published.</div>';
    if (!state.campaigns.length) return '<div class="empty">No Instagram, Facebook or website campaign drafts are waiting for Owner review.</div>';
    return state.campaigns.map(campaign => {
      const id = esc(campaign.id);
      const busy = state.busy.has('campaign:' + campaign.id);
      return '<article class="card pac-ai-lead" data-campaign-id="' + id + '">' +
        '<div class="pac-ai-lead-head"><div><h3>' + esc(campaign.title || 'Campaign draft') + '</h3><div class="help">' + esc(String(campaign.channel || '').replaceAll('_',' ')) + ' · ' + esc(formatIST(campaign.created_at)) + '</div></div><span class="badge">Awaiting Owner review</span></div>' +
        (campaign.objective ? '<p class="help"><b>Objective:</b> ' + esc(campaign.objective) + '</p>' : '') +
        (campaign.target_audience ? '<p class="help"><b>Audience:</b> ' + esc(campaign.target_audience) + '</p>' : '') +
        '<div class="pac-ai-summary"><b>AI content draft</b><p>' + esc(campaign.draft_content || '') + '</p></div>' +
        '<div class="help">This is a draft only. Copy and review it, then publish manually in the selected platform. The local runner cannot publish campaign content.</div>' +
        '<div class="pac-ai-actions"><button type="button" class="btn small primary" data-pac-campaign-copy="' + id + '" ' + (busy ? 'disabled' : '') + '>Copy campaign draft</button></div>' +
      '</article>';
    }).join('');
  }
  async function copyCampaignDraft(id) {
    const campaign = state.campaigns.find(item => String(item.id) === String(id));
    if (!campaign) return;
    state.busy.add('campaign:' + id);
    state.campaignCopyStatus = '';
    render();
    try {
      const content = String(campaign.draft_content || '');
      if (!content) throw new Error('This campaign draft is empty.');
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(content);
      else {
        const field = document.createElement('textarea');
        field.value = content;
        field.setAttribute('readonly','');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        if (!copied) throw new Error('Clipboard access is unavailable. Open the draft and copy its text manually.');
      }
      state.campaignCopyStatus = 'Campaign draft copied. It remains unpublished until you publish it manually.';
    } catch (error) {
      state.campaignCopyStatus = String(error?.message || 'The campaign draft could not be copied.');
    } finally {
      state.busy.delete('campaign:' + id);
      render();
    }
  }
  function renderLogs() {
    if (!state.backendSchemaReady) return '<div class="empty">Activity records are unavailable because the canonical CRM schema/API check has not passed.</div>';
    if (!state.logs.length) return '<div class="empty">No agent activity records were returned by the verified workspace query.</div>';
    return state.logs.map(log => '<div class="pac-ai-log-row">' +
      '<div><b>' + esc(log.action_type || 'ACTIVITY') + '</b><p>' + esc(log.description || '') + '</p></div>' +
      '<time>' + esc(formatIST(log.created_at)) + ' IST</time>' +
      '</div>').join('');
  }
  function render() {
    const root = document.getElementById('pac-ai-marketing-crm');
    if (!root) return;
    root.innerHTML =
      '<div class="pac-ai-kpis">' +
        '<div class="stat"><div class="stat-top"><span>New enquiries today</span></div><div class="stat-value">' + esc(state.kpis.enquiries) + '</div><div class="stat-foot">Real lead rows created today · Asia/Kolkata</div></div>' +
        '<div class="stat"><div class="stat-top"><span>AI drafts / explanations today</span></div><div class="stat-value">' + esc(state.kpis.drafts) + '</div><div class="stat-foot">Draft activity only · not messages sent</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Interested leads</span></div><div class="stat-value">' + esc(state.kpis.interested) + '</div><div class="stat-foot">Current live lead status count</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Bookings created today</span></div><div class="stat-value">' + esc(state.kpis.bookings) + '</div><div class="stat-foot">Existing shared booking records</div></div>' +
        '<div class="stat"><div class="stat-top"><span>New customer records today</span></div><div class="stat-value">Not connected</div><div class="stat-foot">Customer master is in the shared sync snapshot; no dedicated daily count API is available yet.</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Verified ad reach</span></div><div class="stat-value">Not connected</div><div class="stat-foot">No verified Meta reach feed is configured.</div></div>' +
      '</div>' +
      '<div class="card"><div class="card-head"><div><h3>AI Draft Approval Queue</h3><span class="help">Owner review only · no messages are sent from this queue</span></div><span class="badge">' + esc(state.drafts.length) + ' pending</span></div><div class="pac-ai-leads">' + renderDraftQueue() + '</div></div>' +
      '<div class="card"><div class="card-head"><div><h3>Campaign Content Drafts</h3><span class="help">Instagram, Facebook and website ideas · manual publication only</span></div><span class="badge">' + esc(state.campaigns.length) + ' pending</span></div>' +
      (state.campaignCopyStatus ? '<div class="notice" role="status">' + esc(state.campaignCopyStatus) + '</div>' : '') +
      '<div class="pac-ai-leads">' + renderCampaignDrafts() + '</div></div>' +
      '<div class="card"><div class="card-head"><h3>Communication queue today</h3><span class="help">Provider state, not AI draft count</span></div><div class="pac-ai-kpis">' +
        '<div class="stat"><div class="stat-top"><span>Queued</span></div><div class="stat-value">' + esc(state.kpis.queued) + '</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Accepted</span></div><div class="stat-value">' + esc(state.kpis.accepted) + '</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Delivered</span></div><div class="stat-value">' + esc(state.kpis.delivered) + '</div></div>' +
        '<div class="stat"><div class="stat-top"><span>Failed</span></div><div class="stat-value">' + esc(state.kpis.failed) + '</div></div>' +
      '</div></div>' +
      '<div class="card"><div class="card-head"><div><h3>Local Windows AI runner</h3><span class="help">Owner-only pairing · token hash stored server-side · revocable</span></div><span class="badge">' + (!state.runner.statusKnown ? 'Pairing status unavailable' : state.runner.pair ? (state.runner.pair.last_seen_at ? 'Token active · heartbeat seen' : 'Token issued · awaiting PC heartbeat') : 'Not paired') + '</span></div>' +
      (state.runner.error ? '<div class="help">' + esc(state.runner.error) + '</div>' : '') +
      (state.runner.pair ? '<p class="help">Device: ' + esc(state.runner.pair.device_label || 'Windows PC') + ' · Expires: ' + esc(formatIST(state.runner.pair.expires_at)) + ' · Last heartbeat: ' + esc(formatIST(state.runner.pair.last_seen_at)) + '</p>' : '<p class="help">' + esc(state.runner.statusKnown ? 'No active PC pairing record exists in the verified backend.' : 'The production pairing API could not be verified. Token creation is disabled and no token has been generated.') + '</p>') +
      (state.runner.token ? '<div class="notice"><b>One-time token — shown only now</b><textarea id="pac-ai-runner-token" readonly rows="2" style="width:100%;margin-top:8px">' + esc(state.runner.token) + '</textarea><button type="button" class="btn small primary" data-pac-ai-runner-copy>Copy token</button><label class="help" for="pac-ai-runner-webhook">Agent webhook endpoint</label><input id="pac-ai-runner-webhook" readonly value="' + esc(state.runner.webhookUrl) + '" style="width:100%"><button type="button" class="btn small" data-pac-ai-runner-copy-url>Copy endpoint</button><p class="help">Paste both endpoint and token into Pair-Prime-Auto-Care-AI.bat. The endpoint appears only after the authenticated backend creates a real token.</p></div>' : '') +
      '<div class="actions"><button type="button" class="btn small primary" data-pac-ai-runner-pair ' + (state.runner.busy || !state.runner.statusKnown || !state.backendSchemaReady ? 'disabled' : '') + '>' + (state.runner.pair ? 'Rotate PC token' : 'Create PC pairing token') + '</button>' +
      (state.runner.pair && state.runner.statusKnown ? '<button type="button" class="btn small danger" data-pac-ai-runner-revoke ' + (state.runner.busy ? 'disabled' : '') + '>Revoke PC</button>' : '') + '</div></div>' +
      (state.error ? '<div class="notice" role="alert">' + esc(state.error) + '</div>' : '') +
      '<div class="card"><div class="card-head"><div><h3>Interested Leads CRM</h3><span class="help">Owner-only · latest customer enquiries</span></div><div class="actions"><button type="button" class="btn small" data-pac-ai-refresh>Refresh</button><span id="pac-ai-crm-realtime-status">' + statusPill() + '</span></div></div>' +
      '<div class="toolbar"><label>Lead view<select id="pac-ai-crm-filter"><option value="Interested" ' + (state.filter==='Interested'?'selected':'') + '>Interested</option><option value="All" ' + (state.filter==='All'?'selected':'') + '>All Leads</option><option value="Booked" ' + (state.filter==='Booked'?'selected':'') + '>Booked</option></select></label><span class="help" id="pac-ai-crm-refreshed">' + (state.lastLoadedAt?'Updated '+esc(formatIST(state.lastLoadedAt))+' IST':'') + '</span></div>' +
      '<div class="pac-ai-leads">' + renderLeads() + '</div></div>' +
      '<div class="card"><div class="card-head"><div><h3>Live Agent Activity</h3><span class="help">Latest events from agent_activity_logs</span></div><span class="badge">Realtime</span></div>' +
      '<div class="pac-ai-log-feed" aria-live="polite">' + renderLogs() + '</div></div>';
    renderStatus();
  }
  async function pairingRequest(payload) {
    const ctx = await context();
    const response = await fetch(ctx.url + '/functions/v1/local-runner-pair', {
      method:'POST',
      headers:{ apikey:ctx.anonKey, Authorization:'Bearer '+ctx.accessToken, 'Content-Type':'application/json' },
      body:JSON.stringify(payload),
      cache:'no-store'
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data?.ok !== true) throw new Error(data?.error || 'The secure local PC pairing service is not available yet.');
    return { ...data, agent_webhook_url: ctx.url.replace(/\\/$/, '') + '/functions/v1/agent-webhook' };
  }
  async function loadRunnerStatus() {
    try {
      const result = await pairingRequest({operation:'status'});
      state.runner.pair = result.pair || null;
      state.runner.statusKnown = true;
      state.runner.error = '';
    } catch (error) {
      state.runner.pair = null;
      state.runner.statusKnown = false;
      state.runner.error = String(error?.message || 'Owner pairing service is not deployed yet.');
    }
    render();
  }
  async function createRunnerPair() {
    if (state.runner.busy || !state.runner.statusKnown || !state.backendSchemaReady) return;
    if (state.runner.pair && typeof window.confirm === 'function' && !window.confirm('Create a new local PC token? The existing PC token will be revoked immediately.')) return;
    state.runner.busy = true;
    state.runner.error = '';
    state.runner.token = '';
    state.runner.webhookUrl = '';
    render();
    try {
      const result = await pairingRequest({operation:'create',device_label:'Prime Auto Care Windows PC'});
      state.runner.pair = result.pair || null;
      state.runner.statusKnown = true;
      state.runner.webhookUrl = String(result.agent_webhook_url || '');
      state.runner.token = String(result.token || '');
      if (!/^[a-f0-9]{64}$/i.test(state.runner.token)) throw new Error('The backend returned an invalid one-time token. Do not continue.');
    } catch (error) {
      state.runner.error = String(error?.message || 'A one-time local PC token could not be created.');
    } finally {
      state.runner.busy = false;
      render();
    }
  }
  async function revokeRunnerPair() {
    if (state.runner.busy || !state.runner.pair?.id) return;
    if (typeof window.confirm === 'function' && !window.confirm('Revoke this local PC immediately? Its automation gateway will stop authenticating.')) return;
    state.runner.busy = true;
    state.runner.error = '';
    try {
      await pairingRequest({operation:'revoke',pair_id:state.runner.pair.id});
      state.runner.pair = null;
      state.runner.token = '';
      state.runner.webhookUrl = '';
    } catch (error) {
      state.runner.error = String(error?.message || 'The local PC token could not be revoked.');
    } finally {
      state.runner.busy = false;
      render();
    }
  }
  async function copyRunnerToken() {
    const field = document.getElementById('pac-ai-runner-token');
    if (!field || !state.runner.token) return;
    field.focus(); field.select();
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(state.runner.token);
      else if (!document.execCommand('copy')) throw new Error('Copy is unavailable. Select the token and copy it manually.');
      state.runner.error = 'One-time token copied. Paste it into Pair-Prime-Auto-Care-AI.bat on the Windows PC.';
    } catch (error) {
      state.runner.error = String(error?.message || 'Select the token and copy it manually.');
    }
    render();
  }
  async function copyRunnerWebhookUrl() {
    if (!state.runner.webhookUrl) return;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(state.runner.webhookUrl);
      else {
        const field = document.getElementById('pac-ai-runner-webhook');
        if (!field) throw new Error('The webhook endpoint is unavailable.');
        field.focus(); field.select();
        if (!document.execCommand('copy')) throw new Error('Copy is unavailable. Select the endpoint and copy it manually.');
      }
      state.runner.error = 'Verified agent-webhook endpoint copied. Paste it into Pair-Prime-Auto-Care-AI.bat.';
    } catch (error) {
      state.runner.error = String(error?.message || 'Select the endpoint and copy it manually.');
    }
    render();
  }
  async function reviewDraft(id, decision) {
    if (!state.draftSchemaReady) { state.error = 'The AI CRM draft migration is not active in this environment yet.'; render(); return; }
    if (!['approved','rejected'].includes(decision)) throw new Error('Unsupported AI draft decision.');
    if (state.busy.has(id)) return;
    const lead = state.drafts.find(item => String(item.id) === String(id));
    if (!lead || lead.ai_draft_status !== 'awaiting_approval') {
      state.error = 'This draft is no longer awaiting Owner approval. Refresh the CRM and retry.';
      render();
      return;
    }
    const action = decision === 'approved' ? 'approve' : 'reject';
    if (typeof window.confirm === 'function' && !window.confirm('Confirm that you want to ' + action + ' this AI response draft? This records Owner review only; no message will be sent.')) return;
    state.busy.add(id);
    state.error = '';
    render();
    try {
      const ctx = await context();
      const result = await rest('rpc/washdesk_owner_review_crm_draft', '', {
        ctx, method:'POST',
        body:{p_workspace_id:ctx.workspace.workspace_id,p_lead_id:id,p_decision:decision,p_note:null}
      });
      const data = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!data?.updated || data.decision !== decision || data.message_sent !== false) {
        throw new Error('The AI draft review was not saved. Refresh the CRM and retry.');
      }
      await loadData();
    } catch (error) {
      state.error = String(error?.message || error || 'The AI draft review could not be saved.');
      render();
    } finally {
      state.busy.delete(id);
      render();
    }
  }
  async function updateStatus(id, status) {
    if (!['Booked','Review_Requested'].includes(status)) throw new Error('Unsupported lead status.');
    if (state.busy.has(id)) return;
    const actionLabel = status === 'Booked' ? 'mark this lead as booked' : 'record a review request without sending a message';
    if (typeof window.confirm === 'function' && !window.confirm('Confirm that you want to ' + actionLabel + '? This action will be recorded in CRM activity history.')) return;
    state.busy.add(id);
    render();
    try {
      const ctx = await context();
      const updated = await rest('rpc/washdesk_owner_update_crm_lead_status', '', {
        ctx, method:'POST',
        body:{
          p_workspace_id:ctx.workspace.workspace_id,
          p_lead_id:id,
          p_status:status
        }
      });
      const data = Array.isArray(updated.data) ? updated.data[0] : updated.data;
      if (!data?.updated || data.lead_found !== true || data.status !== status) {
        throw new Error('The lead status was not updated. Refresh the CRM and retry.');
      }
      await loadData();
    } catch (error) {
      state.error = String(error?.message || error);
      render();
    } finally {
      state.busy.delete(id);
      render();
    }
  }
  async function optOutWhatsApp(id) {
    if (state.busy.has(id)) return;
    const lead = state.leads.find(item => String(item.id) === String(id));
    if (!lead || lead.whatsapp_opt_in !== true || lead.whatsapp_opt_out_at) return;
    state.busy.add(id);
    state.error = '';
    render();
    try {
      const ctx = await context();
      const result = await rest('rpc/washdesk_owner_opt_out_whatsapp', '', {
        ctx,
        method:'POST',
        body:{ p_workspace_id:ctx.workspace.workspace_id, p_phone:lead.phone }
      });
      const data = Array.isArray(result.data) ? result.data[0] : result.data;
      if (!data?.opted_out) {
        throw new Error(data?.lead_found === false
          ? 'The lead could not be found in this workspace. Refresh the CRM and retry.'
          : 'WhatsApp opt-out could not be recorded.');
      }
      await loadData();
    } catch (error) {
      state.error = String(error?.message || error || 'WhatsApp opt-out could not be recorded.');
      render();
    } finally {
      state.busy.delete(id);
      render();
    }
  }
  async function openExternal(value) {
    const url = String(value || '');
    const helper = window.PrimeAutoCareLinks?.openExternalUrl;
    if (typeof helper !== 'function') throw new Error('The external link launcher is not loaded in this app version.');
    await helper(url);
  }
  let initialized = false;
  async function enter() {
    if (initialized) { await loadData(); return; }
    initialized = true;
    subscribe();
    await loadData();
    void loadRunnerStatus();
  }
  function leave() {
    closeSubscriptions();
    initialized = false;
  }
  document.addEventListener('click', event => {
    const open = event.target.closest('[data-pac-ai-open]');
    if (open) {
      event.preventDefault();
      void openExternal(open.dataset.pacAiOpen).catch(error => {
        state.error = error?.message || 'The selected contact app could not be opened.';
        render();
      });
      return;
    }
    const draftReview = event.target.closest('[data-pac-ai-draft-review]');
    if (draftReview) {
      void reviewDraft(String(draftReview.dataset.pacAiDraftId || ''), String(draftReview.dataset.pacAiDraftReview || ''));
      return;
    }
    const campaignCopy = event.target.closest('[data-pac-campaign-copy]');
    if (campaignCopy) {
      void copyCampaignDraft(String(campaignCopy.dataset.pacCampaignCopy || ''));
      return;
    }
    const optOut = event.target.closest('[data-pac-ai-opt-out]');
    if (optOut) {
      void optOutWhatsApp(String(optOut.dataset.pacAiOptOut || ''));
      return;
    }
    const status = event.target.closest('[data-pac-ai-status]');
    if (status) {
      void updateStatus(String(status.dataset.pacAiId || ''), String(status.dataset.pacAiStatus || ''));
      return;
    }
    if (event.target.closest('[data-pac-ai-runner-pair]')) {
      void createRunnerPair();
      return;
    }
    if (event.target.closest('[data-pac-ai-runner-revoke]')) {
      void revokeRunnerPair();
      return;
    }
    if (event.target.closest('[data-pac-ai-runner-copy]')) {
      void copyRunnerToken();
      return;
    }
    if (event.target.closest('[data-pac-ai-runner-copy-url]')) {
      void copyRunnerWebhookUrl();
      return;
    }
    if (event.target.closest('[data-pac-ai-refresh]')) {
      void loadData();
    }
  });
  document.addEventListener('change', event => {
    if (event.target?.id === 'pac-ai-crm-filter') {
      state.filter = ['Interested','All','Booked'].includes(event.target.value) ? event.target.value : 'Interested';
      void loadData();
    }
  });
  function markup() {
    return '<div class="pac-ai-crm-intro"><p class="help">Live leads and agent events from the Owner workspace. Customer messages remain manual; this module does not auto-send WhatsApp messages.</p></div>' +
      '<div id="pac-ai-marketing-crm"><div class="empty">Loading AI Marketing & CRM…</div></div>';
  }
  window.PrimeAutoCareMarketingCRM = { enter, leave, render, markup };
})();