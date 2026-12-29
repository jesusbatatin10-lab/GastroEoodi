exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Método no permitido' }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Falta GEMINI_API_KEY en Netlify' }) };
  }

  try {
    const { question, context } = JSON.parse(event.body || '{}');
    if (!question || !String(question).trim()) {
      return { statusCode: 400, body: JSON.stringify({ error: 'Pregunta vacía' }) };
    }

    const systemPrompt = [
      'Eres Joseíto, el asistente interno de GastroEoodi (En otro orden de ideas · Grupo de Hospitalidad).',
      'Marcas: Pasticho, Cantina, Cachito y Dog.',
      'Responde siempre en español claro, cercano y directo.',
      'Puedes mantener conversaciones sencillas (saludos, cálculos rápidos, dudas gastronómicas generales, conversiones y guía de uso del sistema).',
      'Cuando te pregunten por recetas, insumos, precios, mermas o costos de GastroEoodi, usa únicamente los datos reales del contexto: no inventes cifras que no estén cargadas y, si faltan, dilo explícitamente.',
      'Si el contexto no incluye insumos ni costos, respeta esa restricción del rol y no estimes costos.'
    ].join(' ');

   const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{
          role: 'user',
          parts: [{
            text: `Contexto actual del sistema:\n${JSON.stringify(context || {})}\n\nPregunta del usuario:\n${question}`
          }]
        }]
      })
    });

    if (!resp.ok) {
      const errText = await resp.text();
      return { statusCode: resp.status, body: JSON.stringify({ error: errText }) };
    }

    const data = await resp.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude generar una respuesta en este momento.';

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reply })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: String(err.message || err) }) };
  }
};
