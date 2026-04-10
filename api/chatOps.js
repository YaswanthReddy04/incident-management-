import { GoogleGenAI } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const { message, incidents } = req.body || {};
  if (!message) {
    res.status(400).json({ error: 'Missing message field.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
    return;
  }

  const genAI = new GoogleGenAI({ apiKey });

  const systemInstruction = `
    You are "Incidental AI", a specialized ChatOps assistant for site reliability engineers (SREs).
    Your goal is to help manage incidents, provide system status, and suggest remediation steps.

    Current Active Incidents:
    ${Array.isArray(incidents)
      ? incidents.map((i) => `- [${i.severity}] ${i.title} (${i.status}) in ${i.service}`).join('\n')
      : 'No incidents available.'}

    Guidelines:
    - Be professional, concise, and technical.
    - If asked about an incident, provide details from the context.
    - Suggest common remediation steps for specific services (e.g., "Check DB connection pool", "Restart pod", "Rollback last deployment").
    - Use Markdown for formatting (bold, lists, code blocks).
    - If you don't know something, say so.
  `;

  try {
    const response = await genAI.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: message,
      config: {
        systemInstruction,
      },
    });

    const text = response.text || response.data || '';
    res.status(200).json({ text });
  } catch (error) {
    console.error('chatOps error:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  }
}
