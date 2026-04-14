import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis, useGenerateReport, useGetReport } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Loader2, ArrowLeft, FileText, MessageSquare,
  Zap, Leaf, Clock, TrendingDown, AlertTriangle,
  CheckCircle, Factory, ChevronDown, ChevronUp, BarChart2,
} from "lucide-react";
import { useState } from "react";

const ENERGY_COST = 0.70;

function fmt(n?: number | null, dec = 0) {
  if (n == null) return "—";
  return n.toLocaleString("pt-BR", { maximumFractionDigits: dec, minimumFractionDigits: dec });
}
function brl(n?: number | null) {
  if (n == null) return "—";
  return `R$ ${n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

type EffLevel = "inefficient" | "average" | "optimized";

const statusConfig: Record<EffLevel, {
  label: string; sublabel: string;
  badgeBg: string; badgeText: string;
  heroBg: string; heroText: string; heroBorder: string;
  cardBg: string; cardBorder: string; cardText: string;
  borderL: string;
  Icon: typeof AlertTriangle;
}> = {
  inefficient: {
    label: "Alta Ineficiencia", sublabel: "Acao imediata recomendada",
    badgeBg: "bg-red-600", badgeText: "text-white",
    heroBg: "bg-red-50", heroText: "text-red-700", heroBorder: "border-red-200",
    cardBg: "bg-red-50", cardBorder: "border-red-200", cardText: "text-red-700",
    borderL: "border-l-red-500",
    Icon: AlertTriangle,
  },
  average: {
    label: "Eficiencia Moderada", sublabel: "Melhorias com bom retorno disponiveis",
    badgeBg: "bg-amber-500", badgeText: "text-white",
    heroBg: "bg-amber-50", heroText: "text-amber-700", heroBorder: "border-amber-200",
    cardBg: "bg-amber-50", cardBorder: "border-amber-200", cardText: "text-amber-700",
    borderL: "border-l-amber-500",
    Icon: TrendingDown,
  },
  optimized: {
    label: "Eficiente", sublabel: "Equipamento bem calibrado",
    badgeBg: "bg-[#00B140]", badgeText: "text-white",
    heroBg: "bg-green-50", heroText: "text-green-700", heroBorder: "border-green-200",
    cardBg: "bg-green-50", cardBorder: "border-green-200", cardText: "text-green-700",
    borderL: "border-l-green-500",
    Icon: CheckCircle,
  },
};

const priorityConfig: Record<EffLevel, { label: string; bg: string; text: string; dot: string }> = {
  inefficient: { label: "Prioridade Alta",  bg: "bg-red-100",   text: "text-red-700",   dot: "bg-red-500"   },
  average:     { label: "Prioridade Media", bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" },
  optimized:   { label: "Prioridade Baixa", bg: "bg-green-100", text: "text-green-700", dot: "bg-[#00B140]" },
};

const recPriorityConfig = {
  high:   { label: "Alta prioridade",  color: "text-red-600 bg-red-50 border-red-200"     },
  medium: { label: "Media prioridade", color: "text-amber-600 bg-amber-50 border-amber-200" },
  low:    { label: "Baixa prioridade", color: "text-gray-500 bg-gray-50 border-gray-200"   },
};

interface RetrofitRec {
  category: string;
  item: string;
  description: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

function SectionLabel({ children }: { children: string }) {
  return (
    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">
      {children}
    </p>
  );
}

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
      <div className="flex justify-center py-16">
        <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
      </div>
    );
  }

  if (!equipment) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p>Equipamento nao encontrado</p>
        <Button variant="outline" onClick={() => navigate("/equipment")} className="mt-4">Voltar</Button>
      </div>
    );
  }

  const level    = (equipment.efficiencyLevel || "average") as EffLevel;
  const status   = statusConfig[level]  ?? statusConfig.average;
  const priority = priorityConfig[level] ?? priorityConfig.average;
  const { Icon } = status;

  const monthlyKwh   = equipment.estimatedConsumptionMonthlyKwh ?? 0;
  const energyCost   = monthlyKwh * ENERGY_COST;
  const co2Monthly   = equipment.estimatedCo2MonthlyKg ?? 0;
  const reductionPct = analysis?.estimatedConsumptionReductionPct ?? 0;

  const monthlySavings = analysis?.estimatedMonthlySavingsBrl ?? (energyCost * reductionPct / 100);
  const annualSavings  = analysis?.estimatedAnnualSavingsBrl  ?? (monthlySavings * 12);
  const roiMonths      = analysis?.estimatedRoiMonths
    ?? (monthlySavings > 0 && analysis?.estimatedRetrofitCostBrl
      ? analysis.estimatedRetrofitCostBrl / monthlySavings : null);
  const co2Saving = analysis?.estimatedCo2ReductionKgMonth ?? (co2Monthly * reductionPct / 100);

  const recs     = (analysis?.retrofitRecommendations ?? []) as RetrofitRec[];
  const topRec   = recs[0];
  const otherRecs = recs.slice(1);
  const problems  = (analysis?.problemsFound ?? []) as string[];

  const techRows = [
    ["Tipo",                   equipment.type],
    ["Marca",                  equipment.brand],
    ["Modelo",                 equipment.model],
    ["Ano de Fabricacao",      equipment.yearManufactured],
    ["Tensao",                 equipment.voltage],
    ["Corrente",               equipment.current],
    ["Potencia",               equipment.power],
    ["Horas de Uso/Dia",       equipment.hoursPerDay  ? `${equipment.hoursPerDay}h`    : null],
    ["Dias de Operacao/Semana",equipment.daysPerWeek  ? `${equipment.daysPerWeek} dias`: null],
    ["Setor",                  equipment.sector],
    ["Localizacao",            equipment.location],
    ["Condicao Aparente",      equipment.apparentCondition],
    ["Ruido Anormal",          equipment.noiseObserved     ? "Sim" : null],
    ["Aquecimento Excessivo",  equipment.heatingObserved   ? "Sim" : null],
    ["Vibracao Excessiva",     equipment.vibrationObserved ? "Sim" : null],
    ["Observacoes",            equipment.operatorNotes],
  ].filter(([, v]) => v != null && v !== "");

  return (
    <div className="max-w-4xl mx-auto pb-10 px-4 md:px-6 py-6 space-y-8">

      {/* Voltar */}
      <button
        onClick={() => navigate("/equipment")}
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
      </button>

      {/* ── 1. STATUS ── */}
      <section className="space-y-3">
        <SectionLabel>Status do Equipamento</SectionLabel>

        {/* Nome + badges */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            {equipment.type && (
              <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1 flex items-center gap-1.5">
                <Factory className="w-3.5 h-3.5" /> {equipment.type}
              </p>
            )}
            <h1 className="text-2xl font-black text-[#333333] leading-tight">{equipment.name}</h1>
            {(equipment.brand || equipment.model) && (
              <p className="text-gray-500 text-sm mt-0.5">
                {[equipment.brand, equipment.model].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold ${status.badgeBg} ${status.badgeText}`}>
              <Icon className="w-4 h-4" />
              {status.label}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ${priority.bg} ${priority.text}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
              {priority.label}
            </span>
          </div>
        </div>

        {/* Barra de status com descricao */}
        <div className={`flex items-center gap-3 px-4 py-3 border-l-4 ${status.borderL} ${status.heroBg}`}>
          <Icon className={`w-5 h-5 shrink-0 ${status.heroText}`} />
          <div>
            <p className={`text-sm font-bold ${status.heroText}`}>{status.label}</p>
            <p className={`text-xs ${status.heroText} opacity-75`}>{status.sublabel}</p>
          </div>
        </div>
      </section>

      {/* ── 2. IMPACTO FINANCEIRO ── */}
      {monthlySavings > 0 && (
        <section className="space-y-3">
          <SectionLabel>Impacto Financeiro</SectionLabel>
          <div className={`border-2 ${status.heroBorder} ${status.heroBg} p-5`}>
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex-1">
                <p className={`text-xs font-semibold uppercase tracking-wide ${status.heroText} opacity-70 mb-1`}>
                  Perda estimada por mes
                </p>
                <p className={`text-3xl md:text-4xl font-black ${status.heroText} leading-tight`}>
                  {brl(monthlySavings)}
                  <span className="text-lg font-bold opacity-70">/mes</span>
                </p>
                <p className={`text-sm mt-2 ${status.heroText} opacity-75`}>
                  em energia que poderia ser economizada com modernizacao deste equipamento
                </p>
              </div>
              <div className={`shrink-0 border-t-2 md:border-t-0 md:border-l-2 ${status.heroBorder} pt-4 md:pt-0 md:pl-6`}>
                <p className={`text-xs font-semibold uppercase tracking-wide ${status.heroText} opacity-70`}>
                  Economia anual potencial
                </p>
                <p className={`text-2xl font-black ${status.heroText}`}>{brl(annualSavings)}</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── 3. ENERGIA E CO2 ── */}
      <section className="space-y-3">
        <SectionLabel>Energia e Emissoes de CO₂</SectionLabel>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white border border-gray-200 p-4 text-center">
            <Zap className="w-5 h-5 text-amber-500 mx-auto mb-1.5" />
            <p className="text-xs text-gray-400 uppercase tracking-wide">Consumo Mensal</p>
            <p className="text-lg font-black text-[#333333]">
              {monthlyKwh > 0 ? `${fmt(monthlyKwh)} kWh` : "—"}
            </p>
            {energyCost > 0 && (
              <p className="text-xs text-red-500 font-semibold mt-0.5">{brl(energyCost)}/mes</p>
            )}
          </div>
          <div className="bg-white border border-gray-200 p-4 text-center">
            <Leaf className="w-5 h-5 text-[#00B140] mx-auto mb-1.5" />
            <p className="text-xs text-gray-400 uppercase tracking-wide">CO₂ Mensal</p>
            <p className="text-lg font-black text-[#333333]">
              {co2Monthly > 0 ? `${fmt(co2Monthly, 0)} kg` : "—"}
            </p>
            {co2Saving > 0 && (
              <p className="text-xs text-[#00B140] font-semibold mt-0.5">-{fmt(co2Saving, 0)} kg possivel</p>
            )}
          </div>
          <div className="bg-white border border-gray-200 p-4 text-center">
            <TrendingDown className="w-5 h-5 text-blue-500 mx-auto mb-1.5" />
            <p className="text-xs text-gray-400 uppercase tracking-wide">Reducao Possivel</p>
            <p className="text-lg font-black text-[#333333]">
              {reductionPct > 0 ? `${fmt(reductionPct, 0)}%` : "—"}
            </p>
            {reductionPct > 0 && (
              <p className="text-xs text-gray-400 mt-0.5">no consumo eletrico</p>
            )}
          </div>
          <div className="bg-white border border-gray-200 p-4 text-center">
            <Clock className="w-5 h-5 text-purple-500 mx-auto mb-1.5" />
            <p className="text-xs text-gray-400 uppercase tracking-wide">Payback</p>
            <p className="text-lg font-black text-[#333333]">
              {roiMonths ? `${fmt(roiMonths, 0)} meses` : "—"}
            </p>
            {roiMonths && (
              <p className="text-xs text-gray-400 mt-0.5">retorno sobre investimento</p>
            )}
          </div>
        </div>

        {/* Diagnostico da IA (dentro desta secao) */}
        {analysis?.aiSummary && (
          <div className="border-l-4 border-[#00B140] bg-white pl-4 py-3 pr-4">
            <p className="text-xs font-bold text-[#007A33] uppercase tracking-wide mb-1">Diagnostico da IA</p>
            <p className="text-sm text-[#333333] leading-relaxed">{analysis.aiSummary}</p>
          </div>
        )}
      </section>

      {/* ── 4. RECOMENDACAO ── */}
      {topRec && (
        <section className="space-y-3">
          <SectionLabel>Recomendacao</SectionLabel>

          {/* Card principal escuro */}
          <div className="bg-[#333333] text-white">
            <div className="flex items-start gap-4 px-6 pt-6 pb-5 border-b border-white/10">
              <div className="w-10 h-10 bg-[#00B140] flex items-center justify-center shrink-0">
                <BarChart2 className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-xs font-bold text-[#00B140] uppercase tracking-widest mb-1">
                  Acao recomendada
                </p>
                <h3 className="text-lg font-black text-white">{topRec.item}</h3>
                <p className="text-xs text-[#00B140] font-semibold mt-0.5">{topRec.category}</p>
              </div>
            </div>
            <div className="px-6 py-4 border-b border-white/10">
              <p className="text-sm text-gray-300 leading-relaxed">{topRec.description}</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-white/10">
              {reductionPct > 0 && (
                <div className="px-5 py-4 text-center">
                  <p className="text-2xl font-black text-[#00B140]">{fmt(reductionPct, 0)}%</p>
                  <p className="text-xs text-gray-400 mt-1">economia de energia</p>
                </div>
              )}
              {monthlySavings > 0 && (
                <div className="px-5 py-4 text-center">
                  <p className="text-xl font-black text-[#00B140]">{brl(monthlySavings)}</p>
                  <p className="text-xs text-gray-400 mt-1">economia/mes</p>
                </div>
              )}
              {roiMonths && (
                <div className="px-5 py-4 text-center">
                  <p className="text-2xl font-black text-white">{fmt(roiMonths, 0)} meses</p>
                  <p className="text-xs text-gray-400 mt-1">payback</p>
                </div>
              )}
              {topRec.estimatedCostBrl && (
                <div className="px-5 py-4 text-center">
                  <p className="text-lg font-black text-gray-300">{brl(topRec.estimatedCostBrl)}</p>
                  <p className="text-xs text-gray-400 mt-1">investimento estimado</p>
                </div>
              )}
            </div>
          </div>

          {/* Outras Recomendacoes */}
          {otherRecs.length > 0 && (
            <div>
              <p className="text-xs font-bold text-[#333333] uppercase tracking-wide mb-2">Outras Recomendacoes</p>
              <div className="divide-y divide-gray-100 border border-gray-200 bg-white">
                {otherRecs.map((rec, i) => {
                  const rp = recPriorityConfig[rec.priority] ?? recPriorityConfig.low;
                  return (
                    <div key={i} className="flex items-start gap-4 p-4 hover:bg-gray-50 transition-colors">
                      <div className="w-8 h-8 bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-xs font-black text-gray-500">{i + 2}</span>
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                          <p className="text-sm font-bold text-[#333333]">{rec.item}</p>
                          <span className={`text-xs font-medium px-2 py-0.5 border ${rp.color}`}>{rp.label}</span>
                        </div>
                        <p className="text-xs text-gray-400 mb-1">{rec.category}</p>
                        <p className="text-sm text-gray-600 leading-relaxed">{rec.description}</p>
                        {rec.estimatedCostBrl && (
                          <p className="text-xs text-gray-400 mt-1">Custo estimado: {brl(rec.estimatedCostBrl)}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ── Problemas Identificados ── */}
      {problems.length > 0 && (
        <section className="space-y-3">
          <SectionLabel>Problemas Identificados</SectionLabel>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {problems.map((problem, i) => (
              <div key={i} className="flex items-start gap-2 p-3 bg-red-50 border border-red-100">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-sm text-red-700">{problem}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Destaque no parque industrial */}
      {level === "inefficient" && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 p-4">
          <BarChart2 className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <p className="text-sm font-bold text-amber-700">Destaque no Parque Industrial</p>
            <p className="text-xs text-amber-600">
              Este equipamento esta entre os de maior consumo e maior potencial de economia da sua instalacao.
              Priorize o retrofit para impacto imediato no custo operacional.
            </p>
          </div>
        </div>
      )}

      {/* Dados Tecnicos (colapsavel) */}
      <div className="border border-gray-200 bg-white">
        <button
          onClick={() => setShowTech(!showTech)}
          className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-[#333333]">
            <Factory className="w-4 h-4 text-gray-400" />
            Dados Tecnicos do Equipamento
          </span>
          {showTech
            ? <ChevronUp className="w-4 h-4 text-gray-400" />
            : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>
        {showTech && (
          <div className="border-t border-gray-100 px-4 pb-4 pt-2">
            {techRows.map(([label, value]) => (
              <div key={String(label)} className="flex gap-2 py-1.5 border-b border-gray-50 last:border-0">
                <span className="text-xs text-gray-400 w-44 shrink-0 font-medium pt-0.5">{label}</span>
                <span className="text-sm text-[#333333]">{String(value)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botoes de acao */}
      <div className="flex flex-col sm:flex-row gap-3 pt-1">
        <Button
          variant="outline"
          className="flex-1 gap-2 border-gray-300 text-[#333333] hover:border-[#00B140] hover:text-[#00B140]"
          onClick={() => navigate("/chat")}
        >
          <MessageSquare className="w-4 h-4" /> Consultar IA Especialista
        </Button>
        <Button
          onClick={handleGenerateReport}
          disabled={generateReport.isPending}
          className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white gap-2 font-semibold"
        >
          {generateReport.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Gerando Relatorio...</>
          ) : (
            <><FileText className="w-4 h-4" /> {existingReport ? "Regerar Relatorio BNDES" : "Gerar Relatorio BNDES"}</>
          )}
        </Button>
      </div>
    </div>
  );
}
