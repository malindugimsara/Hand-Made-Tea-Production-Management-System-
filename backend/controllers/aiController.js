// AI Report Analyzer Controller
// Uses Google Gemini API (GEMINI_API_KEY in backend/.env) with a built-in
// statistical rule-engine fallback so report analysis always works reliably.

import https from 'https';

const CANDIDATE_MODELS = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash-lite',
  'gemini-2.0-flash',
  'gemini-2.5-flash',
  'gemini-2.0-flash-lite',
  'gemini-flash-latest',
].filter(Boolean);

// Persistent Keep-Alive HTTPS agent avoids repeating the ~4s TCP+TLS handshake on follow-up calls
const geminiHttpsAgent = new https.Agent({
  keepAlive: true,
  keepAliveMsecs: 30000,
  maxSockets: 10,
});

// In-memory cache of ordered usable models per API key + temporary cooldown map for 503/429 models
let cachedModelList = { keyPrefix: '', models: [] };
const modelCooldownUntil = new Map();
const COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes

/**
 * Reliable HTTPS client using Node's native https module with IPv4 forcing + Keep-Alive
 * to avoid undici's 10s UND_ERR_CONNECT_TIMEOUT on Windows / dual-stack networks.
 */
function httpsRequest(urlStr, { method = 'GET', headers = {}, body = null, timeoutMs = 18000 } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(urlStr);
    const req = https.request(
      {
        hostname: url.hostname,
        port: url.port || 443,
        path: `${url.pathname}${url.search}`,
        method,
        agent: geminiHttpsAgent,
        family: 4, // Force IPv4 so Windows Happy-Eyeballs doesn't hang
        headers: {
          ...headers,
          ...(body ? { 'Content-Length': Buffer.byteLength(body) } : {}),
        },
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => {
          const rawBody = Buffer.concat(chunks).toString('utf8');
          const status = res.statusCode || 500;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            text: async () => rawBody,
            json: async () => JSON.parse(rawBody),
          });
        });
      }
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error(`Gemini API request timed out after ${timeoutMs}ms`));
    });

    req.on('error', (err) => reject(err));

    if (body) {
      req.write(body);
    }
    req.end();
  });
}

async function callGeminiWithModel(modelName, apiKey, contents, options = {}) {
  const cleanModel = modelName.replace(/^models\//, '');
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    cleanModel
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig = {
    temperature: options.temperature ?? 0.25,
    maxOutputTokens: options.maxOutputTokens ?? 1200,
  };
  if (options.responseMimeType) {
    generationConfig.responseMimeType = options.responseMimeType;
  }
  // Skip lengthy hidden reasoning tokens on 2.5-flash so report analysis finishes in 2-4s
  if (/gemini-2\.5-flash/i.test(cleanModel)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  return httpsRequest(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig,
    }),
    timeoutMs: options.timeoutMs ?? 18000,
  });
}

async function resolveOrderedModels(apiKey) {
  const keyPrefix = apiKey.slice(0, 12);
  let ordered;
  if (cachedModelList.keyPrefix === keyPrefix && cachedModelList.models.length > 0) {
    ordered = cachedModelList.models;
  } else {
    const discovered = await discoverAvailableGeminiModels(apiKey);
    ordered =
      discovered.length > 0
        ? discovered
        : CANDIDATE_MODELS.map((m) => m.replace(/^models\//, ''));
    cachedModelList = { keyPrefix, models: ordered };
  }

  const now = Date.now();
  const ready = ordered.filter((m) => (modelCooldownUntil.get(m) || 0) <= now);
  return ready.length > 0 ? ready : ordered;
}

function promoteModel(apiKey, model) {
  const keyPrefix = apiKey.slice(0, 12);
  modelCooldownUntil.delete(model);
  if (cachedModelList.keyPrefix === keyPrefix && cachedModelList.models.length > 0) {
    cachedModelList.models = [
      model,
      ...cachedModelList.models.filter((m) => m !== model),
    ];
  }
}

async function executeGeminiRequest({ apiKey, contents, options = {} }) {
  let aiResponse = null;
  let usedModel = CANDIDATE_MODELS[0].replace(/^models\//, '');
  const startTime = Date.now();
  const retryableStatuses = new Set([404, 429, 500, 502, 503, 504]);

  try {
    const modelsToTry = (await resolveOrderedModels(apiKey)).slice(0, 4);

    for (const model of modelsToTry) {
      usedModel = model;
      const attemptStart = Date.now();
      try {
        aiResponse = await callGeminiWithModel(usedModel, apiKey, contents, options);
        console.log(
          `[AI Timing] Model=${usedModel} Status=${aiResponse?.status} Attempt=${Date.now() - attemptStart}ms Total=${Date.now() - startTime}ms`
        );
        if (aiResponse.ok) {
          promoteModel(apiKey, usedModel);
          break;
        }
        if (retryableStatuses.has(aiResponse.status)) {
          modelCooldownUntil.set(usedModel, Date.now() + COOLDOWN_MS);
        } else {
          break;
        }
      } catch (singleErr) {
        modelCooldownUntil.set(usedModel, Date.now() + COOLDOWN_MS);
        console.warn(`[AI Network] Model ${usedModel} failed (${Date.now() - attemptStart}ms):`, singleErr?.message || singleErr);
        aiResponse = {
          ok: false,
          status: 'network-timeout',
          text: async () => singleErr?.message || 'Network timeout',
        };
      }
    }
  } catch (netErr) {
    console.warn(`[AI Network] Failed reaching Gemini (${usedModel}) in ${Date.now() - startTime}ms:`, netErr?.message || netErr);
    return {
      aiResponse: {
        ok: false,
        status: 'network-timeout',
        text: async () => netErr?.message || 'Network timeout',
      },
      usedModel,
    };
  }

  return { aiResponse, usedModel };
}

function getLangInstruction(language) {
  if (language === 'Sinhala') {
    return 'Respond strictly in clear, natural Sinhala (සිංහල Unicode script).';
  }
  if (language === 'Singlish') {
    return 'Respond in natural Sri Lankan Singlish (Sinhala words in English letters, clear & concise for tea factory managers).';
  }
  return 'Respond in clear, concise professional English.';
}

function safeParseJsonText(rawText) {
  if (!rawText) return null;
  try {
    return JSON.parse(rawText);
  } catch {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        return JSON.parse(jsonMatch[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function discoverAvailableGeminiModels(apiKey) {
  try {
    const res = await httpsRequest(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      { timeoutMs: 12000 }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const models = Array.isArray(data?.models) ? data.models : [];
    const usable = models
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          /gemini/i.test(m.name || '') &&
          !/thinking|image|tts|audio|live|embedding/i.test(m.name || '')
      )
      .map((m) => (m.name || '').replace(/^models\//, ''));

    const priorityPatterns = [
      /^gemini-2\.5-flash-lite$/i,
      /^gemini-2\.0-flash$/i,
      /^gemini-2\.5-flash$/i,
      /^gemini-2\.0-flash-lite$/i,
      /^gemini-flash-latest$/i,
      /^gemini-1\.5-flash$/i,
    ];

    const ordered = [];
    for (const pat of priorityPatterns) {
      const match = usable.find((name) => pat.test(name));
      if (match && !ordered.includes(match)) ordered.push(match);
    }
    for (const name of usable) {
      if (/flash/i.test(name) && !ordered.includes(name)) ordered.push(name);
    }
    return ordered.length > 0 ? ordered : usable;
  } catch {
    return [];
  }
}

function extractNumbers(obj, prefix = '', results = []) {
  if (!obj || typeof obj !== 'object') return results;
  if (Array.isArray(obj)) {
    obj.slice(0, 15).forEach((item, idx) => extractNumbers(item, `${prefix}[${idx}]`, results));
    return results;
  }
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === 'number' && Number.isFinite(v)) {
      results.push({ key, value: v });
    } else if (v && typeof v === 'object') {
      extractNumbers(v, key, results);
    }
  }
  return results;
}

function buildStatisticalFallback({ sectionName, reportTitle, summaryData, question, language, hasApiKey = false }) {
  const isSinhala = language === 'Sinhala';
  const isSinglish = language === 'Singlish';

  const highlights = [];
  const anomalies = [];
  const recommendations = [];

  const totals = summaryData?.totals || {};
  const filters = summaryData?.filters || {};
  const rows = Array.isArray(summaryData?.rows) ? summaryData.rows : [];
  const recordCount = summaryData?.recordCount ?? rows.length;

  // Format key totals
  const totalEntries = Object.entries(totals).slice(0, 5);
  if (totalEntries.length > 0) {
    const formattedTotals = totalEntries
      .map(([k, v]) => `${k}: ${typeof v === 'number' ? Number(v.toFixed(2)).toLocaleString() : v}`)
      .join(' | ');
    highlights.push(
      isSinhala
        ? `ප්‍රධාන එකතුවන් — ${formattedTotals}`
        : isSinglish
        ? `Pradhana Totals — ${formattedTotals}`
        : `Key Totals — ${formattedTotals}`
    );
  }

  // Domain-specific checks
  if (typeof totals.outTurnPct === 'number') {
    if (totals.outTurnPct < 20) {
      anomalies.push(
        isSinhala
          ? `සාමාන්‍ය Out-Turn % (${totals.outTurnPct.toFixed(2)}%) 20% ට වඩා අඩුයි. අමු දළු තත්ත්වය හෝ වියළීමේ කාලය පරීක්ෂා කරන්න.`
          : isSinglish
          ? `Average Out-Turn % (${totals.outTurnPct.toFixed(2)}%) 20% ta wada adui. Amu dalu quality ho dryer temperature check karanna.`
          : `Average Out-Turn (${totals.outTurnPct.toFixed(2)}%) is below 20%. Review green leaf quality and drying duration.`
      );
    } else {
      highlights.push(
        isSinhala
          ? `Out-Turn % (${totals.outTurnPct.toFixed(2)}%) හොඳ මට්ටමක පවතී.`
          : isSinglish
          ? `Out-Turn % (${totals.outTurnPct.toFixed(2)}%) hoda mattamaka thiyenawa.`
          : `Healthy overall Out-Turn at ${totals.outTurnPct.toFixed(2)}%.`
      );
    }
  }

  if (typeof totals.totalGL === 'number' && typeof totals.totalReturnedGL === 'number' && totals.totalGL > 0) {
    const returnPct = (totals.totalReturnedGL / totals.totalGL) * 100;
    if (returnPct > 25) {
      anomalies.push(
        isSinhala
          ? `ආපසු යැවූ දළු ප්‍රමාණය (${returnPct.toFixed(1)}%) ඉහළයි — තෝරාගැනීමේදී වැඩි දළු ප්‍රමාණයක් ඉවත් වී ඇත.`
          : isSinglish
          ? `Return karapu green leaf pramanaya (${returnPct.toFixed(1)}%) wadi — selection wala waste wadi wela thiyenawa.`
          : `High Green Leaf return rate (${returnPct.toFixed(1)}% of received weight). Inspect leaf sorting criteria.`
      );
    }
  }

  // Row-level highlights (find highest numeric metric if rows exist)
  if (rows.length > 0) {
    const firstRow = rows[0];
    const labelKey = Object.keys(firstRow).find((k) => typeof firstRow[k] === 'string') || 'item';
    const numericKey = Object.keys(firstRow).find(
      (k) => typeof firstRow[k] === 'number' && Number.isFinite(firstRow[k]) && k !== 'rank'
    );
    if (numericKey) {
      const sorted = [...rows].sort((a, b) => (Number(b[numericKey]) || 0) - (Number(a[numericKey]) || 0));
      const top = sorted[0];
      if (top) {
        highlights.push(
          isSinhala
            ? `ඉහළම අගය (${numericKey}): ${top[labelKey]} (${Number(top[numericKey]).toLocaleString()})`
            : isSinglish
            ? `Wadima agaya (${numericKey}): ${top[labelKey]} (${Number(top[numericKey]).toLocaleString()})`
            : `Top ${labelKey} by ${numericKey}: ${top[labelKey]} (${Number(top[numericKey]).toLocaleString()})`
        );
      }
    }
  }

  if (highlights.length === 0) {
    const nums = extractNumbers(summaryData).slice(0, 4);
    if (nums.length > 0) {
      highlights.push(nums.map((n) => `${n.key}: ${n.value}`).join(' • '));
    } else {
      highlights.push(
        isSinhala
          ? `මෙම වාර්තාවේ වාර්තා ${recordCount} ක් විශ්ලේෂණය කරන ලදී.`
          : isSinglish
          ? `Me report eke records ${recordCount}k analyze kala.`
          : `Analyzed ${recordCount} record(s) in this report.`
      );
    }
  }

  if (anomalies.length === 0) {
    anomalies.push(
      isSinhala
        ? 'විශේෂ අසාමාන්‍යතා හඳුනාගෙන නොමැත.'
        : isSinglish
        ? 'Loku abnormalities monawath hoyaganna labune na.'
        : 'No major statistical anomalies detected in the current filtered view.'
    );
  }

  recommendations.push(
    isSinhala
      ? 'සතිපතා සහ මාසික ප්‍රවණතා සංසන්දනය කර පිරිවැය අඩු කිරීමට පියවර ගන්න.'
      : isSinglish
      ? 'Giya mase data ekka compare karala Out-Turn % saha cost per kg wadi/adu wena widiha balanna.'
      : 'Compare these figures with the previous period to track Out-Turn %, cost per kg, and resource efficiency.'
  );
  recommendations.push(
    hasApiKey
      ? isSinhala
        ? 'Gemini AI සේවාව තාවකාලිකව කාර්යබහුලයි. තත්පර කිහිපයකින් නැවත උත්සාහ කරන්න (Re-Analyze).'
        : isSinglish
        ? 'Gemini AI server eka danata tikak busy (503). Tika welawakin aayeth Re-Analyze click karanna.'
        : 'Gemini AI servers are temporarily busy. Click Refresh / Re-Analyze in a few seconds.'
      : isSinhala
      ? 'සම්පූර්ණ AI ප්‍රශ්න-පිළිතුරු සඳහා backend/.env හි GEMINI_API_KEY එක් කරන්න.'
      : isSinglish
      ? 'Full AI insights saha natural-language Q&A active karanna backend/.env file eke GEMINI_API_KEY add karanna.'
      : 'Add GEMINI_API_KEY to backend/.env to unlock full Gemini AI natural-language analysis and Q&A.'
  );

  const filterDesc = Object.entries(filters)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');

  const summary = isSinhala
    ? `${sectionName} — ${reportTitle} (${recordCount} වාර්තා${filterDesc ? `, ${filterDesc}` : ''}) සංඛ්‍යානමය විශ්ලේෂණය සම්පූර්ණයි.`
    : isSinglish
    ? `${sectionName} — ${reportTitle} (${recordCount} records${filterDesc ? `, ${filterDesc}` : ''}) statistical summary eka haduwa.`
    : `Statistical overview for ${sectionName} — ${reportTitle} (${recordCount} records${filterDesc ? `, ${filterDesc}` : ''}).`;

  let answer = null;
  if (question && question.trim()) {
    answer = isSinhala
      ? `ඔබේ ප්‍රශ්නය ("${question.trim()}") සඳහා AI පිළිතුරු ලබාගැනීමට backend/.env හි GEMINI_API_KEY එක් කරන්න. දැනට ඉහත සංඛ්‍යානමය සාරාංශය බලන්න.`
      : isSinglish
      ? `Oyage prashnaya ("${question.trim()}") AI eken ahanna backend/.env eke GEMINI_API_KEY add karanna. Danata ihatha statistical summary eka balanna.`
      : `To answer "${question.trim()}" with natural-language AI reasoning, add GEMINI_API_KEY in backend/.env. Meanwhile, key metrics are summarized above.`;
  }

  return {
    mode: 'statistical',
    headline: `${reportTitle} — Smart Summary`,
    summary,
    highlights,
    anomalies,
    recommendations,
    answer,
  };
}

export const analyzeReport = async (req, res) => {
  try {
    const {
      sectionName = 'Operations',
      reportTitle = 'Production Report',
      summaryData = {},
      question = '',
      language = 'English',
    } = req.body || {};

    if (!summaryData || typeof summaryData !== 'object') {
      return res.status(400).json({ message: 'summaryData object is required.' });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      const fallback = buildStatisticalFallback({
        sectionName,
        reportTitle,
        summaryData,
        question,
        language,
        hasApiKey: true,
      });
      return res.status(200).json(fallback);
    }

    // Keep payload compact so free-tier token limits are respected
    const compactJson = JSON.stringify(summaryData).slice(0, 14000);

    const langInstruction = getLangInstruction(language);

    const prompt = `You are a senior Tea Factory Operations & Financial Analyst for Athukorala Group (Unified Management System).
Analyze the following aggregated report data from the "${sectionName}" section ("${reportTitle}").
${langInstruction}

Rules:
- Base EVERY number and fact strictly on the provided JSON data. Do not invent numbers.
- Focus on actionable insights: Out-Turn %, yield, cost efficiency, stock health, quality differences, or unusual drops/spikes.
- Keep bullet points crisp and practical (max 4 per list).
${question && question.trim() ? `- The user also asked this specific question: "${question.trim()}". Answer it directly in the "answer" field.` : '- Set "answer" to null.'}

Return valid JSON matching this exact schema:
{
  "headline": "Short 5-8 word headline",
  "summary": "2-3 sentence executive summary",
  "highlights": ["3-4 key positive or notable metric points"],
  "anomalies": ["1-3 risks, drops, high costs, or 'No major anomalies detected'"],
  "recommendations": ["2-3 practical next steps for factory management"],
  "answer": "Direct answer to user's question or null"
}

Report Data JSON:
${compactJson}`;

    const { aiResponse, usedModel } = await executeGeminiRequest({
      apiKey,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      options: { responseMimeType: 'application/json', maxOutputTokens: 1024 },
    });

    if (!aiResponse || !aiResponse.ok) {
      const errStatus = aiResponse ? aiResponse.status : 'network';
      const errText = aiResponse ? await aiResponse.text().catch(() => '') : '';
      console.warn(`[AI Analyze] Gemini API returned ${errStatus} (${usedModel}): ${errText.slice(0, 200)}`);
      const fallback = buildStatisticalFallback({
        sectionName,
        reportTitle,
        summaryData,
        question,
        language,
        hasApiKey: true,
      });
      return res.status(200).json({
        ...fallback,
        aiNotice: `Gemini API unavailable (HTTP ${errStatus} on ${usedModel}); showing statistical summary.`,
      });
    }

    const raw = await aiResponse.json();
    const rawText = raw?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = safeParseJsonText(rawText);

    if (!parsed || typeof parsed !== 'object') {
      const fallback = buildStatisticalFallback({
        sectionName,
        reportTitle,
        summaryData,
        question,
        language,
        hasApiKey: true,
      });
      return res.status(200).json(fallback);
    }

    return res.status(200).json({
      mode: 'gemini-ai',
      model: usedModel,
      headline: parsed.headline || `${reportTitle} — AI Analysis`,
      summary: parsed.summary || '',
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      answer: parsed.answer || null,
    });
  } catch (error) {
    console.error('AI Report Analysis Error:', error);
    return res.status(500).json({ message: 'Failed to analyze report.' });
  }
};

// ───────────────────────────────────────────────────────────────────────────
// Admin AI Analyze Page: Uploaded Report Auto-Analysis (PDF / Excel / CSV / Image)
// ───────────────────────────────────────────────────────────────────────────
export const analyzeUploadedReport = async (req, res) => {
  try {
    const {
      fileName = 'Uploaded Report',
      mimeType = '',
      fileBase64 = '',
      parsedText = '',
      parsedSummary = null,
      language = 'English',
    } = req.body || {};

    if (!fileBase64 && !parsedText) {
      return res.status(400).json({ message: 'Please upload a valid report file.' });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      const fallback = buildStatisticalFallback({
        sectionName: 'Uploaded Report',
        reportTitle: fileName,
        summaryData: parsedSummary || { note: parsedText?.slice(0, 500) || fileName },
        language,
      });
      return res.status(200).json({
        ...fallback,
        keyMetrics: [],
        extractedContext: parsedText ? parsedText.slice(0, 8000) : '',
      });
    }

    const langInstruction = getLangInstruction(language);
    const parts = [];

    if (fileBase64 && (mimeType === 'application/pdf' || mimeType.startsWith('image/'))) {
      parts.push({
        inline_data: {
          mime_type: mimeType,
          data: fileBase64,
        },
      });
    }

    const textDataSection = parsedText
      ? `\nExtracted Tabular/Text Content from "${fileName}":\n${parsedText.slice(0, 18000)}`
      : '';

    const summarySection = parsedSummary
      ? `\nPre-computed Sheet Stats:\n${JSON.stringify(parsedSummary).slice(0, 4000)}`
      : '';

    parts.push({
      text: `You are an expert Tea Factory & Business Report Analyst for Athukorala Group (Unified Management System).
Carefully inspect the uploaded report ("${fileName}").
${langInstruction}

Rules:
- Base EVERY figure, date, item name, and percentage strictly on the uploaded file content. Never invent numbers.
- Identify key totals, averages, Out-Turn %, costs, stocks, top/bottom performers, and any anomalies or missing/unusual entries.
- Provide up to 4 crisp keyMetrics cards with short labels and formatted values (e.g. "Total Made Tea": "294.23 kg").
- Also produce a concise "extractedContext" (plain-text digest of key figures & rows from the report, max 2500 chars) to aid follow-up chat.

Return ONLY valid JSON matching this schema:
{
  "headline": "Short 5-9 word title describing this report",
  "summary": "3-4 sentence comprehensive executive overview",
  "keyMetrics": [
    { "label": "Metric Name", "value": "Formatted Value" }
  ],
  "highlights": ["3-5 important observations & top metrics"],
  "anomalies": ["1-4 risks, drops, discrepancies, or 'No major anomalies detected'"],
  "recommendations": ["2-4 practical recommendations for management"],
  "extractedContext": "Concise factual digest of key figures from the report"
}${summarySection}${textDataSection}`,
    });

    const { aiResponse, usedModel } = await executeGeminiRequest({
      apiKey,
      contents: [{ role: 'user', parts }],
      options: { responseMimeType: 'application/json', maxOutputTokens: 1050, timeoutMs: 22000 },
    });

    if (!aiResponse || !aiResponse.ok) {
      const errStatus = aiResponse ? aiResponse.status : 'network';
      const errText = aiResponse ? await aiResponse.text().catch(() => '') : '';
      console.warn(`[AI Upload Analyze] Gemini error ${errStatus} (${usedModel}): ${errText.slice(0, 200)}`);
      const fallback = buildStatisticalFallback({
        sectionName: 'Uploaded Report',
        reportTitle: fileName,
        summaryData: parsedSummary || { fileName, preview: parsedText?.slice(0, 400) || '' },
        language,
        hasApiKey: true,
      });
      return res.status(200).json({
        ...fallback,
        keyMetrics: [],
        extractedContext: parsedText ? parsedText.slice(0, 8000) : '',
        aiNotice: `Gemini API unavailable (HTTP ${errStatus} on ${usedModel}); showing statistical summary.`,
      });
    }

    const raw = await aiResponse.json();
    const rawText = raw?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const parsed = safeParseJsonText(rawText);

    if (!parsed || typeof parsed !== 'object') {
      return res.status(200).json({
        mode: 'gemini-ai',
        model: usedModel,
        headline: `${fileName} — Analysis`,
        summary: rawText || 'Report analyzed.',
        keyMetrics: [],
        highlights: [],
        anomalies: [],
        recommendations: [],
        extractedContext: parsedText ? parsedText.slice(0, 8000) : '',
      });
    }

    return res.status(200).json({
      mode: 'gemini-ai',
      model: usedModel,
      headline: parsed.headline || `${fileName} — AI Analysis`,
      summary: parsed.summary || '',
      keyMetrics: Array.isArray(parsed.keyMetrics) ? parsed.keyMetrics.slice(0, 6) : [],
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights : [],
      anomalies: Array.isArray(parsed.anomalies) ? parsed.anomalies : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      extractedContext: parsed.extractedContext || (parsedText ? parsedText.slice(0, 8000) : ''),
    });
  } catch (error) {
    console.error('AI Upload Analysis Error:', error);
    return res.status(500).json({ message: 'Failed to analyze uploaded report.' });
  }
};

// ───────────────────────────────────────────────────────────────────────────
// Admin AI Analyze Page: Interactive Multi-turn Chat About Uploaded Report
// ───────────────────────────────────────────────────────────────────────────
export const chatUploadedReport = async (req, res) => {
  try {
    const {
      fileName = 'Uploaded Report',
      mimeType = '',
      fileBase64 = '',
      parsedText = '',
      extractedContext = '',
      messages = [],
      question = '',
      language = 'English',
    } = req.body || {};

    if (!question || !question.trim()) {
      return res.status(400).json({ message: 'Please enter a question.' });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(200).json({
        mode: 'statistical',
        reply:
          language === 'Sinhala'
            ? 'සම්පූර්ණ AI Chat භාවිතා කිරීමට backend/.env හි GEMINI_API_KEY එක් කර server එක restart කරන්න.'
            : language === 'Singlish'
            ? 'Full AI Chat active karanna backend/.env file eke GEMINI_API_KEY add karala server eka restart karanna.'
            : 'Please add GEMINI_API_KEY in backend/.env and restart the backend server to chat with uploaded reports.',
      });
    }

    const langInstruction = getLangInstruction(language);

    const contextParts = [];
    const hasRichExtractedContext = Boolean(extractedContext && extractedContext.length > 150);
    const shouldIncludeBinary =
      fileBase64 &&
      (mimeType === 'application/pdf' || mimeType.startsWith('image/')) &&
      (!hasRichExtractedContext || fileBase64.length <= 1500000);

    if (shouldIncludeBinary) {
      contextParts.push({
        inline_data: {
          mime_type: mimeType,
          data: fileBase64,
        },
      });
    }

    const contextText = parsedText
      ? parsedText.slice(0, 18000)
      : extractedContext
      ? extractedContext.slice(0, 6000)
      : '';

    contextParts.push({
      text: `You are an intelligent Tea Factory & Management Report Assistant for Athukorala Group.
You are answering questions strictly based on the uploaded report "${fileName}".
${langInstruction}
Be accurate, concise, and helpful. Use bullet points or clear numbers when helpful. If a value is not present in the report, clearly say so instead of guessing.${
        contextText ? `\n\nReport Content:\n${contextText}` : ''
      }`,
    });

    const contents = [
      { role: 'user', parts: contextParts },
      {
        role: 'model',
        parts: [
          {
            text: `Understood. I have reviewed "${fileName}" and am ready to answer questions accurately based only on its data.`,
          },
        ],
      },
    ];

    if (Array.isArray(messages)) {
      messages.slice(-8).forEach((m) => {
        if (!m?.text) return;
        contents.push({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: String(m.text).slice(0, 2000) }],
        });
      });
    }

    contents.push({
      role: 'user',
      parts: [{ text: question.trim() }],
    });

    const { aiResponse, usedModel } = await executeGeminiRequest({
      apiKey,
      contents,
      options: { maxOutputTokens: 1200, temperature: 0.3 },
    });

    if (!aiResponse || !aiResponse.ok) {
      const errStatus = aiResponse ? aiResponse.status : 'network';
      const errText = aiResponse ? await aiResponse.text().catch(() => '') : '';
      console.warn(`[AI Chat] Gemini error ${errStatus} (${usedModel}): ${errText.slice(0, 200)}`);
      return res.status(502).json({
        message: `AI service returned HTTP ${errStatus}. Please try again in a moment.`,
      });
    }

    const raw = await aiResponse.json();
    const reply =
      raw?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      'I could not generate a response for that question.';

    return res.status(200).json({
      mode: 'gemini-ai',
      model: usedModel,
      reply,
    });
  } catch (error) {
    console.error('AI Chat Upload Error:', error);
    return res.status(500).json({ message: 'Failed to process chat message.' });
  }
};
