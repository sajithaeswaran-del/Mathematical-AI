const fetch = global.fetch; // Node 18+ has fetch built in

/**
 * Converts an image of a handwritten/printed math problem into LaTeX
 * using the Mathpix API. Requires MATHPIX_APP_ID / MATHPIX_APP_KEY in .env.
 *
 * If credentials are not configured, returns null so the caller can
 * fall back gracefully (e.g., ask the user to type the problem).
 */
async function imageToLatex(imageBase64) {
  const appId = process.env.MATHPIX_APP_ID;
  const appKey = process.env.MATHPIX_APP_KEY;

  if (!appId || !appKey) {
    console.warn('[OCR] Mathpix credentials not configured — skipping OCR.');
    return null;
  }

  const res = await fetch('https://api.mathpix.com/v3/text', {
    method: 'POST',
    headers: {
      app_id: appId,
      app_key: appKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      src: `data:image/jpeg;base64,${imageBase64}`,
      formats: ['text', 'latex_styled'],
    }),
  });

  if (!res.ok) {
    throw new Error(`Mathpix OCR failed: ${res.status}`);
  }

  const data = await res.json();
  return data.latex_styled || data.text || null;
}

module.exports = { imageToLatex };
