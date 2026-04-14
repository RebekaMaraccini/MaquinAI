import { Router } from "express";
import { randomUUID } from "crypto";
import { db } from "@workspace/db";
import { analysisTable, equipmentTable } from "@workspace/db";
import { AnalyzeEquipmentBody, ConfirmAnalysisBody, GetEquipmentAnalysisParams, ConfirmAnalysisParams } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";
import { generateLogisticsCode } from "../equipment";

const router = Router();

// In-memory job store
type JobStatus = "pending" | "processing" | "done" | "error";
interface Job {
  status: JobStatus;
  progress: string;
  data?: Record<string, unknown>;
  error?: string;
}
const jobs = new Map<string, Job>();

// Clean up old jobs after 10 minutes
function scheduleCleanup(jobId: string) {
  setTimeout(() => jobs.delete(jobId), 10 * 60 * 1000);
}

async function runAnalysis(jobId: string, body: ReturnType<typeof AnalyzeEquipmentBody.parse>) {
  const job = jobs.get(jobId)!;

  try {
    job.status = "processing";
    job.progress = "Processando dados do equipamento...";

    const equipmentInfo = body.equipmentData ? JSON.stringify(body.equipmentData, null, 2) : "";
    const textDesc = body.textDescription || "";

    const systemPrompt = `Você é um engenheiro especialista em eficiência energética industrial, Indústria 4.0 e IoT industrial com 20 anos de experiência. Sua função é analisar máquinas e equipamentos industriais e fornecer: (1) diagnósticos energéticos precisos com recomendações de retrofit para redução de CO₂, e (2) recomendações de sensores e dispositivos IoT para monitoramento em tempo real das emissões e consumo. Responda SEMPRE em JSON válido.`;

    const userContent: Array<{type: string; text?: string; image_url?: {url: string; detail: string}}> = [];

    const prompt = `Analise este equipamento industrial e forneça um diagnóstico completo.

${textDesc ? `Descrição do operador: ${textDesc}` : ""}
${equipmentInfo ? `Dados técnicos conhecidos: ${equipmentInfo}` : ""}

Retorne EXATAMENTE este JSON (sem markdown, sem explicações fora do JSON):
{
  "machineSuggestions": [
    {
      "title": "Tipo específico da máquina (ex: Motor de Indução Trifásico 15cv)",
      "description": "Descrição detalhada com características típicas deste tipo",
      "confidence": "high|medium|low"
    }
  ],
  "identifiedType": "tipo principal identificado",
  "identifiedBrand": "marca identificada ou null",
  "identifiedModel": "modelo identificado ou null",
  "estimatedPowerKw": 0.0,
  "estimatedConsumptionHourlyKwh": 0.0,
  "estimatedConsumptionDailyKwh": 0.0,
  "estimatedConsumptionMonthlyKwh": 0.0,
  "estimatedCo2HourlyKg": 0.0,
  "estimatedCo2MonthlyKg": 0.0,
  "efficiencyLevel": "inefficient|average|optimized",
  "problemsFound": ["problema 1", "problema 2"],
  "retrofitRecommendations": [
    {
      "category": "Categoria (ex: Automação, Troca de Componente, Isolamento)",
      "item": "Item específico (ex: Inversor de Frequência VFD)",
      "description": "Como instalar e qual a redução esperada de CO₂",
      "priority": "high|medium|low",
      "estimatedCostBrl": 5000.0
    }
  ],
  "monitoringRecommendations": [
    {
      "category": "Categoria do sensor (ex: Medição de Energia, Temperatura, Vibração, Qualidade de Energia)",
      "item": "Nome do dispositivo IoT (ex: Medidor de Energia IoT Trifásico)",
      "description": "O que o sensor mede, como instalar nesta máquina e como os dados ajudam a monitorar CO₂ em tempo real",
      "specificDevices": "Exemplos reais de produtos disponíveis no Brasil (ex: Schneider PowerTag E, WEG SCC-06, Carlo Gavazzi EM340)",
      "metricsTracked": ["kWh consumido", "kW instantâneo", "CO₂ estimado em tempo real", "fator de potência"],
      "integrations": "SCADA, MQTT, Modbus, plataforma nuvem (ex: EcoStruxure, WEG Motion Fleet)",
      "priority": "high|medium|low",
      "estimatedCostBrl": 1200.0
    }
  ],
  "estimatedRetrofitCostBrl": 0.0,
  "estimatedMonthlySavingsBrl": 0.0,
  "estimatedAnnualSavingsBrl": 0.0,
  "estimatedRoiMonths": 0.0,
  "estimatedConsumptionReductionPct": 0.0,
  "estimatedCo2ReductionKgMonth": 0.0,
  "aiSummary": "Resumo técnico em 3-4 frases sobre o estado, potencial de descarbonização e o que monitorar"
}

Forneça 2-4 sugestões de tipo de máquina no machineSuggestions. Forneça 2-3 recomendações de retrofit (o que FAZER para reduzir CO₂) e 2-3 recomendações de monitoramento (o que INSTALAR para acompanhar CO₂ e energia em tempo real). Baseie-se em dados reais de equipamentos industriais brasileiros. Use custos em BRL realistas.`;

    userContent.push({ type: "text", text: prompt });

    if (body.imageBase64 && body.imageMimeType) {
      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:${body.imageMimeType};base64,${body.imageBase64}`,
          detail: "high",
        },
      });
      job.progress = "Analisando imagem com visão computacional...";
    } else {
      job.progress = "Consultando base de conhecimento industrial...";
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: userContent as Parameters<typeof openai.chat.completions.create>[0]["messages"][0]["content"],
        },
      ],
    });

    job.progress = "Gerando diagnóstico de eficiência...";

    const rawContent = completion.choices[0]?.message?.content || "{}";
    let aiData: Record<string, unknown> = {};
    try {
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) aiData = JSON.parse(jsonMatch[0]);
    } catch {
      aiData = {};
    }

    job.progress = "Salvando resultado...";

    const [analysis] = await db
      .insert(analysisTable)
      .values({
        equipmentId: body.equipmentId ?? null,
        status: "suggestions",
        machineSuggestions: (aiData.machineSuggestions as object[]) ?? [],
        identifiedType: (aiData.identifiedType as string) ?? null,
        identifiedBrand: (aiData.identifiedBrand as string) ?? null,
        identifiedModel: (aiData.identifiedModel as string) ?? null,
        estimatedPowerKw: (aiData.estimatedPowerKw as number) ?? null,
        estimatedConsumptionHourlyKwh: (aiData.estimatedConsumptionHourlyKwh as number) ?? null,
        estimatedConsumptionDailyKwh: (aiData.estimatedConsumptionDailyKwh as number) ?? null,
        estimatedConsumptionMonthlyKwh: (aiData.estimatedConsumptionMonthlyKwh as number) ?? null,
        estimatedCo2HourlyKg: (aiData.estimatedCo2HourlyKg as number) ?? null,
        estimatedCo2MonthlyKg: (aiData.estimatedCo2MonthlyKg as number) ?? null,
        efficiencyLevel: (aiData.efficiencyLevel as string) ?? null,
        problemsFound: (aiData.problemsFound as string[]) ?? [],
        retrofitRecommendations: (aiData.retrofitRecommendations as object[]) ?? [],
        monitoringRecommendations: (aiData.monitoringRecommendations as object[]) ?? [],
        estimatedRetrofitCostBrl: (aiData.estimatedRetrofitCostBrl as number) ?? null,
        estimatedMonthlySavingsBrl: (aiData.estimatedMonthlySavingsBrl as number) ?? null,
        estimatedAnnualSavingsBrl: (aiData.estimatedAnnualSavingsBrl as number) ?? null,
        estimatedRoiMonths: (aiData.estimatedRoiMonths as number) ?? null,
        estimatedConsumptionReductionPct: (aiData.estimatedConsumptionReductionPct as number) ?? null,
        estimatedCo2ReductionKgMonth: (aiData.estimatedCo2ReductionKgMonth as number) ?? null,
        aiSummary: (aiData.aiSummary as string) ?? null,
        rawTextDescription: textDesc || null,
      })
      .returning();

    if (body.equipmentId && analysis) {
      await db
        .update(equipmentTable)
        .set({
          efficiencyLevel: (aiData.efficiencyLevel as string) ?? undefined,
          estimatedPowerKw: (aiData.estimatedPowerKw as number) ?? undefined,
          estimatedCo2MonthlyKg: (aiData.estimatedCo2MonthlyKg as number) ?? undefined,
          estimatedConsumptionMonthlyKwh: (aiData.estimatedConsumptionMonthlyKwh as number) ?? undefined,
          updatedAt: new Date(),
        })
        .where(eq(equipmentTable.id, body.equipmentId));
    }

    job.status = "done";
    job.progress = "Concluído";
    job.data = analysis as Record<string, unknown>;
  } catch (err) {
    job.status = "error";
    job.error = err instanceof Error ? err.message : "Falha na análise";
  }
}

// GET job status (polled by frontend)
router.get("/analysis/jobs/:jobId", (req, res) => {
  // Prevent 304 "Not Modified" responses — polling must always get fresh data
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("Pragma", "no-cache");
  delete req.headers["if-none-match"];
  delete req.headers["if-modified-since"];

  const job = jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json({
    status: job.status,
    progress: job.progress,
    data: job.data ?? null,
    error: job.error ?? null,
  });
});

// POST start analysis job — returns immediately with jobId
router.post("/analysis", async (req, res) => {
  try {
    const body = AnalyzeEquipmentBody.parse(req.body);
    const jobId = randomUUID();

    jobs.set(jobId, { status: "pending", progress: "Iniciando análise..." });
    scheduleCleanup(jobId);

    // Fire and forget — runs in background
    runAnalysis(jobId, body).catch((err) => {
      const job = jobs.get(jobId);
      if (job) { job.status = "error"; job.error = String(err); }
    });

    res.json({ jobId });
  } catch (err) {
    req.log.error({ err }, "Failed to start analysis job");
    res.status(500).json({ error: "Failed to start analysis" });
  }
});

router.get("/equipment/:id/analysis", async (req, res) => {
  try {
    const params = GetEquipmentAnalysisParams.parse({ id: parseInt(req.params.id) });
    const [analysis] = await db
      .select()
      .from(analysisTable)
      .where(eq(analysisTable.equipmentId, params.id))
      .orderBy(desc(analysisTable.createdAt))
      .limit(1);
    if (!analysis) return res.status(404).json({ error: "No analysis found" });
    res.json(analysis);
  } catch (err) {
    req.log.error({ err }, "Failed to get equipment analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/analysis/:id/confirm", async (req, res) => {
  try {
    const params = ConfirmAnalysisParams.parse({ id: parseInt(req.params.id) });
    const body = ConfirmAnalysisBody.parse(req.body);

    const [existing] = await db.select().from(analysisTable).where(eq(analysisTable.id, params.id));
    if (!existing) return res.status(404).json({ error: "Analysis not found" });

    const suggestions = existing.machineSuggestions as Array<{ title: string; description: string; confidence: string }>;
    const selected = suggestions[body.selectedSuggestionIndex];

    // Extra form data optionally sent by client (not in generated Zod schema — read raw)
    const formData = (req.body.equipmentData ?? {}) as Record<string, unknown>;

    let equipmentId = existing.equipmentId;

    if (!equipmentId) {
      // Build equipment name from selected suggestion + brand/model
      const brandPart  = (formData.brand  as string) || existing.identifiedBrand  || "";
      const modelPart  = (formData.model  as string) || existing.identifiedModel  || "";
      const typePart   = (formData.type   as string) || existing.identifiedType   || selected?.title || "Equipamento";
      const nameParts  = [brandPart, modelPart].filter(Boolean);
      const name       = nameParts.length > 0 ? nameParts.join(" ") : selected?.title || typePart;

      const [newEquipment] = await db
        .insert(equipmentTable)
        .values({
          name,
          type:   typePart  || "Desconhecido",
          brand:  brandPart || "Desconhecido",
          model:  modelPart || "Desconhecido",
          yearManufactured:   formData.yearManufactured  ? parseInt(formData.yearManufactured as string)  : undefined,
          voltage:            (formData.voltage    as string) || undefined,
          current:            (formData.current    as string) || undefined,
          power:              (formData.power      as string) || undefined,
          hoursPerDay:        formData.hoursPerDay  ? parseFloat(formData.hoursPerDay as string)  : undefined,
          daysPerWeek:        formData.daysPerWeek  ? parseFloat(formData.daysPerWeek as string)  : undefined,
          sector:             (formData.sector     as string) || undefined,
          location:           (formData.location   as string) || undefined,
          apparentCondition:  (formData.apparentCondition as string) || undefined,
          noiseObserved:      formData.noiseObserved     ? Boolean(formData.noiseObserved)     : undefined,
          heatingObserved:    formData.heatingObserved   ? Boolean(formData.heatingObserved)   : undefined,
          vibrationObserved:  formData.vibrationObserved ? Boolean(formData.vibrationObserved) : undefined,
          operatorNotes:      (formData.operatorNotes as string) || undefined,
          efficiencyLevel:          existing.efficiencyLevel          ?? undefined,
          estimatedPowerKw:         existing.estimatedPowerKw         ?? undefined,
          estimatedCo2MonthlyKg:    existing.estimatedCo2MonthlyKg    ?? undefined,
          estimatedConsumptionMonthlyKwh: existing.estimatedConsumptionMonthlyKwh ?? undefined,
        })
        .returning();

      equipmentId = newEquipment.id;

      // Gera código logístico com o ID real
      const code = generateLogisticsCode(newEquipment.id, newEquipment.sector, newEquipment.type);
      await db.update(equipmentTable)
        .set({ logisticsCode: code })
        .where(eq(equipmentTable.id, newEquipment.id));
    } else {
      await db
        .update(equipmentTable)
        .set({
          efficiencyLevel:                existing.efficiencyLevel                ?? undefined,
          estimatedPowerKw:               existing.estimatedPowerKw               ?? undefined,
          estimatedCo2MonthlyKg:          existing.estimatedCo2MonthlyKg          ?? undefined,
          estimatedConsumptionMonthlyKwh: existing.estimatedConsumptionMonthlyKwh ?? undefined,
          updatedAt: new Date(),
        })
        .where(eq(equipmentTable.id, equipmentId));
    }

    const [updated] = await db
      .update(analysisTable)
      .set({
        status: "confirmed",
        selectedSuggestionIndex: body.selectedSuggestionIndex,
        identifiedType: selected?.title || existing.identifiedType,
        equipmentId,
      })
      .where(eq(analysisTable.id, params.id))
      .returning();

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to confirm analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
