import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { aiPlanSchema, validatePlanAgainstSchema } from '../validators/aiPlanSchema.js';

function getGeminiClient() {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    const err = new Error(
      'Gemini AI is not configured. Please set a valid GEMINI_API_KEY in the backend .env file.'
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

function extractJsonFromText(text) {
  const trimmed = String(text || '').trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const jsonCandidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(jsonCandidate);
}

/**
 * Step 1 of AI workflow: Send question + dataset schema to Gemini
 * and receive a strict, validated JSON analysis plan.
 */
export async function generateAnalysisPlan(question, dataset) {
  const ai = getGeminiClient();

  const schemaSummary = dataset.columns.map((c) => ({
    name: c.name,
    type: c.type,
    sampleValues: c.sampleValues?.slice(0, 3) || [],
    missingCount: c.missingCount,
  }));

  const systemPrompt = `You are a data analytics planner. You MUST return ONLY a valid JSON object (no markdown, no explanation) describing how to answer the user's question using the provided dataset schema.

Allowed operations:
- "AGGREGATE": group by a column (or overall) and compute SUM, COUNT, AVERAGE, MIN, or MAX on a numeric metricColumn (or COUNT without metricColumn).
- "TREND": time-series aggregation over a dateColumn with dateGranularity ("day", "month", or "year").
- "MISSING_VALUES": inspect missing values across all columns.
- "ANOMALIES": detect outliers/unusual values in a numeric metricColumn.
- "DUPLICATES": detect duplicate records in the dataset.
- "RAW": return sample/filtered rows.

Rules:
1. Only use exact column names from the provided schema.
2. Never invent column names.
3. For SUM, AVERAGE, MIN, MAX, metricColumn MUST be a "numeric" column.
4. For TREND, dateColumn MUST be a "date" column.
5. Output JSON matching this exact structure:
{
  "operation": "AGGREGATE" | "TREND" | "MISSING_VALUES" | "ANOMALIES" | "DUPLICATES" | "RAW",
  "aggregation": "SUM" | "COUNT" | "AVERAGE" | "MIN" | "MAX" | null,
  "metricColumn": string | null,
  "groupByColumn": string | null,
  "dateColumn": string | null,
  "dateGranularity": "day" | "month" | "year" | null,
  "filters": [{ "column": string, "operator": "eq"|"neq"|"gt"|"gte"|"lt"|"lte"|"contains", "value": string|number|boolean }],
  "sortOrder": "asc" | "desc",
  "limit": number (1 to 200),
  "recommendedChart": "bar" | "line" | "pie" | "area" | "table",
  "title": string,
  "yLabel": string
}`;

  const userPrompt = `Dataset Name: ${dataset.name}
Row Count: ${dataset.rowCount}
Columns: ${JSON.stringify(schemaSummary)}

User Question: "${question}"`;

  let rawResponseText = '';
  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: [
        { role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] },
      ],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });
    rawResponseText = response.text || '';
  } catch (apiErr) {
    const err = new Error(
      `Gemini AI service error: ${apiErr?.message || 'Unable to reach Gemini API.'}`
    );
    err.statusCode = 503;
    throw err;
  }

  let parsedJson;
  try {
    parsedJson = extractJsonFromText(rawResponseText);
  } catch {
    const err = new Error('Gemini returned an invalid JSON analysis plan.');
    err.statusCode = 502;
    throw err;
  }

  const validated = aiPlanSchema.safeParse(parsedJson);
  if (!validated.success) {
    const err = new Error(
      `AI analysis plan failed validation: ${validated.error.issues[0]?.message || 'Invalid plan structure'}`
    );
    err.statusCode = 422;
    throw err;
  }

  try {
    validatePlanAgainstSchema(validated.data, dataset.columns);
  } catch (schemaErr) {
    const err = new Error(schemaErr.message);
    err.statusCode = 422;
    throw err;
  }

  return validated.data;
}

/**
 * Step 2 of AI workflow: Send computed results back to Gemini
 * to generate a clear plain-English explanation and key takeaways.
 */
export async function generateResultExplanation(question, plan, results) {
  const ai = getGeminiClient();

  const previewResults = results.slice(0, 25);
  const prompt = `You are a helpful data analyst. Based ONLY on the computed results below, write a clear, accurate, plain-English summary answering the user's question, plus 2-4 concise bullet-point insights.

Return ONLY valid JSON:
{
  "explanation": "2-3 sentence clear answer citing the actual numbers from the results.",
  "insights": ["Insight 1", "Insight 2", "Insight 3"]
}

User Question: "${question}"
Analysis Title: "${plan.title}"
Operation: ${plan.operation} (${plan.aggregation || 'N/A'})
Computed Results (top ${previewResults.length} of ${results.length} rows):
${JSON.stringify(previewResults)}`;

  try {
    const response = await ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const parsed = extractJsonFromText(response.text || '');
    return {
      explanation:
        typeof parsed.explanation === 'string' && parsed.explanation.trim()
          ? parsed.explanation.trim()
          : 'Analysis completed successfully.',
      insights: Array.isArray(parsed.insights)
        ? parsed.insights.filter((i) => typeof i === 'string').slice(0, 5)
        : [],
    };
  } catch (apiErr) {
    const err = new Error(
      `Gemini AI explanation error: ${apiErr?.message || 'Unable to generate explanation.'}`
    );
    err.statusCode = 503;
    throw err;
  }
}
