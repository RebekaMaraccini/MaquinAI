import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis, useGenerateReport, useGetReport } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Loader2, ArrowLeft, FileText, MessageSquare,
  Zap, Leaf, Clock, ChevronDown, ChevronUp,
  AlertTriangle, TrendingDown, CheckCircle, Factory,
  ArrowRight, BarChart2,
} from "lucide-react";
import { useState } from "react";

const ENERGY_COST_BRL_KWH = 0.70;

function fmt(n?: number | null, dec = 0) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { maximumFractionDigits: dec, minimumFractionDigits: dec });
}
function brl(n?: number | null) {
  if (n == null || n === 0) return null;
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type Level = "inefficient" | "average" | "optimized";

const levelDef: Record<Level, {
  label: string;
  sub: string;
  heroBg: string;
  heroText: string;
  accent: string;
  Icon: typeof AlertTriangle;
  barColor: string;
}> = {
  inefficient: {
    label: "Alta Ineficiência",
    sub: "Este equipamento exige ação imediata",
    heroBg: "bg-red-600",
    heroText: "text-white",
    accent: "text-red-600",
    Icon: AlertTriangle,
    barColor: "bg-red-500",
  },
  average: {
    label: "Eficiência Moderada",
    sub: "Melhorias disponíveis com bom retorno",
    heroBg: "bg-amber-500",
    heroText: "text-white",
    accent: "text-amber-600",
    Icon: TrendingDown,
    barColor: "bg-amber-400",
  },
  optimized: {
    label: "Equipamento Eficiente",
    sub: "Bem calibrado — manutenção preventiva recomendada",
    heroBg: "bg-[#00B140]",
    heroText: "text-white",
    accent: "text-[#00B140]",
    Icon: CheckCircle,
    barColor: "bg-[#00B140]",
  },
};

interface RetrofitRec {
  category: string;
  item: string;
  description: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

const recPriority = {
  high: { label: "Alta prioridade", cls: "bg-red-50 border-red-200 text-red-700" },
  medium: { label: "Média prioridade", cls: "bg-amber-50 border-amber-200 text-amber-700" },
  low: { label: "Baixa prioridade", cls: "bg-gray-50 border-gray-200 text-gray-500" },
};

export default function EquipmentDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [showTech, setShowTech] = useState(false);
  const id = parseInt(params.id || "0");

  const { data: equipment, isLoading } = useGetEquipment(id, { query: { enabled: !!id } });
  const { data: analysis } = useGetEquipmentAnalysis(id, { query: { enabled: !!id } });
  const generateReport = useGenerateReport();
  const { data: existingReport, refetch: refetchReport } = useGetReport(id, {
    query: { enabled: !!id, retry: false },
  });

  const handleGenerateReport = async () => {
    await generateReport.mutateAsync({ equipmentId: id });
    await refetchReport();
    navigate(`/reports/${id}`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
      </div>
    );
  }
  if (!equipment) {
    return (
      <div className="text-center py-20 text-gray-400">
        <p>Equipamento não encontrado</p>
        <Button variant="outline" onClick={() => navigate("/equipment")} className="mt-4">Voltar</Button>
      </div>
    );
  }

  const level = (equipment.efficiencyLevel || "average") as Level;
  const def = levelDef[level] ?? levelDef.average;
  const { Icon } = def;

  /* ── Números calculados ── */
  const monthlyKwh = equipment.estimatedConsumptionMonthlyKwh ?? 0;
  const energyCost = monthlyKwh * ENERGY_COST_BRL_KWH;
  const co2Monthly = equipment.estimatedCo2MonthlyKg ?? 0;

  const monthlySavings = analysis?.estimatedMonthlySavingsBrl
    ?? (energyCost * (analysis?.estimatedConsumptionReductionPct ?? 0) / 100);
  const annualSavings = analysis?.estimatedAnnualSavingsBrl ?? (monthlySavings * 12);
  const roiMonths = analysis?.estimatedRoiMonths
    ?? (monthlySavings > 0 && analysis?.estimatedRetrofitCostBrl
      ? (analysis.estimatedRetrofitCostBrl / monthlySavings)
      : null);
  const reductionPct = analysis?.estimatedConsumptionReductionPct ?? 0;
  const co2Saving = analysis?.estimatedCo2ReductionKgMonth
    ?? (co2Monthly * reductionPct / 100);

  const recs = (analysis?.retrofitRecommendations ?? []) as RetrofitRec[];
  const topRec = recs[0];
  const otherRecs = recs.slice(1);

  const problems = (analysis?.problemsFound ?? []) as string[];
  const hasSavings = monthlySavings > 0;

  const techRows = [
    ["Tipo", equipment.type],
    ["Marca / Modelo", [equipment.brand, equipment.model].filter(Boolean).join(" · ")],
    ["Ano de Fabricação", equipment.yearManufactured],
    ["Tensão", equipment.voltage],
    ["Corrente", equipment.current],
    ["Potência Nominal", equipment.power],
    ["Horas de Uso/Dia", equipment.hoursPerDay ? `${equipment.hoursPerDay}h` : null],
    ["Dias de Operação/Sem.", equipment.daysPerWeek ? `${equipment.daysPerWeek} dias` : null],
    ["Setor / Localização", [equipment.sector, equipment.location].filter(Boolean).join(" — ")],
    ["Condição Aparente", equipment.apparentCondition],
    ["Ruído Anormal", equipment.noiseObserved ? "Sim" : null],
    ["Aquecimento Excessivo", equipment.heatingObserved ? "Sim" : null],
    ["Vibração Excessiva", equipment.vibrationObserved ? "Sim" : null],
    ["Observações", equipment.operatorNotes],
  ].filter(([, v]) => v != null && v !== "");

  return (
    <div className="min-h-screen bg-[#F5F5F5]">

      {/* ══════════════════════════════════════
          BANNER SUPERIOR — Status + Perda Financeira
      ══════════════════════════════════════ */}
      <div className={`${def.heroBg} ${def.heroText}`}>
        {/* sub-nav */}
        <div className="max-w-6xl mx-auto px-4 md:px-6 pt-4">
          <button
            onClick={() => navigate("/equipment")}
            className="flex items-center gap-1.5 text-sm opacity-70 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
          </button>
        </div>

        <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            {/* Left — status + name */}
            <div>
              {/* status pill */}
              <div className="inline-flex items-center gap-2 bg-white/20 rounded-full px-4 py-1.5 mb-4">
                <Icon className="w-4 h-4" />
                <span className="text-sm font-bold tracking-wide uppercase">{def.label}</span>
              </div>
              {/* machine name */}
              <h1 className="text-3xl md:text-4xl font-black leading-tight">
                {equipment.name}
              </h1>
              <p className="opacity-70 text-sm mt-1">
                {[equipment.type, equipment.brand, equipment.model].filter(Boolean).join(" · ")}
              </p>
            </div>

            {/* Right — financial loss (only if data available) */}
            {hasSavings && (
              <div className="bg-white/15 border border-white/30 rounded-none px-6 py-4 shrink-0 text-center md:text-right">
                <p className="text-xs font-bold uppercase tracking-widest opacity-70 mb-1">
                  Perda financeira mensal
                </p>
                <p className="text-3xl md:text-4xl font-black leading-none">
                  {brl(monthlySavings)}
                </p>
                <p className="text-xs opacity-60 mt-1">em energia que poderia ser economizada</p>
              </div>
            )}
          </div>
        </div>

        {/* color bar */}
        <div className="h-1 w-full bg-white/20" />
      </div>

      {/* ══════════════════════════════════════
          CONTEÚDO PRINCIPAL
      ══════════════════════════════════════ */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6">

        {/* ROW 1 — Card Impacto + Card Dados */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* CARD 1 — Impacto Financeiro */}
          <div className="bg-white border border-gray-200 shadow-sm">
            <div className="px-5 pt-5 pb-4 border-b border-gray-100">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Impacto Financeiro</p>
            </div>
            <div className="p-5 space-y-4">
              {hasSavings ? (
                <>
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Custo energético atual</p>
                    <p className="text-3xl font-black text-[#333333]">
                      {brl(energyCost)}<span className="text-base font-normal text-gray-400">/mês</span>
                    </p>
                  </div>
                  <div className="h-px bg-gray-100" />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Economia possível/mês</p>
                      <p className="text-xl font-black text-[#00B140]">{brl(monthlySavings)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Economia possível/ano</p>
                      <p className="text-xl font-black text-[#00B140]">{brl(annualSavings)}</p>
                    </div>
                  </div>
                  {roiMonths && (
                    <>
                      <div className="h-px bg-gray-100" />
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-50 flex items-center justify-center shrink-0">
                          <Clock className="w-5 h-5 text-purple-500" />
                        </div>
                        <div>
                          <p className="text-xs text-gray-500">Retorno sobre o investimento</p>
                          <p className="text-lg font-black text-[#333333]">{fmt(roiMonths, 0)} meses de payback</p>
                        </div>
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="py-6 text-center">
                  <p className="text-sm text-gray-400">
                    {energyCost > 0
                      ? <>Custo energético atual: <strong className="text-[#333333]">{brl(energyCost)}/mês</strong></>
                      : "Realize uma análise completa para ver o impacto financeiro"}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* CARD 2 — Dados de Consumo */}
          <div className="bg-white border border-gray-200 shadow-sm">
            <div className="px-5 pt-5 pb-4 border-b border-gray-100">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Dados de Consumo e Emissões</p>
            </div>
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-amber-50 border border-amber-100">
                  <Zap className="w-5 h-5 text-amber-500 mb-2" />
                  <p className="text-xs text-amber-700 font-medium mb-1">Consumo Mensal</p>
                  <p className="text-2xl font-black text-[#333333]">
                    {monthlyKwh > 0 ? `${fmt(monthlyKwh)}` : "—"}
                  </p>
                  {monthlyKwh > 0 && <p className="text-xs text-amber-600 font-semibold">kWh/mês</p>}
                </div>
                <div className="p-4 bg-green-50 border border-green-100">
                  <Leaf className="w-5 h-5 text-[#00B140] mb-2" />
                  <p className="text-xs text-green-700 font-medium mb-1">CO₂ Mensal</p>
                  <p className="text-2xl font-black text-[#333333]">
                    {co2Monthly > 0 ? fmt(co2Monthly, 0) : "—"}
                  </p>
                  {co2Monthly > 0 && <p className="text-xs text-green-600 font-semibold">kg/mês</p>}
                </div>
              </div>

              {reductionPct > 0 && (
                <>
                  <div className="h-px bg-gray-100" />
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <p className="text-xs text-gray-500">Potencial de redução do consumo</p>
                      <span className="text-sm font-black text-[#00B140]">{fmt(reductionPct, 0)}%</span>
                    </div>
                    <div className="w-full bg-gray-100 h-2">
                      <div
                        className="h-2 bg-[#00B140] transition-all"
                        style={{ width: `${Math.min(reductionPct, 100)}%` }}
                      />
                    </div>
                  </div>
                  {co2Saving > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <Leaf className="w-4 h-4 text-[#00B140]" />
                      <span className="text-gray-600">
                        Eliminação de <strong className="text-[#00B140]">{fmt(co2Saving, 0)} kg de CO₂</strong> por mês com retrofit
                      </span>
                    </div>
                  )}
                </>
              )}

              {!reductionPct && !monthlyKwh && (
                <p className="text-sm text-gray-400 text-center py-4">
                  Execute uma análise IA para ver os dados de consumo
                </p>
              )}
            </div>
          </div>
        </div>

        {/* CARD 3 — Recomendação Principal (MAIS PROMINENTE) */}
        {topRec ? (
          <div className="bg-[#1A1A1A] text-white shadow-lg">
            {/* header */}
            <div className="flex items-center gap-3 px-6 pt-6 pb-4 border-b border-white/10">
              <div className="w-8 h-8 bg-[#00B140] flex items-center justify-center shrink-0">
                <ArrowRight className="w-4 h-4 text-white" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#00B140] uppercase tracking-widest">Ação Recomendada</p>
                <p className="text-xl md:text-2xl font-black text-white mt-0.5">{topRec.item}</p>
              </div>
              <span className="ml-auto text-xs font-semibold px-3 py-1 bg-red-500/20 text-red-400 border border-red-500/30 shrink-0">
                {topRec.category}
              </span>
            </div>

            {/* description */}
            <div className="px-6 py-4 border-b border-white/10">
              <p className="text-sm text-gray-300 leading-relaxed">{topRec.description}</p>
            </div>

            {/* metrics grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-white/10">
              {reductionPct > 0 && (
                <div className="px-5 py-5 text-center">
                  <p className="text-3xl font-black text-[#00B140]">{fmt(reductionPct, 0)}%</p>
                  <p className="text-xs text-gray-400 mt-1 leading-tight">redução de energia</p>
                </div>
              )}
              {brl(monthlySavings) && (
                <div className="px-5 py-5 text-center">
                  <p className="text-2xl font-black text-[#00B140]">{brl(monthlySavings)}</p>
                  <p className="text-xs text-gray-400 mt-1 leading-tight">economia por mês</p>
                </div>
              )}
              {roiMonths && (
                <div className="px-5 py-5 text-center">
                  <p className="text-3xl font-black text-white">{fmt(roiMonths, 0)}</p>
                  <p className="text-xs text-gray-400 mt-1 leading-tight">meses de payback</p>
                </div>
              )}
              {topRec.estimatedCostBrl && (
                <div className="px-5 py-5 text-center">
                  <p className="text-2xl font-black text-gray-300">{brl(topRec.estimatedCostBrl)}</p>
                  <p className="text-xs text-gray-400 mt-1 leading-tight">investimento estimado</p>
                </div>
              )}
              {!reductionPct && !monthlySavings && !roiMonths && !topRec.estimatedCostBrl && (
                <div className="col-span-4 px-6 py-5 text-center text-gray-500 text-sm">
                  Dados de retorno disponíveis após análise completa
                </div>
              )}
            </div>
          </div>
        ) : analysis?.aiSummary ? (
          /* Sem recomendações mas tem resumo da IA */
          <div className="bg-[#1A1A1A] text-white p-6 shadow-lg">
            <p className="text-xs font-bold text-[#00B140] uppercase tracking-widest mb-3">Diagnóstico da IA</p>
            <p className="text-sm text-gray-300 leading-relaxed">{analysis.aiSummary}</p>
          </div>
        ) : null}

        {/* Diagnóstico IA abaixo da recomendação (se tiver recomendação E resumo) */}
        {topRec && analysis?.aiSummary && (
          <div className="bg-white border-l-4 border-[#00B140] pl-5 pr-5 py-4 shadow-sm">
            <p className="text-xs font-bold text-[#007A33] uppercase tracking-wide mb-1">Diagnóstico da IA</p>
            <p className="text-sm text-[#333333] leading-relaxed">{analysis.aiSummary}</p>
          </div>
        )}

        {/* ROW 2 — CARD 4: Outras Recomendações + Problemas */}
        {(otherRecs.length > 0 || problems.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Outras Recomendações */}
            {otherRecs.length > 0 && (
              <div className="bg-white border border-gray-200 shadow-sm">
                <div className="px-5 pt-5 pb-4 border-b border-gray-100">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Outras Recomendações</p>
                </div>
                <div className="divide-y divide-gray-50">
                  {otherRecs.map((rec, i) => {
                    const rp = recPriority[rec.priority] ?? recPriority.low;
                    return (
                      <div key={i} className="px-5 py-4 flex items-start gap-3">
                        <div className="w-7 h-7 bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-xs font-black text-gray-500">{i + 2}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start gap-2 flex-wrap">
                            <p className="text-sm font-bold text-[#333333] flex-1">{rec.item}</p>
                            <span className={`text-xs px-2 py-0.5 border shrink-0 ${rp.cls}`}>{rp.label}</span>
                          </div>
                          <p className="text-xs text-gray-400 mb-1">{rec.category}</p>
                          <p className="text-xs text-gray-600 leading-relaxed">{rec.description}</p>
                          {rec.estimatedCostBrl && (
                            <p className="text-xs text-gray-400 mt-1">Custo: {brl(rec.estimatedCostBrl)}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Problemas Identificados */}
            {problems.length > 0 && (
              <div className="bg-white border border-gray-200 shadow-sm">
                <div className="px-5 pt-5 pb-4 border-b border-gray-100 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" />
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Problemas Identificados</p>
                </div>
                <div className="p-5 space-y-2">
                  {problems.map((p, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-100">
                      <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                      <p className="text-sm text-red-700 leading-snug">{p}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* CARD 4 — Prioridade e Contexto */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Nível de Prioridade */}
          <div className={`p-5 border flex items-center gap-4 ${
            level === "inefficient" ? "bg-red-50 border-red-200" :
            level === "average" ? "bg-amber-50 border-amber-200" :
            "bg-green-50 border-green-200"
          }`}>
            <div className={`w-12 h-12 flex items-center justify-center shrink-0 ${
              level === "inefficient" ? "bg-red-500" :
              level === "average" ? "bg-amber-500" :
              "bg-[#00B140]"
            }`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Nível de Prioridade</p>
              <p className={`text-lg font-black ${def.accent}`}>
                {level === "inefficient" ? "Alta" : level === "average" ? "Média" : "Baixa"}
              </p>
              <p className="text-xs text-gray-500 mt-0.5">{def.sub}</p>
            </div>
          </div>

          {/* Energia × CO2 resumo */}
          <div className="p-5 bg-white border border-gray-200 flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-50 flex items-center justify-center shrink-0">
              <BarChart2 className="w-6 h-6 text-amber-500" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Consumo Atual</p>
              <p className="text-lg font-black text-[#333333]">
                {monthlyKwh > 0 ? `${fmt(monthlyKwh)} kWh` : "—"}
              </p>
              {energyCost > 0 && (
                <p className="text-xs text-red-500 font-semibold">{brl(energyCost)}/mês em energia</p>
              )}
            </div>
          </div>

          {/* CO2 */}
          <div className="p-5 bg-white border border-gray-200 flex items-center gap-4">
            <div className="w-12 h-12 bg-green-50 flex items-center justify-center shrink-0">
              <Leaf className="w-6 h-6 text-[#00B140]" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-gray-500">Emissão CO₂</p>
              <p className="text-lg font-black text-[#333333]">
                {co2Monthly > 0 ? `${fmt(co2Monthly, 0)} kg` : "—"}
              </p>
              {co2Saving > 0 && (
                <p className="text-xs text-[#00B140] font-semibold">-{fmt(co2Saving, 0)} kg potencial</p>
              )}
            </div>
          </div>
        </div>

        {/* Dados Técnicos — colapsável */}
        <div className="bg-white border border-gray-200 shadow-sm">
          <button
            onClick={() => setShowTech(!showTech)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Factory className="w-4 h-4 text-gray-400" />
              <span className="text-sm font-semibold text-[#333333]">Dados Técnicos do Equipamento</span>
            </div>
            {showTech ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
          </button>
          {showTech && (
            <div className="border-t border-gray-100 px-5 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-0">
                {techRows.map(([label, value]) => (
                  <div key={String(label)} className="flex gap-2 py-2 border-b border-gray-50 last:border-0">
                    <span className="text-xs text-gray-400 w-36 shrink-0 font-medium pt-0.5">{label}</span>
                    <span className="text-sm text-[#333333]">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pb-6">
          <Button
            variant="outline"
            className="flex-1 gap-2 border-gray-300 text-[#333333] hover:border-[#00B140] hover:text-[#00B140] h-12"
            onClick={() => navigate("/chat")}
          >
            <MessageSquare className="w-4 h-4" />
            Consultar IA Especialista
          </Button>
          <Button
            onClick={handleGenerateReport}
            disabled={generateReport.isPending}
            className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white gap-2 h-12 font-bold text-base"
          >
            {generateReport.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Gerando Relatório...</>
            ) : (
              <><FileText className="w-4 h-4" /> {existingReport ? "Regerar Relatório BNDES" : "Gerar Relatório BNDES"}</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
