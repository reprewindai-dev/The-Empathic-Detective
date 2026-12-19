import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { PSYCHOLOGICAL_FRAMEWORKS } from './src/data/masterPlanData.ts';
import { cosineSimilarity } from './src/utils/strategyMath.ts';
import { selectWeightedFormat } from './src/utils/rsiEngine.ts';

function assertLocalOllamaUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('Provide a local Ollama URL (e.g., http://localhost:11434).');
  }
  const parsed = new URL(rawUrl.trim());
  const allowedHosts = new Set(['localhost', '127.0.0.1']);
  if (!['http:', 'https:'].includes(parsed.protocol) || !allowedHosts.has(parsed.hostname)) {
    throw new Error('For security, Ollama endpoints must point to localhost or 127.0.0.1.');
  }
  return parsed.origin;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig require v1beta)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const EMPATHIC_SYSTEM_INSTRUCTION = `You are the senior editorial strategist and forensic psychology researcher for "The Empathic Detective" — a dignified, ethics-first psychological true crime documentary channel.
Core tagline: "We explore the mind behind the mystery, not the gore behind the headline."
Non-negotiable ethics rules:
1. Protect victim dignity: center humanity over trauma, never generate gratuitous graphic details.
2. Anonymize sensitive private details where naming serves no educational purpose.
3. Never glorify perpetrators; explain behavioral mechanisms without excusing harmful acts.
4. Distinguish clearly between confirmed facts, disputed accounts, and psychological frameworks.
5. Maintain an empathetic, reflective, intellectually rigorous tone (never sensationalist or melodramatic).`;

function extractErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: 'Gemini API key is missing or invalid. Check your key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API quota reached. Please wait a moment or check your billing settings.',
    };
  }
  return { status: 500, message: raw || 'An unexpected server error occurred.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  // 1. Script Architect: High-Thinking 4-Movement Drafting (gemini-4-hydrogen, ThinkingLevel.HIGH)
  //    or Low-Latency Engagement/Hook Ideation (gemini-3.1-flash-lite)
  app.post('/api/script/assist', async (req, res) => {
    try {
      const { mode, title, thesis, formatName, currentMovements } = req.body ?? {};
      if (!title || typeof title !== 'string' || !thesis || typeof thesis !== 'string') {
        return res.status(400).json({ error: 'Please provide both an episode title and psychological thesis.' });
      }

      if (mode === 'fast-hooks') {
        const response = await ai.models.generateContent({
          model: 'gemini-3.1-flash-lite',
          contents: `Create concise engagement assets for an episode of The Empathic Detective.
Episode Title: ${title}
Format: ${formatName || 'Mini-Documentary'}
Psychological Thesis: ${thesis}

Return JSON with:
- midStoryQuestion: one thoughtful mid-video pause question (under 28 words)
- pinnedQuestion: one reflective pinned comment discussion prompt (under 32 words)
- shortHooks: array of 3 standalone 60-second "Psychology Minute" short-form hooks derived from this thesis
- ethicsReminder: one specific ethical guardrail to apply while editing this story`,
          config: {
            systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                midStoryQuestion: { type: Type.STRING },
                pinnedQuestion: { type: Type.STRING },
                shortHooks: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                ethicsReminder: { type: Type.STRING },
              },
              required: ['midStoryQuestion', 'pinnedQuestion', 'shortHooks', 'ethicsReminder'],
            },
          },
        });

        const parsed = JSON.parse((response.text ?? '{}').trim());
        return res.json({ model: 'gemini-3.1-flash-lite', result: parsed });
      }

      // Default: Deep 4-Movement Narrative Architect using ThinkingLevel.HIGH
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Draft or refine the Four-Movement Narrative Arc for this episode of The Empathic Detective.
Episode Title: ${title}
Format: ${formatName || 'Mini-Documentary (8-12 minutes)'}
Psychological Thesis: ${thesis}
Existing Draft Notes (if any): ${JSON.stringify(currentMovements || {})}

Write concise, broadcast-ready narration drafts (2-3 dignified paragraphs total across the four movements, ~60-90 words per movement) honoring:
- emotionalHook: Movement One (15-30s) — empathetic psychological question or quiet contrast, zero gore.
- psychologicalDiscovery: Movement Two — evidence-based behavioral framework explaining behavior without excusing harm.
- ethicalReflection: Movement Three — media literacy, prevention, or accountability reflection.
- humanTruth: Movement Four — grounded emotional resolution centered on resilience or community support.`,
        config: {
          systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              emotionalHook: { type: Type.STRING },
              psychologicalDiscovery: { type: Type.STRING },
              ethicalReflection: { type: Type.STRING },
              humanTruth: { type: Type.STRING },
            },
            required: ['emotionalHook', 'psychologicalDiscovery', 'ethicalReflection', 'humanTruth'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ model: 'gemini-4-hydrogen', result: parsed });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 2. Search-Grounded Fact & Clinical Context Verification (gemini-4-hydrogen + googleSearch)
  app.post('/api/research/verify', async (req, res) => {
    try {
      const { query } = req.body ?? {};
      if (!query || typeof query !== 'string' || query.trim().length < 5) {
        return res.status(400).json({ error: 'Enter a psychological claim or case question (at least 5 characters) to verify.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Verify the following psychological concept, behavioral claim, or documentary premise using up-to-date, credible sources.
Query: "${query.trim()}"

Structure your response cleanly into three concise sections:
1. Confirmed Evidence & Clinical Context
2. Nuances, Disputes, or Information Limits
3. Ethical Framing Note for The Empathic Detective`,
        config: {
          systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
          tools: [{ googleSearch: {} }],
        },
      });

      const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const citations = rawChunks
        .map((chunk) => ({
          title: chunk.web?.title || 'Verified Web Source',
          uri: chunk.web?.uri || '',
        }))
        .filter((item) => Boolean(item.uri));

      // Deduplicate by URI
      const uniqueCitations = Array.from(
        new Map(citations.map((c) => [c.uri, c])).values()
      );

      return res.json({
        model: 'gemini-4-hydrogen',
        summary: response.text ?? '',
        citations: uniqueCitations,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 3. Semantic Case & Framework Matcher (gemini-embedding-2 + server-side cosine similarity)
  app.post('/api/matcher/semantic', async (req, res) => {
    try {
      const { query, episodeSummaries } = req.body ?? {};
      if (!query || typeof query !== 'string' || query.trim().length < 4) {
        return res.status(400).json({ error: 'Describe a case premise, behavioral pattern, or question to run semantic matching.' });
      }

      const frameworkTexts = PSYCHOLOGICAL_FRAMEWORKS.map(
        (fw) => `${fw.title}. ${fw.summary} ${fw.clinicalContext} Keywords: ${fw.keywords.join(', ')}`
      );
      const customEpisodes: Array<{ id: string; title: string; thesis: string }> = Array.isArray(episodeSummaries)
        ? episodeSummaries.slice(0, 12)
        : [];
      const episodeTexts = customEpisodes.map((ep) => `${ep.title}. ${ep.thesis}`);

      const contents = [query.trim(), ...frameworkTexts, ...episodeTexts];

      const embedResponse = await ai.models.embedContent({
        model: 'gemini-embedding-2',
        contents,
      });

      const embeddings = embedResponse.embeddings ?? [];
      const queryVec = embeddings[0]?.values ?? [];
      if (queryVec.length === 0) {
        return res.status(502).json({ error: 'Embedding service returned an empty vector.' });
      }

      const rankedFrameworks = PSYCHOLOGICAL_FRAMEWORKS.map((fw, idx) => {
        const vec = embeddings[1 + idx]?.values ?? [];
        const score = cosineSimilarity(queryVec, vec);
        return {
          id: fw.id,
          similarity: Number(score.toFixed(4)),
        };
      }).sort((a, b) => b.similarity - a.similarity);

      const rankedEpisodes = customEpisodes
        .map((ep, idx) => {
          const vec = embeddings[1 + frameworkTexts.length + idx]?.values ?? [];
          const score = cosineSimilarity(queryVec, vec);
          return {
            id: ep.id,
            similarity: Number(score.toFixed(4)),
          };
        })
        .sort((a, b) => b.similarity - a.similarity);

      return res.json({
        model: 'gemini-embedding-2',
        rankedFrameworks,
        rankedEpisodes,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 4. Audio Field Note & Narrator Voice-Test Transcription (gemini-3.5-transcribe)
  app.post('/api/audio/transcribe', async (req, res) => {
    try {
      const { audioBase64, mimeType } = req.body ?? {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Please attach or record an audio clip first.' });
      }

      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('audio/')
          ? mimeType
          : 'audio/webm';

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: safeMime,
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe this audio accurately for a psychological documentary script dossier, preserving natural pause punctuation.',
            },
          ],
        },
      });

      return res.json({
        model: 'gemini-3.5-transcribe',
        transcript: response.text ?? '',
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 5. Autonomous 24-Hour Channel Engine Cycle Runner (Gemini Cloud or Local Ollama)
  app.post('/api/engine/run-cycle', async (req, res) => {
    try {
      const { cycleNumber = 1, genome, runtimeConfig, existingTitles = [] } = req.body ?? {};
      if (!genome || !genome.formatWeights || !genome.hookWeights) {
        return res.status(400).json({ error: 'Valid engine genome configuration is required.' });
      }

      const targetFormat = selectWeightedFormat(genome.formatWeights, Number(cycleNumber) || 1);
      const hookEntries: Array<[string, number]> = [
        ['Psychological Question', Number(genome.hookWeights.psychologicalQuestion) || 34],
        ['Moral Contrast', Number(genome.hookWeights.moralContrast) || 33],
        ['Case Mystery', Number(genome.hookWeights.caseMystery) || 33],
      ];
      const dominantHook = hookEntries.sort((a, b) => b[1] - a[1])[0][0];

      const avoidList = Array.isArray(existingTitles)
        ? existingTitles.slice(0, 10).join(' | ')
        : '';

      const directives = Array.isArray(genome.promptDirectives)
        ? genome.promptDirectives.join('\n- ')
        : '';

      const cycleNum = Number(cycleNumber) || 1;
      const seasonNumber = Math.floor((cycleNum - 1) / 8) + 1;
      const episodeNumber = ((cycleNum - 1) % 8) + 1;
      const podcastTargetMin = Math.min(12, Math.max(8, Number(genome.podcastTargetMin) || 10));
      const targetShortDurationSec = Math.min(
        60,
        Math.max(45, Number(genome.targetShortDurationSec) || 55)
      );
      const shortsPerEpisode = Math.min(6, Math.max(3, Number(genome.shortsPerEpisode) || 4));
      const approxWordsPerShort = Math.round(targetShortDurationSec * 2.2);

      const corePrompt = `Execute Autonomous 24-Hour Hybrid Production Cycle #${cycleNum} (Season ${seasonNumber}, Episode ${episodeNumber}) for The Empathic Detective (Genome ${genome.version}).
Hybrid Architecture:
1. Anchor Asset: ${podcastTargetMin}-minute audio-first psychological podcast (4 movements).
2. Video Distribution: Condense the podcast into ${shortsPerEpisode} serialized vertical video parts (Part 1 through Part ${shortsPerEpisode}), each strictly paced for ${targetShortDurationSec} seconds (~${approxWordsPerShort} spoken words) with a cliffhanger bridge to the next part and full podcast.
Target Format: ${targetFormat}
Primary Hook Archetype: ${dominantHook}
Active Evolved Directives:
- ${directives}
Avoid duplicating these existing titles: ${avoidList || 'None yet'}

Produce a complete, ready-to-publish hybrid package grounded in real forensic/behavioral psychology (zero gore, full victim dignity, explain behavior without excusing harm).
Return strictly JSON with:
- title (string)
- seriesArcTitle (string: e.g. "Season ${seasonNumber} · The Architecture of Trust")
- altTitles (array of 2 A/B test title variants)
- psychologicalMechanism (string)
- thumbnailBrief (string: atmospheric visual direction, zero graphic crime imagery)
- emotionalHook (string: 40-65 words for Podcast Movement 1)
- psychologicalDiscovery (string: 60-90 words for Podcast Movement 2)
- ethicalReflection (string: 45-70 words for Podcast Movement 3)
- humanTruth (string: 40-60 words for Podcast Movement 4)
- podcastDialogue (array of 6-8 natural dual-host podcast turns between speaker "Marcus" [calm investigative host] and speaker "Elena" [forensic psychology analyst], using occasional natural cues like <breath>, |mhm|, or |yeah| while staying dignified and empathetic)
- shortFormDerivatives (array of ${shortsPerEpisode} one-line summaries for Parts 1..${shortsPerEpisode})
- serializedShorts (array of ${shortsPerEpisode} objects, each with: partNumber (integer 1..${shortsPerEpisode}), title (string), captionHeadline (string, 3-5 uppercase words), spokenScript (string, ~${approxWordsPerShort} words paced for ${targetShortDurationSec}s), cliffhangerBridge (string pointing to next part or full ${podcastTargetMin}-minute podcast))
- midStoryQuestion (string)
- pinnedQuestion (string)
- ethicsAudit: object with booleans privacyProtection, factualResponsibility, victimDignity, emotionalResponsibility, transparency, plus string notes`;

      // Branch A: Local Ollama (Low-RAM Mode)
      if (runtimeConfig?.provider === 'ollama-local') {
        const origin = assertLocalOllamaUrl(runtimeConfig.ollamaUrl);
        const model =
          typeof runtimeConfig.ollamaModel === 'string' && runtimeConfig.ollamaModel.trim()
            ? runtimeConfig.ollamaModel.trim()
            : 'qwen2.5:3b';

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45000);
        try {
          const ollamaRes = await fetch(`${origin}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              model,
              prompt: `${EMPATHIC_SYSTEM_INSTRUCTION}\n\n${corePrompt}`,
              format: 'json',
              stream: false,
              options: { num_ctx: 4096 },
            }),
          });
          clearTimeout(timeout);
          if (!ollamaRes.ok) {
            throw new Error(`Ollama returned HTTP ${ollamaRes.status}. Ensure model "${model}" is pulled.`);
          }
          const ollamaData = await ollamaRes.json();
          const parsed = JSON.parse(ollamaData.response || '{}');
          return res.json({
            runtimeUsed: `ollama/${model}`,
            format: targetFormat,
            hookArchetype: dominantHook,
            seasonNumber,
            episodeNumber,
            podcastDurationMin: podcastTargetMin,
            targetShortDurationSec,
            sources: [],
            payload: parsed,
          });
        } catch (ollamaErr) {
          clearTimeout(timeout);
          const msg = ollamaErr instanceof Error ? ollamaErr.message : String(ollamaErr);
          return res.status(502).json({
            error: `Local Ollama unreachable at ${origin} (${msg}). Start Ollama locally or switch to Cloud Gemini.`,
          });
        }
      }

      // Branch B: Cloud Gemini (Zero local RAM; Search-grounded discovery + structured synthesis)
      const chosenModel =
        runtimeConfig?.geminiModel === 'gemini-4-hydrogen'
          ? 'gemini-4-hydrogen'
          : 'gemini-3.1-flash-lite';

      // Step 1: Grounded psychological topic/source pull via gemini-4-hydrogen + googleSearch
      let groundedSources: Array<{ title: string; uri: string }> = [];
      let topicBrief = '';
      try {
        const discoveryRes = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Identify one compelling, ethically sound behavioral psychology mechanism or documented non-sensationalist forensic psychology pattern ideal for a "${targetFormat}" episode of The Empathic Detective. Avoid: ${avoidList || 'none'}. Summarize the verified mechanism and clinical source in 3 concise sentences.`,
          config: {
            systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
            tools: [{ googleSearch: {} }],
          },
        });
        topicBrief = discoveryRes.text ?? '';
        const chunks = discoveryRes.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        groundedSources = Array.from(
          new Map(
            chunks
              .map((c) => ({ title: c.web?.title || 'Verified Source', uri: c.web?.uri || '' }))
              .filter((c) => Boolean(c.uri))
              .map((c) => [c.uri, c])
          ).values()
        ).slice(0, 4);
      } catch {
        // Proceed with synthesis even if web grounding is momentarily unavailable
      }

      // Step 2: Autonomous structured package + ethics gate synthesis
      const synthesisRes = await ai.models.generateContent({
        model: chosenModel,
        contents: `${topicBrief ? `Grounded Discovery Brief:\n${topicBrief}\n\n` : ''}${corePrompt}`,
        config: {
          systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              seriesArcTitle: { type: Type.STRING },
              altTitles: { type: Type.ARRAY, items: { type: Type.STRING } },
              psychologicalMechanism: { type: Type.STRING },
              thumbnailBrief: { type: Type.STRING },
              emotionalHook: { type: Type.STRING },
              psychologicalDiscovery: { type: Type.STRING },
              ethicalReflection: { type: Type.STRING },
              humanTruth: { type: Type.STRING },
              podcastDialogue: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    speaker: { type: Type.STRING },
                    line: { type: Type.STRING },
                  },
                  required: ['speaker', 'line'],
                },
              },
              shortFormDerivatives: { type: Type.ARRAY, items: { type: Type.STRING } },
              serializedShorts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    partNumber: { type: Type.INTEGER },
                    title: { type: Type.STRING },
                    captionHeadline: { type: Type.STRING },
                    spokenScript: { type: Type.STRING },
                    cliffhangerBridge: { type: Type.STRING },
                  },
                  required: [
                    'partNumber',
                    'title',
                    'captionHeadline',
                    'spokenScript',
                    'cliffhangerBridge',
                  ],
                },
              },
              midStoryQuestion: { type: Type.STRING },
              pinnedQuestion: { type: Type.STRING },
              ethicsAudit: {
                type: Type.OBJECT,
                properties: {
                  privacyProtection: { type: Type.BOOLEAN },
                  factualResponsibility: { type: Type.BOOLEAN },
                  victimDignity: { type: Type.BOOLEAN },
                  emotionalResponsibility: { type: Type.BOOLEAN },
                  transparency: { type: Type.BOOLEAN },
                  notes: { type: Type.STRING },
                },
                required: [
                  'privacyProtection',
                  'factualResponsibility',
                  'victimDignity',
                  'emotionalResponsibility',
                  'transparency',
                  'notes',
                ],
              },
            },
            required: [
              'title',
              'seriesArcTitle',
              'altTitles',
              'psychologicalMechanism',
              'thumbnailBrief',
              'emotionalHook',
              'psychologicalDiscovery',
              'ethicalReflection',
              'humanTruth',
              'podcastDialogue',
              'shortFormDerivatives',
              'serializedShorts',
              'midStoryQuestion',
              'pinnedQuestion',
              'ethicsAudit',
            ],
          },
        },
      });

      const parsed = JSON.parse((synthesisRes.text ?? '{}').trim());
      return res.json({
        runtimeUsed: chosenModel,
        format: targetFormat,
        hookArchetype: dominantHook,
        seasonNumber,
        episodeNumber,
        podcastDurationMin: podcastTargetMin,
        targetShortDurationSec,
        sources: groundedSources,
        payload: parsed,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 6. AI-Assisted RSI Diagnosis & Directive Synthesis (gemini-4-hydrogen ThinkingLevel.HIGH)
  app.post('/api/engine/rsi-analyze', async (req, res) => {
    try {
      const { genome, latestTelemetry } = req.body ?? {};
      if (!genome || !latestTelemetry) {
        return res.status(400).json({ error: 'Provide both current genome and latest telemetry snapshot.' });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `You are the Recursive Self-Improvement (RSI) Policy Architect for a hybrid autonomous psychological true crime engine (The Empathic Detective): 8–12m audio-first podcasts condensed into serialized 45–60s short-form video parts organized into Seasons & Episodes.
Current Genome (${genome.version}): ${JSON.stringify(genome)}
Latest 24h Telemetry Snapshot: ${JSON.stringify(latestTelemetry)}
KPI Targets: Podcast Watch Time >= 65%, CTR >= 5%, Returning Viewers >= 20%, Comment Rate >= 7%, Sub Conversion >= 1%, Short Retention Ratio >= 80% of target short duration (45–60s), Series Part-to-Part Return >= 35%.

Diagnose why retention, CTR, or serialized Part-to-Part continuation is lagging, advise whether the 45–60s short cut window should tighten or expand, and propose 2 concrete autonomous prompt directive mutations for the next 24h cycle while preserving strict victim dignity.
Return JSON with:
- diagnosis (string: concise root-cause analysis including short-form pacing recommendation)
- recommendedDirectives (array of 2 concrete machine-executable prompt directives)
- experimentHypothesis (string: falsifiable prediction for next 24h cycle)`,
        config: {
          systemInstruction: EMPATHIC_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              diagnosis: { type: Type.STRING },
              recommendedDirectives: { type: Type.ARRAY, items: { type: Type.STRING } },
              experimentHypothesis: { type: Type.STRING },
            },
            required: ['diagnosis', 'recommendedDirectives', 'experimentHypothesis'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({ model: 'gemini-4-hydrogen', result: parsed });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 7. Local Ollama Connection Probe (localhost / 127.0.0.1 only)
  app.post('/api/engine/ollama-check', async (req, res) => {
    try {
      const origin = assertLocalOllamaUrl(req.body?.ollamaUrl);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3000);
      try {
        const probe = await fetch(`${origin}/api/tags`, { signal: controller.signal });
        clearTimeout(timer);
        if (!probe.ok) {
          return res.status(502).json({ reachable: false, error: `Ollama responded with HTTP ${probe.status}` });
        }
        const data = await probe.json();
        const models = Array.isArray(data.models)
          ? data.models.map((m: { name?: string }) => m.name).filter(Boolean)
          : [];
        return res.json({ reachable: true, origin, models });
      } catch {
        clearTimeout(timer);
        return res.status(502).json({
          reachable: false,
          error: `No Ollama daemon detected at ${origin}. Run "ollama serve" locally or use Cloud Gemini (0 MB local RAM).`,
        });
      }
    } catch (err) {
      return res.status(400).json({
        reachable: false,
        error: err instanceof Error ? err.message : 'Invalid Ollama URL.',
      });
    }
  });

  // 8. Hybrid Podcast & Serialized Short Voiceover Synthesis (gemini-3.8-flash-lite-tts via v1beta ttsAi)
  app.post('/api/engine/render-tts', async (req, res) => {
    try {
      const { text, voiceName, style } = req.body ?? {};
      if (!text || typeof text !== 'string' || text.trim().length < 10) {
        return res.status(400).json({ error: 'Provide narration script text (at least 10 characters) to synthesize audio.' });
      }

      const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
      const safeVoice = typeof voiceName === 'string' && allowedVoices.has(voiceName) ? voiceName : 'Charon';
      const safeStyle =
        typeof style === 'string' && style.trim().length > 0
          ? style.trim().slice(0, 140)
          : 'Calm, reflective, empathetic documentary podcast narrator with measured pacing';

      // Cap length for snappy low-cost preview synthesis while keeping full serialized shorts intact
      const safeText = text.trim().slice(0, 2600);

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: safeText,
                speechMetadata: {
                  style: safeStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: safeVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'TTS model did not return an audio payload.' });
      }

      return res.json({
        model: 'gemini-3.8-flash-lite-tts',
        voiceName: safeVoice,
        mimeType: 'audio/wav',
        audioBase64: base64Audio,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  // 9. Dual-Host Autonomous Podcast Synthesis (gemini-3.8-flash-tts multiSpeakerVoiceConfig via v1beta ttsAi)
  app.post('/api/engine/render-podcast', async (req, res) => {
    try {
      const { dialogue, hostVoice, analystVoice } = req.body ?? {};
      if (!Array.isArray(dialogue) || dialogue.length < 2) {
        return res.status(400).json({
          error: 'Provide at least 2 dual-host dialogue turns to synthesize an autonomous podcast.',
        });
      }

      const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
      const safeHostVoice =
        typeof hostVoice === 'string' && allowedVoices.has(hostVoice) ? hostVoice : 'Charon';
      const safeAnalystVoice =
        typeof analystVoice === 'string' && allowedVoices.has(analystVoice) ? analystVoice : 'Kore';

      const parts = dialogue
        .slice(0, 12)
        .filter((t: unknown): t is { speaker: string; line: string } => {
          return (
            Boolean(t) &&
            typeof t === 'object' &&
            typeof (t as { line?: unknown }).line === 'string' &&
            (t as { line: string }).line.trim().length > 0
          );
        })
        .map((turn) => {
          const speaker = turn.speaker === 'Elena' ? 'Elena' : 'Marcus';
          const style =
            speaker === 'Marcus'
              ? 'Calm, grounded, empathetic investigative podcast host'
              : 'Articulate, warm, thoughtful forensic psychology analyst co-host';
          return {
            text: `${speaker}: ${turn.line.trim().slice(0, 420)}`,
            speechMetadata: {
              speaker,
              style,
            },
          };
        });

      if (parts.length < 2) {
        return res.status(400).json({ error: 'Dialogue turns must contain non-empty spoken lines.' });
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-tts',
        contents: [
          {
            role: 'user',
            parts,
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            multiSpeakerVoiceConfig: {
              speakerVoiceConfigs: [
                {
                  speaker: 'Marcus',
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: safeHostVoice },
                  },
                },
                {
                  speaker: 'Elena',
                  voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: safeAnalystVoice },
                  },
                },
              ],
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({ error: 'Dual-host podcast TTS model did not return audio.' });
      }

      return res.json({
        model: 'gemini-3.8-flash-tts',
        speakers: { Marcus: safeHostVoice, Elena: safeAnalystVoice },
        mimeType: 'audio/wav',
        audioBase64: base64Audio,
      });
    } catch (err) {
      const { status, message } = extractErrorMessage(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`The Empathic Detective Studio listening on http://localhost:${port}`);
  });
}

startServer();
