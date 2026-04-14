import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis, useGenerateReport, useGetReport } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowLeft, FileText, MessageSquare, Zap, Leaf, TrendingDown, AlertTriangle, CheckCircle, Clock, BarChart2, Factory, ChevronRight } from "lucide-react";

const ENERGY_COST = 0.70; // R$/kWh

function fmt(n?: number | null, decimals = 0) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
}

function currency(n?: number | null) {
  if (n == null) return "—";
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type EffLevel = "inefficient" | "average" | "optimized";

const statusConfig: Record<EffLevel, {
  label: string; sublabel: string;
  bg: string; text: string; border: string;
  badgeBg: string; badgeText: string;
  icon: typeof AlertTriangle;
}> = {
  inefficient: {
    label: "Alta Ineficiência",
    sublabel: "Ação imediata recomendada",
    bg: "bg-red-50", text: "text-red-700", border: "border-red-200",
    badgeBg: "bg-red-600", badgeText: "text-white",
    icon: AlertTriangle,
  },
  average: {
    label: "Eficiência Moderada",
    sublabel: "Melhorias com bom retorno disponíveis",
    bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200",
    badgeBg: "bg-amber-500", badgeText: "text-white",
    icon: TrendingDown,
  },
  optimized: {
    label: "Eficiente",
    sublabel: "Equipamento bem calibrado",
    bg: "bg-green-50", text: "text-green-700", border: "border-green-200",
    badgeBg: "bg-[#00B140]", badgeText: "text-white",
    icon: CheckCircle,
  },
};

const priorityConfig = {
  inefficient: { label: "Prioridade Alta", bg: "bg-red-100", text: "text-red-700", dot: "bg-red-500" },
  average: { label: "Prioridade Média", bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" },
  optimized: { label: "Prioridade Baixa", bg: "bg-green-100", text: "text-green-700", dot: "bg-[#00B140]" },
};

interface RetrofitRec {
  category: string;
  item: string;
  description: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

const recPriorityConfig = {
  high: { label: "Alta prioridade", color: "text-red-600 bg-red-50 border-red-200" },
  medium: { label: "Média prioridade", color: "text-amber-600 bg-amber-50 border-amber-200" },
  low: { label: "Baixa prioridade", color: "text-gray-500 bg-gray-50 border-gray-200" },
};

export default function EquipmentDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = parseInt(params.id || "0");

  const { data: equipment, isLoading } = useGetEquipment(id, { query: { enabled: !!id } });
  const { data: analysis } = useGetEquipmentAnalysis(id, { query: { enabled: !!id } });
  const generateReport = useGenerateReport();
  const { data: existingReport, refetch: refetchReport } = useGetReport(id, { query: { enabled: !!id, retry: false } });

  const handleGenerateReport = async () => {
    await generateReport.mutateAsync({ equipmentId: id });
    await refetchReport();
    navigate(`/reports/${id}`);
  };

  if (isLoading) return (
    <div className="flex justify-center py-16">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  if (!equipment) return (
    <div className="text-center py-16 text-gray-400">
      <p>Equipamento não encontrado</p>
      <Button variant="outline" onClick={() => navigate("/equipment")} className="mt-4">Voltar</Button>
    </div>
  );

  const level = (equipment.efficiencyLevel || "average") as EffLevel;
  const status = statusConfig[level] || statusConfig.average;
  const priority = priorityConfig[level] || priorityConfig.average;
  const StatusIcon = status.icon;

  // Financial calculations
  const monthlyKwh = equipment.estimatedConsumptionMonthlyKwh ?? 0;
  const monthlyEnergyCost = monthlyKwh * ENERGY_COST;
  const monthlySavings = analysis?.estimatedMonthlySavingsBrl ?? (monthlyEnergyCost * (analysis?.estimatedConsumptionReductionPct ?? 0) / 100);
  const annualSavings = analysis?.estimatedAnnualSavingsBrl ?? (monthlySavings * 12);
  const retrofitCost = analysis?.estimatedRetrofitCostBrl ?? 0;
  const roiMonths = analysis?.estimatedRoiMonths ?? (monthlySavings > 0 ? retrofitCost / monthlySavings : null);
  const reductionPct = analysis?.estimatedConsumptionReductionPct ?? 0;
  const co2Monthly = equipment.estimatedCo2MonthlyKg ?? 0;
  const co2Savings = analysis?.estimatedCo2ReductionKgMonth ?? (co2Monthly * reductionPct / 100);

  const recommendations = (analysis?.retrofitRecommendations ?? []) as RetrofitRec[];
  const topRec = recommendations[0];

  return (
    <div className="max-w-4xl mx-auto space-y-5 pb-10 px-4 md:px-6 py-6">
      {/* Back */}
      <button onClick={() => navigate("/equipment")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
      </button>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1 flex items-center gap-1.5">
            <Factory className="w-3.5 h-3.5" /> {equipment.type || "Equipamento Industrial"}
          </p>
          <h1 className="text-2xl font-black text-[#333333] leading-tight">{equipment.name}</h1>
          {(equipment.brand || equipment.model) && (
            <p className="text-gray-500 text-sm mt-0.5">{[equipment.brand, equipment.model].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold ${status.badgeBg} ${status.badgeText}`}>
            <StatusIcon className="w-4 h-4" />
            {status.label}
          </span>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ${priority.bg} ${priority.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
            {priority.label}
          </span>
        </div>
      </div>

      {/* Financial Impact Hero */}
      {monthlySavings > 0 && (
        <div className={`border-2 ${status.border} ${status.bg} p-6 rounded-none`}>
          <p className={`text-xs font-bold uppercase tracking-widest ${status.text} mb-2`}>Impacto Financeiro</p>
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1">
              <p className={`text-2xl md:text-3xl font-black ${status.text} leading-tight`}>
                Você perde aproximadamente {currency(monthlySavings)}/mês
              </p>
              <p className={`text-sm mt-1 ${status.text} opacity-80`}>
                em energia que poderia ser economizada com modernização deste equipamento
              </p>
            </div>
            <div className={`shrink-0 text-right border-l-2 ${status.border} pl-5 hidden md:block`}>
              <p className="text-xs text-gray-500 uppercase tracking-wide">Economia anual potencial</p>
              <p className={`text-2xl font-black ${status.text}`}>{currency(annualSavings)}</p>
            </div>
          </div>
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white border border-gray-200 p-4 text-center">
          <Zap className="w-5 h-5 text-amber-500 mx-auto mb-1.5" />
          <p className="text-xs text-gray-400 uppercase tracking-wide">Consumo Mensal</p>
          <p className="text-lg font-black text-[#333333]">{monthlyKwh > 0 ? `${fmt(monthlyKwh)} kWh` : "—"}</p>
          {monthlyEnergyCost > 0 && <p className="text-xs text-red-500 font-semibold mt-0.5">{currency(monthlyEnergyCost)}/mês</p>}
        </div>
        <div className="bg-white border border-gray-200 p-4 text-center">
          <Leaf className="w-5 h-5 text-[#00B140] mx-auto mb-1.5" />
          <p className="text-xs text-gray-400 uppercase tracking-wide">CO₂ Mensal</p>
          <p className="text-lg font-black text-[#333333]">{co2Monthly > 0 ? `${fmt(co2Monthly, 0)} kg` : "—"}</p>
          {co2Savings > 0 && <p className="text-xs text-[#00B140] font-semibold mt-0.5">-{fmt(co2Savings, 0)} kg possível</p>}
        </div>
        <div className="bg-white border border-gray-200 p-4 text-center">
          <TrendingDown className="w-5 h-5 text-blue-500 mx-auto mb-1.5" />
          <p className="text-xs text-gray-400 uppercase tracking-wide">Redução Possível</p>
          <p className="text-lg font-black text-[#333333]">{reductionPct > 0 ? `${fmt(reductionPct, 0)}%` : "—"}</p>
          {reductionPct > 0 && <p className="text-xs text-gray-400 mt-0.5">no consumo elétrico</p>}
        </div>
        <div className="bg-white border border-gray-200 p-4 text-center">
          <Clock className="w-5 h-5 text-purple-500 mx-auto mb-1.5" />
          <p className="text-xs text-gray-400 uppercase tracking-wide">Payback</p>
          <p className="text-lg font-black text-[#333333]">{roiMonths ? `${fmt(roiMonths, 0)} meses` : "—"}</p>
          {roiMonths && <p className="text-xs text-gray-400 mt-0.5">retorno sobre investimento</p>}
        </div>
      </div>

      {/* AI Summary */}
      {analysis?.aiSummary && (
        <div className="border-l-4 border-[#00B140] bg-white pl-4 py-3 pr-4">
          <p className="text-xs font-bold text-[#007A33] uppercase tracking-wide mb-1">Diagnóstico da IA</p>
          <p className="text-sm text-[#333333] leading-relaxed">{analysis.aiSummary}</p>
        </div>
      )}

      {/* Main Recommendation */}
      {topRec && (
        <div className="bg-[#333333] text-white p-6">
          <p className="text-xs font-bold text-[#00B140] uppercase tracking-widest mb-4">Recomendação Principal</p>
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 bg-[#00B140] flex items-center justify-center shrink-0 mt-0.5">
              <BarChart2 className="w-5 h-5 text-white" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-black text-white mb-1">{topRec.item}</h3>
              <p className="text-xs text-[#00B140] font-semibold uppercase tracking-wide mb-3">{topRec.category}</p>
              <p className="text-sm text-gray-300 leading-relaxed mb-4">{topRec.description}</p>
              <div className="grid grid-cols-3 gap-3">
                {reductionPct > 0 && (
                  <div className="bg-white/10 p-3 text-center">
                    <p className="text-xl font-black text-[#00B140]">{fmt(reductionPct, 0)}%</p>
                    <p className="text-xs text-gray-400 mt-0.5">redução de energia</p>
                  </div>
                )}
                {monthlySavings > 0 && (
                  <div className="bg-white/10 p-3 text-center">
                    <p className="text-xl font-black text-[#00B140]">{currency(monthlySavings)}</p>
                    <p className="text-xs text-gray-400 mt-0.5">economia/mês</p>
                  </div>
                )}
                {roiMonths && (
                  <div className="bg-white/10 p-3 text-center">
                    <p className="text-xl font-black text-[#00B140]">{fmt(roiMonths, 0)} meses</p>
                    <p className="text-xs text-gray-400 mt-0.5">payback</p>
                  </div>
                )}
              </div>
              {topRec.estimatedCostBrl && (
                <p className="text-xs text-gray-500 mt-3">Investimento estimado: {currency(topRec.estimatedCostBrl)}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Other Recommendations */}
      {recommendations.length > 1 && (
        <div>
          <p className="text-xs font-bold text-[#333333] uppercase tracking-wide mb-3">Outras Recomendações</p>
          <div className="divide-y divide-gray-100 border border-gray-200">
            {recommendations.slice(1).map((rec, i) => {
              const rp = recPriorityConfig[rec.priority] || recPriorityConfig.low;
              return (
                <div key={i} className="flex items-start gap-4 p-4 bg-white hover:bg-gray-50 transition-colors">
                  <div className="w-8 h-8 bg-gray-100 flex items-center justify-center shrink-0">
                    <span className="text-xs font-black text-gray-500">{i + 2}</span>
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-bold text-[#333333]">{rec.item}</p>
                      <span className={`text-xs font-medium px-2 py-0.5 border ${rp.color}`}>{rp.label}</span>
                    </div>
                    <p className="text-xs text-gray-400 mb-1">{rec.category}</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{rec.description}</p>
                    {rec.estimatedCostBrl && (
                      <p className="text-xs text-gray-400 mt-1">Custo estimado: {currency(rec.estimatedCostBrl)}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Problems Found */}
      {analysis?.problemsFound && (analysis.problemsFound as string[]).length > 0 && (
        <div>
          <p className="text-xs font-bold text-[#333333] uppercase tracking-wide mb-3">Problemas Identificados</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {(analysis.problemsFound as string[]).map((problem, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-red-50 border border-red-100">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{problem}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Facility Ranking Context */}
      {level === "inefficient" && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 p-4">
          <BarChart2 className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-bold text-amber-700">Destaque no Parque Industrial</p>
            <p className="text-xs text-amber-600">Este equipamento está entre os de maior consumo e maior potencial de economia da sua instalação. Priorize o retrofit para impacto imediato no custo operacional.</p>
          </div>
        </div>
      )}

      {/* Equipment Technical Data (collapsible look) */}
      <details className="border border-gray-200 bg-white">
        <summary className="flex items-center justify-between px-4 py-3 cursor-pointer text-sm font-semibold text-[#333333] select-none hover:bg-gray-50">
          <span className="flex items-center gap-2"><Factory className="w-4 h-4 text-gray-400" /> Dados Técnicos do Equipamento</span>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </summary>
        <div className="px-4 pb-4 pt-2 border-t border-gray-100">
          {[
            ["Tipo", equipment.type],
            ["Marca", equipment.brand],
            ["Modelo", equipment.model],
            ["Ano de Fabricação", equipment.yearManufactured],
            ["Tensão", equipment.voltage],
            ["Corrente", equipment.current],
            ["Potência", equipment.power],
            ["Horas de Uso/Dia", equipment.hoursPerDay ? `${equipment.hoursPerDay}h` : null],
            ["Dias de Operação/Semana", equipment.daysPerWeek ? `${equipment.daysPerWeek} dias` : null],
            ["Setor", equipment.sector],
            ["Localização", equipment.location],
            ["Condição Aparente", equipment.apparentCondition],
            ["Ruído Anormal", equipment.noiseObserved ? "Sim" : null],
            ["Aquecimento Excessivo", equipment.heatingObserved ? "Sim" : null],
            ["Vibração Excessiva", equipment.vibrationObserved ? "Sim" : null],
          ].filter(([, v]) => v != null && v !== "").map(([label, value]) => (
            <div key={String(label)} className="flex gap-2 py-1.5 border-b border-gray-50 last:border-0">
              <span className="text-xs text-gray-400 w-40 shrink-0 font-medium">{label}</span>
              <span className="text-sm text-[#333333]">{String(value)}</span>
            </div>
          ))}
        </div>
      </details>

      {/* CTA Actions */}
      <div className="flex flex-col sm:flex-row gap-3 pt-2">
        <Button
          variant="outline"
          className="flex-1 gap-2 border-gray-300 text-[#333333] hover:border-[#00B140] hover:text-[#00B140]"
          onClick={() => navigate(`/chat`)}
        >
          <MessageSquare className="w-4 h-4" /> Consultar IA Especialista
        </Button>
        <Button
          onClick={handleGenerateReport}
          disabled={generateReport.isPending}
          className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white gap-2 font-semibold"
        >
          {generateReport.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Gerando Relatório...</>
          ) : (
            <><FileText className="w-4 h-4" /> {existingReport ? "Regerar Relatório BNDES" : "Gerar Relatório BNDES"}</>
          )}
        </Button>
      </div>
    </div>
  );
}
