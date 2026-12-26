import { generateText, geminiErrorResponse } from '../services/gemini.js';
import { buildDescriptionPrompt } from '../prompts/geminiPrompts.js';

/** POST /api/admin/ai/describe (multipart: optional "image" + name, material, occasion, colors[JSON]) */
export async function describeProduct(req, res) {
  try {
    const { name, material, occasion } = req.body;
    let colors = [];
    try { colors = JSON.parse(req.body.colors || '[]').map((c) => c.name).filter(Boolean); } catch { /* ignore bad JSON */ }

    const parts = [{ text: buildDescriptionPrompt({ name, material, occasion, colors }) }];
    if (req.file) parts.push({ inlineData: { mimeType: req.file.mimetype, data: req.file.buffer.toString('base64') } });

    const result = await generateText(parts, { config: { temperature: 0.7, maxOutputTokens: 300 } });
    res.json({ description: result.response.text().trim() });
  } catch (err) {
    const { code, message } = geminiErrorResponse(err);
    res.status(code).json({ message });
  }
}
