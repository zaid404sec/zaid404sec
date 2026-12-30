/*
 * Prime Auto Care public website -> secure Supabase lead-capture connector.
 *
 * This helper calls the server-side lead-capture Edge Function. It deliberately
 * does NOT write directly to marketing_leads from browser JavaScript and does
 * NOT contain a service-role key. The Edge Function requires a valid
 * Cloudflare Turnstile token and validates the exact Vercel origin.
 *
 * Do not wire this into the existing booking submit event until the call is
 * placed AFTER the existing booking API confirms success. A failed booking
 * must never create a "booked" marketing lead.
 */
(function (root) {
  'use strict';

  const ENDPOINT = 'https://jkjudmkqaebrgllemris.supabase.co/functions/v1/lead-capture';
  const SOURCES = new Set(['Vercel_Main', 'Vercel_Booking']); // browser lead capture cannot spoof server integrations

  function clean(value, max) {
    return String(value == null ? '' : value).trim().slice(0, max);
  }

  function normalisePhone(value) {
    let digits = String(value || '').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    if (digits.length === 10 && /^[6-9]/.test(digits)) digits = '91' + digits;
    else if (digits.length === 11 && digits.startsWith('0')) digits = '91' + digits.slice(1);
    if (digits.length < 8 || digits.length > 15 || !/^[1-9]\d+$/.test(digits)) {
      throw new Error('Please enter a valid mobile number with country code.');
    }
    return '+' + digits;
  }

  function getTurnstileToken(explicitToken) {
    const supplied = clean(explicitToken, 2048);
    if (supplied) return supplied;
    const field = document.querySelector('input[name="cf-turnstile-response"]');
    if (field && field.value) return clean(field.value, 2048);
    if (root.turnstile && typeof root.turnstile.getResponse === 'function') {
      return clean(root.turnstile.getResponse(), 2048);
    }
    return '';
  }

  async function captureLead(input) {
    const value = input || {};
    const source = clean(value.source || 'Vercel_Main', 40);
    if (!SOURCES.has(source)) throw new Error('This enquiry source is not enabled.');
    const token = getTurnstileToken(value.turnstileToken);
    if (!token) throw new Error('Please complete the anti-spam verification and try again.');

    const body = {
      name: clean(value.name, 120),
      phone: normalisePhone(value.phone),
      email: clean(value.email, 254),
      source,
      source_reference: clean(value.sourceReference || value.campaignId || value.bookingReference, 120),
      landing_page: clean(value.landingPage || (root.location && root.location.href) || '', 500),
      website: clean(value.website, 200),
      turnstile_token: token,
      // Opt-in defaults to false. A form must have a specific unchecked-by-
      // default consent checkbox; never infer marketing permission from a lead.
      whatsapp_opt_in: value.whatsappOptIn === true,
      whatsapp_opt_in_source: value.whatsappOptIn === true ? source : null
    };

    if (!body.name) throw new Error('Please enter your name.');
    if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) {
      throw new Error('Please enter a valid email address.');
    }

    const response = await fetch(ENDPOINT, {
      method: 'POST',
      mode: 'cors',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const result = await response.json().catch(function () { return {}; });
    if (!response.ok || result.ok !== true) {
      throw new Error(result.error || 'Your enquiry could not be saved. Please use the existing booking or WhatsApp option.');
    }
    return {
      ok: true,
      leadId: String(result.lead_id || ''),
      status: String(result.status || 'New')
    };
  }

  function bindEnquiryForm(formOrSelector, options) {
    const form = typeof formOrSelector === 'string'
      ? document.querySelector(formOrSelector)
      : formOrSelector;
    if (!form || typeof form.addEventListener !== 'function') {
      throw new Error('The selected enquiry form was not found.');
    }
    const settings = options || {};
    const source = SOURCES.has(settings.source) ? settings.source : 'Vercel_Main';
    const submit = async function (event) {
      event.preventDefault();
      const data = new FormData(form);
      const submitButton = form.querySelector('[type="submit"]');
      if (submitButton) submitButton.disabled = true;
      try {
        const result = await captureLead({
          name: data.get(settings.nameField || 'name'),
          phone: data.get(settings.phoneField || 'phone'),
          email: data.get(settings.emailField || 'email'),
          whatsappOptIn: data.get(settings.optInField || 'whatsapp_opt_in') === 'on',
          turnstileToken: getTurnstileToken(),
          website: data.get(settings.honeypotField || 'website'),
          sourceReference: data.get(settings.sourceReferenceField || 'source_reference'),
          landingPage: root.location && root.location.href,
          source
        });
        if (typeof settings.onSuccess === 'function') settings.onSuccess(result);
        return result;
      } catch (error) {
        if (typeof settings.onError === 'function') settings.onError(error);
        throw error;
      } finally {
        if (submitButton) submitButton.disabled = false;
      }
    };
    form.addEventListener('submit', submit);
    return function unbind() { form.removeEventListener('submit', submit); };
  }

  /*
   * Call this ONLY after the current booking API returns a confirmed successful
   * creation response. This helper does not submit or retry a booking.
   * The lead is created with marketing opt-in false unless a distinct
   * explicit consent checkbox was checked by the customer.
   */
  async function captureBookingAfterSuccess(booking, consent) {
    const value = booking || {};
    if (!value.booking_id && !value.id && !value.booking_code) {
      throw new Error('A successful booking reference is required before lead capture.');
    }
    return captureLead({
      name: value.customer_name || value.name,
      phone: value.customer_phone || value.phone,
      email: value.email || '',
      source: 'Vercel_Booking',
      sourceReference: value.booking_id || value.id || value.booking_code,
      landingPage: root.location && root.location.href,
      whatsappOptIn: consent === true,
      turnstileToken: getTurnstileToken()
    });
  }

  root.PrimeAutoCareLeadConnector = {
    captureLead: captureLead,
    bindEnquiryForm: bindEnquiryForm,
    captureBookingAfterSuccess: captureBookingAfterSuccess
  };
})(window);
