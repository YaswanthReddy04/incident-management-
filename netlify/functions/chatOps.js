const { GoogleGenAI } = require('@google/genai');

exports.handler = async function (event, context) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch (error) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid JSON body.' }),
    };
  }

  const { message, incidents } = body;
  if (!message) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Missing message field.' }),
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Gemini API key is not configured on the server.' }),
    };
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
    return {
      statusCode: 200,
      body: JSON.stringify({ text }),
    };
  } catch (error) {
    console.error('chatOps error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
    };
  }
};
