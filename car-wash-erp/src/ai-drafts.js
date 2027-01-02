// Minimal authenticated AI-draft client used by CRM and Taxi rate notices.
// The Google Review Center UI is not included in the APK or Windows app.
// No provider key is stored or sent by this browser module.
(() => {
  async function request(action, body = {}) {
    const context = await window.WashDeskCloud?.getApiContext?.();
    if (!context?.url || !context?.anonKey || !context?.accessToken) {
      throw new Error('Connect this device to the shared Prime Auto Care cloud before requesting an AI draft.');
    }
    const response = await fetch(context.url + '/functions/v1/google-review-api', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: context.anonKey,
        Authorization: 'Bearer ' + context.accessToken
      },
      body: JSON.stringify({ action, ...body })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || 'The server-side AI draft service returned HTTP ' + response.status + '.');
      error.status = response.status;
      throw error;
    }
    return result;
  }
  window.PrimeAutoCareAIDrafts = Object.freeze({
    status: () => request('status'),
    generate: (task, context) => request('ai-generate', { task, context })
  });
})();
