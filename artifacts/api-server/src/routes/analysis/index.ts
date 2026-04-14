import { Router } from "express";
import { db } from "@workspace/db";
import { analysisTable, equipmentTable } from "@workspace/db";
import { AnalyzeEquipmentBody, ConfirmAnalysisBody, GetEquipmentAnalysisParams, ConfirmAnalysisParams } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

const CO2_FACTOR = 0.0817;
const ENERGY_COST_BRL_KWH = 0.70;

router.get("/equipment/:id/analysis", async (req, res) => {
  try {
    const params = GetEquipmentAnalysisParams.parse({ id: parseInt(req.params.id) });
    const [analysis] = await db.select().from(analysisTable)
      .where(eq(analysisTable.equipmentId, params.id))
      .orderBy(desc(analysisTable.createdAt))
      .limit(1);
    if (!analysis) {
      return res.status(404).json({ error: "No analysis found" });
    }
    res.json(analysis);
  } catch (err) {
    req.log.error({ err }, "Failed to get equipment analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/analysis", async (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const sendEvent = (data: object) => {
    res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const body = AnalyzeEquipmentBody.parse(req.body);

    sendEvent({ type: "progress", message: "Processando dados do equipamento..." });

    const equipmentInfo = body.equipmentData ? JSON.stringify(body.equipmentData, null, 2) : "";
    const textDesc = body.textDescription || "";

    const systemPrompt = `Você é um engenheiro especialista em eficiência energética industrial e Indústria 4.0 com 20 anos de experiência. Sua função é analisar máquinas e equipamentos industriais e fornecer diagnósticos energéticos precisos. Responda SEMPRE em JSON válido.`;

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
      "category": "Categoria (ex: Automação, Sensoreamento, Troca de Componente)",
      "item": "Item específico (ex: Inversor de Frequência)",
      "description": "Como aplicar e benefícios esperados",
      "priority": "high|medium|low",
      "estimatedCostBrl": 5000.0
    }
  ],
  "estimatedRetrofitCostBrl": 0.0,
  "estimatedMonthlySavingsBrl": 0.0,
  "estimatedAnnualSavingsBrl": 0.0,
  "estimatedRoiMonths": 0.0,
  "estimatedConsumptionReductionPct": 0.0,
  "estimatedCo2ReductionKgMonth": 0.0,
  "aiSummary": "Resumo técnico em 3-4 frases sobre o estado e potencial de melhoria"
}

Forneça 2-4 sugestões de tipo de máquina no machineSuggestions. Baseie-se em dados reais de equipamentos industriais brasileiros. Use custos em BRL realistas.`;

    userContent.push({ type: "text", text: prompt });

    if (body.imageBase64 && body.imageMimeType) {
      userContent.push({
        type: "image_url",
        image_url: {
          url: `data:${body.imageMimeType};base64,${body.imageBase64}`,
          detail: "high"
        }
      });
      sendEvent({ type: "progress", message: "Analisando imagem com visão computacional..." });
    } else {
      sendEvent({ type: "progress", message: "Consultando base de conhecimento industrial..." });
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent as Parameters<typeof openai.chat.completions.create>[0]["messages"][0]["content"] }
      ],
    });

    sendEvent({ type: "progress", message: "Gerando diagnóstico de eficiência..." });

    const rawContent = completion.choices[0]?.message?.content || "{}";
    let aiData: Record<string, unknown> = {};
    try {
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        aiData = JSON.parse(jsonMatch[0]);
      }
    } catch {
      aiData = {};
    }

    sendEvent({ type: "progress", message: "Salvando resultado no banco de dados..." });

    const [analysis] = await db.insert(analysisTable).values({
      equipmentId: body.equipmentId ?? null,
      status: "suggestions",
      machineSuggestions: (aiData.machineSuggestions as object[]) ?? [],
      identifiedType: aiData.identifiedType as string ?? null,
      identifiedBrand: aiData.identifiedBrand as string ?? null,
      identifiedModel: aiData.identifiedModel as string ?? null,
      estimatedPowerKw: aiData.estimatedPowerKw as number ?? null,
      estimatedConsumptionHourlyKwh: aiData.estimatedConsumptionHourlyKwh as number ?? null,
      estimatedConsumptionDailyKwh: aiData.estimatedConsumptionDailyKwh as number ?? null,
      estimatedConsumptionMonthlyKwh: aiData.estimatedConsumptionMonthlyKwh as number ?? null,
      estimatedCo2HourlyKg: aiData.estimatedCo2HourlyKg as number ?? null,
      estimatedCo2MonthlyKg: aiData.estimatedCo2MonthlyKg as number ?? null,
      efficiencyLevel: aiData.efficiencyLevel as string ?? null,
      problemsFound: (aiData.problemsFound as string[]) ?? [],
      retrofitRecommendations: (aiData.retrofitRecommendations as object[]) ?? [],
      estimatedRetrofitCostBrl: aiData.estimatedRetrofitCostBrl as number ?? null,
      estimatedMonthlySavingsBrl: aiData.estimatedMonthlySavingsBrl as number ?? null,
      estimatedAnnualSavingsBrl: aiData.estimatedAnnualSavingsBrl as number ?? null,
      estimatedRoiMonths: aiData.estimatedRoiMonths as number ?? null,
      estimatedConsumptionReductionPct: aiData.estimatedConsumptionReductionPct as number ?? null,
      estimatedCo2ReductionKgMonth: aiData.estimatedCo2ReductionKgMonth as number ?? null,
      aiSummary: aiData.aiSummary as string ?? null,
      rawTextDescription: textDesc || null,
    }).returning();

    if (body.equipmentId && analysis) {
      await db.update(equipmentTable).set({
        efficiencyLevel: aiData.efficiencyLevel as string ?? undefined,
        estimatedPowerKw: aiData.estimatedPowerKw as number ?? undefined,
        estimatedCo2MonthlyKg: aiData.estimatedCo2MonthlyKg as number ?? undefined,
        estimatedConsumptionMonthlyKwh: aiData.estimatedConsumptionMonthlyKwh as number ?? undefined,
        updatedAt: new Date(),
      }).where(eq(equipmentTable.id, body.equipmentId));
    }

    sendEvent({ type: "result", data: analysis });
    res.end();
  } catch (err) {
    req.log.error({ err }, "Failed to analyze equipment");
    sendEvent({ type: "error", message: "Falha na análise. Verifique a conexão e tente novamente." });
    res.end();
  }
});

router.post("/analysis/:id/confirm", async (req, res) => {
  try {
    const params = ConfirmAnalysisParams.parse({ id: parseInt(req.params.id) });
    const body = ConfirmAnalysisBody.parse(req.body);
    
    const [existing] = await db.select().from(analysisTable).where(eq(analysisTable.id, params.id));
    if (!existing) {
      return res.status(404).json({ error: "Analysis not found" });
    }

    const suggestions = existing.machineSuggestions as Array<{title: string; description: string; confidence: string}>;
    const selected = suggestions[body.selectedSuggestionIndex];

    const [updated] = await db.update(analysisTable)
      .set({
        status: "confirmed",
        selectedSuggestionIndex: body.selectedSuggestionIndex,
        identifiedType: selected?.title || existing.identifiedType,
      })
      .where(eq(analysisTable.id, params.id))
      .returning();

    if (existing.equipmentId) {
      await db.update(equipmentTable).set({
        efficiencyLevel: existing.efficiencyLevel ?? undefined,
        estimatedPowerKw: existing.estimatedPowerKw ?? undefined,
        estimatedCo2MonthlyKg: existing.estimatedCo2MonthlyKg ?? undefined,
        estimatedConsumptionMonthlyKwh: existing.estimatedConsumptionMonthlyKwh ?? undefined,
        updatedAt: new Date(),
      }).where(eq(equipmentTable.id, existing.equipmentId));
    }

    res.json(updated);
  } catch (err) {
    req.log.error({ err }, "Failed to confirm analysis");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
