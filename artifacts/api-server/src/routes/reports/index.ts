import { Router } from "express";
import { db } from "@workspace/db";
import { reportsTable, equipmentTable, analysisTable } from "@workspace/db";
import { GetReportParams, GenerateReportParams } from "@workspace/api-zod";
import { eq, desc } from "drizzle-orm";
import { openai } from "@workspace/integrations-openai-ai-server";

const router = Router();

router.get("/reports/:equipmentId", async (req, res) => {
  try {
    const params = GetReportParams.parse({ equipmentId: parseInt(req.params.equipmentId) });
    const [report] = await db.select().from(reportsTable)
      .where(eq(reportsTable.equipmentId, params.equipmentId))
      .orderBy(desc(reportsTable.generatedAt))
      .limit(1);
    if (!report) {
      return res.status(404).json({ error: "No report found" });
    }
    res.json(report);
  } catch (err) {
    req.log.error({ err }, "Failed to get report");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/reports/:equipmentId/generate", async (req, res) => {
  try {
    const params = GenerateReportParams.parse({ equipmentId: parseInt(req.params.equipmentId) });
    
    const [equipment] = await db.select().from(equipmentTable).where(eq(equipmentTable.id, params.equipmentId));
    if (!equipment) {
      return res.status(404).json({ error: "Equipment not found" });
    }

    const [analysis] = await db.select().from(analysisTable)
      .where(eq(analysisTable.equipmentId, params.equipmentId))
      .orderBy(desc(analysisTable.createdAt))
      .limit(1);

    const equipmentInfo = JSON.stringify({
      nome: equipment.name,
      tipo: equipment.type,
      marca: equipment.brand,
      modelo: equipment.model,
      anoFabricacao: equipment.yearManufactured,
      tensao: equipment.voltage,
      corrente: equipment.current,
      potencia: equipment.power,
      horasDia: equipment.hoursPerDay,
      diasSemana: equipment.daysPerWeek,
      setor: equipment.sector,
      localizacao: equipment.location,
      condicaoAparente: equipment.apparentCondition,
      nivelEficiencia: equipment.efficiencyLevel,
      consumoMensalKwh: equipment.estimatedConsumptionMonthlyKwh,
      co2MensalKg: equipment.estimatedCo2MonthlyKg,
    }, null, 2);

    const analysisInfo = analysis ? JSON.stringify({
      problemasEncontrados: analysis.problemsFound,
      recomendacoesRetrofit: analysis.retrofitRecommendations,
      custoEstimadoRetrofit: analysis.estimatedRetrofitCostBrl,
      economiaMensalBrl: analysis.estimatedMonthlySavingsBrl,
      economiaAnualBrl: analysis.estimatedAnnualSavingsBrl,
      roiMeses: analysis.estimatedRoiMonths,
      reducaoConsumo: analysis.estimatedConsumptionReductionPct,
      reducaoCo2KgMes: analysis.estimatedCo2ReductionKgMonth,
    }, null, 2) : "";

    const completion = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 8192,
      messages: [
        {
          role: "system",
          content: `Você é um especialista em eficiência energética industrial no Brasil com experiência em relatórios técnicos para BNDES e órgãos de fomento. Gere relatórios técnicos detalhados e profissionais em português do Brasil. Responda SEMPRE em JSON válido.`
        },
        {
          role: "user",
          content: `Gere um relatório técnico completo e ESG para o seguinte equipamento industrial, adequado para apresentação ao BNDES e outros programas de financiamento.

Dados do Equipamento:
${equipmentInfo}

${analysisInfo ? `Dados da Análise de IA:\n${analysisInfo}` : ""}

Retorne EXATAMENTE este JSON (sem markdown, sem explicações fora do JSON):
{
  "currentSituation": "Descrição técnica detalhada da situação atual do equipamento (3-5 parágrafos). Inclua características operacionais, condição, consumo energético atual e impacto ambiental.",
  "problemsIdentified": "Lista detalhada dos problemas identificados, incluindo ineficiências energéticas, riscos operacionais e impacto na produtividade.",
  "improvementOpportunities": "Oportunidades de melhoria específicas para este equipamento, com tecnologias disponíveis no mercado brasileiro e casos de sucesso similares.",
  "retrofitSolutions": "Soluções de retrofit recomendadas com especificações técnicas detalhadas, fornecedores nacionais quando aplicável, e etapas de implementação.",
  "sustainableImpact": "Impacto ambiental e social do projeto: redução de emissões, contribuição para ODS (Objetivos de Desenvolvimento Sustentável), e benefícios para a comunidade local.",
  "technicalJustification": "Justificativa técnica e econômica completa para modernização, incluindo análise de viabilidade, payback detalhado e comparação com alternativas.",
  "financingReadiness": "Adequação do projeto para financiamento via BNDES Finem, BNDES MPME, Finame, ou outros programas. Inclua critérios de elegibilidade, documentação necessária e benefícios dos programas aplicáveis."
}`
        }
      ]
    });

    const rawContent = completion.choices[0]?.message?.content || "{}";
    let reportData: Record<string, string | number | null> = {};
    try {
      const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        reportData = JSON.parse(jsonMatch[0]);
      }
    } catch {
      reportData = {};
    }

    const [report] = await db.insert(reportsTable).values({
      equipmentId: params.equipmentId,
      currentSituation: (reportData.currentSituation as string) || "Situação atual não disponível",
      problemsIdentified: (reportData.problemsIdentified as string) || "Nenhum problema identificado",
      improvementOpportunities: (reportData.improvementOpportunities as string) || "Oportunidades não identificadas",
      retrofitSolutions: (reportData.retrofitSolutions as string) || "Soluções não disponíveis",
      estimatedCostsBrl: analysis?.estimatedRetrofitCostBrl ?? null,
      consumptionReductionPct: analysis?.estimatedConsumptionReductionPct ?? null,
      co2ReductionKgMonth: analysis?.estimatedCo2ReductionKgMonth ?? null,
      financialGainsBrl: analysis?.estimatedAnnualSavingsBrl ?? null,
      sustainableImpact: (reportData.sustainableImpact as string) ?? null,
      technicalJustification: (reportData.technicalJustification as string) ?? null,
      financingReadiness: (reportData.financingReadiness as string) ?? null,
    }).returning();

    res.json(report);
  } catch (err) {
    req.log.error({ err }, "Failed to generate report");
    res.status(500).json({ error: "Report generation failed" });
  }
});

export default router;
