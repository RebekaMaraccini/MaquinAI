import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis, useGenerateReport, useGetReport } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import {
  Loader2, ArrowLeft, FileText, MessageSquare,
  Zap, Leaf, TrendingDown, AlertTriangle,
  CheckCircle, Factory, ChevronDown, ChevronUp, BarChart2,
  DollarSign, Target, Sparkles, Hash, Wifi, Radio,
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
  label: string;
  sublabel: string;
  topBorder: string;
  badgeBg: string;
  badgeText: string;
  accentText: string;
  lightBg: string;
  lightBorder: string;
  Icon: typeof AlertTriangle;
}> = {
  inefficient: {
    label: "Alto Potencial de Descarbonizacao",
    sublabel: "Esta maquina contribui significativamente para as emissoes de carbono do processo produtivo — acao imediata recomendada",
    topBorder: "border-t-red-500",
    badgeBg: "bg-red-500",
    badgeText: "text-white",
    accentText: "text-red-600",
    lightBg: "bg-red-50",
    lightBorder: "border-red-200",
    Icon: AlertTriangle,
  },
  average: {
    label: "Potencial de Descarbonizacao Moderado",
    sublabel: "Baseado em padroes industriais, este equipamento apresenta potencial relevante de reducao de emissoes",
    topBorder: "border-t-amber-400",
    badgeBg: "bg-amber-400",
    badgeText: "text-white",
    accentText: "text-amber-600",
    lightBg: "bg-amber-50",
    lightBorder: "border-amber-200",
    Icon: TrendingDown,
  },
  optimized: {
    label: "Equipamento com Baixa Emissao",
    sublabel: "Este equipamento esta operando com bom desempenho ambiental dentro dos parametros atuais",
    topBorder: "border-t-[#00B140]",
    badgeBg: "bg-[#00B140]",
    badgeText: "text-white",
    accentText: "text-[#007A33]",
    lightBg: "bg-green-50",
    lightBorder: "border-green-200",
    Icon: CheckCircle,
  },
};

const priorityConfig: Record<EffLevel, { label: string; bg: string; text: string; dot: string }> = {
  inefficient: { label: "Prioridade Alta",  bg: "bg-red-100",   text: "text-red-700",   dot: "bg-red-500"   },
  average:     { label: "Prioridade Media", bg: "bg-amber-100", text: "text-amber-700", dot: "bg-amber-500" },
  optimized:   { label: "Prioridade Baixa", bg: "bg-green-100", text: "text-green-700", dot: "bg-[#00B140]" },
};

const actionPriorityConfig: Record<"high" | "medium" | "low", {
  label: string; badge: string; headerBg: string; headerBorder: string; cardBorder: string;
}> = {
  high:   { label: "Alta Prioridade",  badge: "bg-red-500 text-white",    headerBg: "bg-red-50",   headerBorder: "border-red-100",   cardBorder: "border-t-red-500"   },
  medium: { label: "Media Prioridade", badge: "bg-amber-400 text-white",  headerBg: "bg-amber-50", headerBorder: "border-amber-100", cardBorder: "border-t-amber-400" },
  low:    { label: "Baixa Prioridade", badge: "bg-[#00B140] text-white",  headerBg: "bg-green-50", headerBorder: "border-green-100", cardBorder: "border-t-[#00B140]" },
};

const recPriorityConfig = {
  high:   { label: "Alta prioridade",  color: "text-red-600 bg-red-50 border border-red-200"      },
  medium: { label: "Media prioridade", color: "text-amber-600 bg-amber-50 border border-amber-200" },
  low:    { label: "Baixa prioridade", color: "text-gray-500 bg-gray-50 border border-gray-200"   },
};

interface RetrofitRec {
  category: string;
  item: string;
  description: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

interface MonitoringRec {
  category: string;
  item: string;
  description: string;
  specificDevices?: string;
  metricsTracked?: string[];
  integrations?: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden ${className}`}>
      {children}
    </div>
  );
}

function SectionLabel({ icon: Icon, label, color = "text-gray-400" }: { icon: React.ElementType; label: string; color?: string }) {
  return (
    <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
      <Icon className={`w-4 h-4 ${color}`} />
      <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{label}</p>
    </div>
  );
}

export default function EquipmentDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [showTech, setShowTech] = useState(false);
  const id = parseInt(params.id || "0");

  const { data: equipment, isLoading } = useGetEquipment(id, { query: { enabled: !!id } });
  const { data: analysis, isLoading: isLoadingAnalysis, isError: isAnalysisError } = useGetEquipmentAnalysis(id, { query: { enabled: !!id, retry: false } });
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
    return <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-[#00B140]" /></div>;
  }
  if (!equipment) {
    return (
      <div className="text-center py-20 text-gray-400">
        <p>Equipamento nao encontrado</p>
        <Button variant="outline" onClick={() => navigate("/equipment")} className="mt-4">Voltar</Button>
      </div>
    );
  }

  const level    = (equipment.efficiencyLevel || "average") as EffLevel;
  const status   = statusConfig[level] ?? statusConfig.average;
  const priority = priorityConfig[level] ?? priorityConfig.average;
  const { Icon } = status;

  const monthlyKwh    = equipment.estimatedConsumptionMonthlyKwh ?? 0;
  const energyCost    = monthlyKwh * ENERGY_COST;
  const co2Monthly    = equipment.estimatedCo2MonthlyKg ?? 0;
  const reductionPct  = analysis?.estimatedConsumptionReductionPct ?? 0;

  const monthlySavings = analysis?.estimatedMonthlySavingsBrl ?? (energyCost * reductionPct / 100);
  const annualSavings  = analysis?.estimatedAnnualSavingsBrl  ?? (monthlySavings * 12);
  const roiMonths      = analysis?.estimatedRoiMonths
    ?? (monthlySavings > 0 && analysis?.estimatedRetrofitCostBrl
      ? analysis.estimatedRetrofitCostBrl / monthlySavings : null);

  const co2Saving      = analysis?.estimatedCo2ReductionKgMonth ?? (co2Monthly * reductionPct / 100);
  const co2AnnualTons  = co2Saving > 0 ? co2Saving * 12 / 1000 : 0;

  const recs      = (analysis?.retrofitRecommendations ?? []) as RetrofitRec[];
  const monitoring = ((analysis as unknown as {monitoringRecommendations?: MonitoringRec[]})?.monitoringRecommendations ?? []) as MonitoringRec[];
  const topRec    = recs[0];
  const otherRecs = recs.slice(1);
  const problems  = (analysis?.problemsFound ?? []) as string[];
  const ap        = topRec ? (actionPriorityConfig[topRec.priority] ?? actionPriorityConfig.medium) : null;

  const techRows = [
    ["Tipo",                    equipment.type],
    ["Marca",                   equipment.brand],
    ["Modelo",                  equipment.model],
    ["Ano de Fabricacao",       equipment.yearManufactured],
    ["Tensao",                  equipment.voltage],
    ["Corrente",                equipment.current],
    ["Potencia",                equipment.power],
    ["Horas de Uso/Dia",        equipment.hoursPerDay  ? `${equipment.hoursPerDay}h`     : null],
    ["Dias de Operacao/Semana", equipment.daysPerWeek  ? `${equipment.daysPerWeek} dias` : null],
    ["Setor",                   equipment.sector],
    ["Localizacao",             equipment.location],
    ["Condicao Aparente",       equipment.apparentCondition],
    ["Ruido Anormal",           equipment.noiseObserved     ? "Sim" : null],
    ["Aquecimento Excessivo",   equipment.heatingObserved   ? "Sim" : null],
    ["Vibracao Excessiva",      equipment.vibrationObserved ? "Sim" : null],
    ["Observacoes",             equipment.operatorNotes],
  ].filter(([, v]) => v != null && v !== "");

  return (
    <div className="bg-[#F5F5F5] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-4">

        {/* Voltar */}
        <button
          onClick={() => navigate("/equipment")}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors mb-2"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
        </button>

        {/* ── CARD 1: STATUS ── */}
        <Card className={`border-t-4 ${status.topBorder}`}>
          <div className="px-6 py-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                {equipment.type && (
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1 flex items-center gap-1.5">
                    <Factory className="w-3.5 h-3.5" /> {equipment.type}
                  </p>
                )}
                <h1 className="text-2xl font-black text-gray-900 leading-tight">{equipment.name}</h1>
                {(equipment.brand || equipment.model) && (
                  <p className="text-gray-500 text-sm mt-0.5">
                    {[equipment.brand, equipment.model].filter(Boolean).join(" · ")}
                  </p>
                )}
                {(equipment as typeof equipment & { logisticsCode?: string }).logisticsCode && (
                  <div className="flex items-center gap-1 mt-2 text-xs font-mono font-bold text-[#007A33] bg-green-50 border border-green-200 px-2 py-1 rounded-md w-fit">
                    <Hash className="w-3 h-3" />
                    {(equipment as typeof equipment & { logisticsCode?: string }).logisticsCode}
                  </div>
                )}
              </div>
              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-bold rounded-lg ${status.badgeBg} ${status.badgeText}`}>
                  <Icon className="w-4 h-4" />
                  {status.label}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-full ${priority.bg} ${priority.text}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${priority.dot}`} />
                  {priority.label}
                </span>
              </div>
            </div>
            <p className="text-sm text-gray-500 mt-3 leading-relaxed">{status.sublabel}</p>
          </div>
        </Card>

        {/* ── CARD 2: IMPACTO DE CARBONO (destaque principal) ── */}
        {co2Monthly > 0 && (
          <Card className="border-t-4 border-t-[#00B140] shadow-md">
            {/* Cabecalho verde */}
            <div className="px-6 py-4 bg-[#00B140] border-b border-green-700">
              <div className="flex items-center gap-2">
                <Leaf className="w-5 h-5 text-white" />
                <div>
                  <p className="text-xs font-bold text-green-100 uppercase tracking-widest leading-none mb-0.5">
                    Impacto de Carbono
                  </p>
                  <p className="text-xs text-green-200">Emissoes atuais e potencial de descarbonizacao</p>
                </div>
              </div>
            </div>

            <div className="px-6 pt-5 pb-4">
              {/* Emissao atual em destaque */}
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-widest mb-1">
                Emissao atual estimada
              </p>
              <p className="text-4xl md:text-5xl font-black text-gray-900 leading-none mb-1">
                {fmt(co2Monthly, 0)} <span className="text-2xl font-bold text-gray-500">kg CO₂/mes</span>
              </p>
              <p className="text-xs text-gray-400 mb-5">
                gerados por esta maquina mensalmente no processo produtivo
              </p>

              {/* Grid: reducao possivel | reducao anual | IA summary */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {co2Saving > 0 && (
                  <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Potencial de reducao mensal
                    </p>
                    <p className="text-xl font-black text-[#007A33]">
                      -{fmt(co2Saving, 0)} <span className="text-sm font-medium">kg CO₂</span>
                    </p>
                  </div>
                )}
                {co2AnnualTons > 0 && (
                  <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Reducao anual estimada
                    </p>
                    <p className="text-xl font-black text-[#007A33]">
                      {fmt(co2AnnualTons, 1)} <span className="text-sm font-medium">ton CO₂/ano</span>
                    </p>
                  </div>
                )}
                {reductionPct > 0 && (
                  <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Reducao percentual possivel
                    </p>
                    <p className="text-xl font-black text-[#007A33]">
                      {fmt(reductionPct, 0)}% <span className="text-sm font-medium">das emissoes</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Contexto de impacto */}
              <div className="mt-4 flex items-start gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <Sparkles className="w-3.5 h-3.5 text-[#00B140] mt-0.5 shrink-0" />
                <p className="text-xs text-[#007A33] leading-relaxed">
                  Baseado em padroes industriais, esta maquina apresenta alto potencial de descarbonizacao.
                  A modernizacao pode eliminar <strong>{fmt(co2Saving, 0)} kg de CO₂</strong> por mes do processo produtivo.
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* ── SEM ANALISE: CTA para analisar ── */}
        {!isLoadingAnalysis && (isAnalysisError || !analysis) && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden border-t-4 border-t-[#007A33]">
            <div className="px-6 py-4 bg-green-50 border-b border-green-100 flex items-center gap-3">
              <Target className="w-5 h-5 text-[#007A33] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#007A33] uppercase tracking-widest leading-none mb-0.5">
                  Recomendacoes de Retrofit
                </p>
                <p className="text-xs text-gray-500">Sugestoes de modernizacao para reducao de CO₂ e custos</p>
              </div>
            </div>
            <div className="px-6 py-6 text-center">
              <div className="w-14 h-14 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7 text-[#00B140]" />
              </div>
              <p className="text-base font-black text-gray-800 mb-1">Nenhuma analise de IA disponivel</p>
              <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto leading-relaxed">
                Realize uma analise com a IA para obter recomendacoes de retrofit, estimativa de reducao de CO₂ e plano de descarbonizacao deste equipamento.
              </p>
              <Button
                onClick={() => navigate("/")}
                className="bg-[#00B140] hover:bg-[#007A33] text-white font-bold px-6 h-10 rounded-lg gap-2"
              >
                <Sparkles className="w-4 h-4" /> Analisar Este Equipamento
              </Button>
            </div>
          </div>
        )}

        {/* ── ANALISE SEM RECOMENDACOES (edge case) ── */}
        {!isLoadingAnalysis && analysis && recs.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden border-t-4 border-t-amber-400">
            <div className="px-6 py-4 bg-amber-50 border-b border-amber-100 flex items-center gap-3">
              <Target className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-amber-700 uppercase tracking-widest leading-none mb-0.5">
                  Recomendacoes de Retrofit
                </p>
                <p className="text-xs text-gray-500">Analise realizada, recomendacoes nao geradas</p>
              </div>
            </div>
            <div className="px-6 py-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gray-800 mb-1">Recomendacoes nao disponíveis nesta analise</p>
                <p className="text-sm text-gray-500 mb-4">
                  Esta analise nao gerou sugestoes de retrofit. Realize uma nova analise para obter um plano de descarbonizacao detalhado.
                </p>
                <Button
                  onClick={() => navigate("/")}
                  className="bg-[#00B140] hover:bg-[#007A33] text-white font-bold px-5 h-9 rounded-lg gap-2 text-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Nova Analise
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── CARD 3: ACAO RECOMENDADA PARA REDUCAO DE CO2 ── */}
        {topRec && ap && (
          <Card className="border-t-4 border-t-[#007A33] shadow-md">
            <div className="px-6 py-4 bg-green-50 border-b border-green-100">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-[#007A33]" />
                  <div>
                    <p className="text-xs font-bold text-[#007A33] uppercase tracking-widest leading-none mb-0.5">
                      Acao Recomendada para Reducao de CO₂
                    </p>
                    <p className="text-xs text-gray-500">O que fazer para descarbonizar este equipamento</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${ap.badge}`}>
                  {ap.label}
                </span>
              </div>
            </div>

            <div className="px-6 pt-5 pb-4">
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-2">
                {topRec.category}
              </p>
              <h2 className="text-2xl font-black text-gray-900 leading-snug mb-3">
                {topRec.item}
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-4">
                {topRec.description}
              </p>

              <div className="flex items-center gap-1.5 mb-5">
                <Sparkles className="w-3.5 h-3.5 text-[#00B140]" />
                <p className="text-xs text-[#007A33] font-medium">
                  Baseado em padroes de maquinas similares analisadas pela IA
                </p>
              </div>

              {/* Metricas — CO2 em destaque, financeiro secundario */}
              <div className="space-y-3">
                {/* Linha 1: metricas de CO2 (destaque principal) */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {co2Saving > 0 && (
                    <div className="bg-green-50 rounded-xl p-3 text-center border border-green-200">
                      <p className="text-2xl font-black text-[#00B140]">-{fmt(co2Saving, 0)}</p>
                      <p className="text-xs text-[#007A33] font-semibold">kg CO₂/mes</p>
                      <p className="text-xs text-gray-400 mt-0.5">reducao de emissoes</p>
                    </div>
                  )}
                  {co2AnnualTons > 0 && (
                    <div className="bg-green-50 rounded-xl p-3 text-center border border-green-200">
                      <p className="text-2xl font-black text-[#00B140]">{fmt(co2AnnualTons, 1)}</p>
                      <p className="text-xs text-[#007A33] font-semibold">ton CO₂/ano</p>
                      <p className="text-xs text-gray-400 mt-0.5">impacto anual</p>
                    </div>
                  )}
                  {reductionPct > 0 && (
                    <div className="bg-green-50 rounded-xl p-3 text-center border border-green-200">
                      <p className="text-2xl font-black text-[#00B140]">{fmt(reductionPct, 0)}%</p>
                      <p className="text-xs text-[#007A33] font-semibold">das emissoes</p>
                      <p className="text-xs text-gray-400 mt-0.5">descarbonizacao</p>
                    </div>
                  )}
                </div>

                {/* Linha 2: metricas financeiras (menor destaque) */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {monthlySavings > 0 && (
                    <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                      <p className="text-lg font-black text-gray-700 leading-tight">{brl(monthlySavings)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">economia/mes</p>
                    </div>
                  )}
                  {roiMonths && (
                    <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                      <p className="text-lg font-black text-gray-700">{fmt(roiMonths, 0)} m</p>
                      <p className="text-xs text-gray-500 mt-0.5">payback</p>
                    </div>
                  )}
                  {topRec.estimatedCostBrl && (
                    <div className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                      <p className="text-lg font-black text-gray-700 leading-tight">{brl(topRec.estimatedCostBrl)}</p>
                      <p className="text-xs text-gray-500 mt-0.5">investimento</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Acoes adicionais */}
            {otherRecs.length > 0 && (
              <div className="border-t border-gray-100">
                <div className="px-6 py-3 bg-gray-50">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Acoes adicionais de descarbonizacao
                  </p>
                </div>
                <div className="divide-y divide-gray-50">
                  {otherRecs.map((rec, i) => {
                    const rp = recPriorityConfig[rec.priority] ?? recPriorityConfig.low;
                    return (
                      <div key={i} className="flex items-start gap-4 px-6 py-4 hover:bg-gray-50 transition-colors">
                        <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                          <span className="text-xs font-black text-gray-500">{i + 2}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="text-sm font-bold text-gray-800">{rec.item}</p>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${rp.color}`}>{rp.label}</span>
                          </div>
                          <p className="text-xs text-gray-400 mb-1">{rec.category}</p>
                          <p className="text-sm text-gray-500 leading-relaxed">{rec.description}</p>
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
          </Card>
        )}

        {/* ── CARD 4: MONITORAMENTO EM TEMPO REAL ── */}
        {monitoring.length > 0 && (
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden border-t-4 border-t-blue-500">
            <div className="px-6 py-4 bg-blue-50 border-b border-blue-100 flex items-center gap-3">
              <Wifi className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-blue-700 uppercase tracking-widest leading-none mb-0.5">
                  Monitoramento IoT em Tempo Real
                </p>
                <p className="text-xs text-blue-500">Sensores e dispositivos para rastrear CO₂ e energia continuamente</p>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {monitoring.map((rec, i) => (
                <div key={i} className="px-6 py-4">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 mt-0.5">
                      <Radio className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-blue-500 uppercase tracking-wide font-semibold mb-1">{rec.category}</p>
                      <h4 className="font-bold text-gray-900 text-sm mb-1">{rec.item}</h4>
                      <p className="text-xs text-gray-500 leading-relaxed mb-2">{rec.description}</p>
                      {rec.specificDevices && (
                        <p className="text-xs text-gray-400 mb-1.5">
                          <span className="font-medium text-gray-500">Dispositivos: </span>{rec.specificDevices}
                        </p>
                      )}
                      {rec.metricsTracked && rec.metricsTracked.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {rec.metricsTracked.map((m, j) => (
                            <span key={j} className="text-xs bg-blue-50 border border-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">{m}</span>
                          ))}
                        </div>
                      )}
                      {rec.integrations && (
                        <p className="text-xs text-gray-400 mb-1.5">
                          <span className="font-medium text-gray-500">Integracao: </span>{rec.integrations}
                        </p>
                      )}
                      {rec.estimatedCostBrl && (
                        <p className="text-xs text-gray-400">
                          Custo estimado:{" "}
                          <span className="font-semibold text-gray-600">
                            R$ {rec.estimatedCostBrl.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── CARD 5: IMPACTO FINANCEIRO (secundario) ── */}
        {(monthlySavings > 0 || energyCost > 0) && (
          <Card>
            <SectionLabel icon={DollarSign} label="Impacto Financeiro da Descarbonizacao" />
            <div className="px-6 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {monthlySavings > 0 && (
                  <div className={`rounded-xl ${status.lightBg} border ${status.lightBorder} px-4 py-3`}>
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Economia mensal estimada
                    </p>
                    <p className={`text-xl font-black ${status.accentText}`}>{brl(monthlySavings)}</p>
                  </div>
                )}
                {annualSavings > 0 && (
                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Economia anual estimada
                    </p>
                    <p className="text-xl font-black text-gray-700">{brl(annualSavings)}</p>
                  </div>
                )}
                {roiMonths && (
                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">
                      Retorno do investimento
                    </p>
                    <p className="text-xl font-black text-gray-700">
                      {fmt(roiMonths, 0)} <span className="text-sm font-medium text-gray-400">meses payback</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* ── CARD 5: DADOS DE CONSUMO ── */}
        <Card>
          <SectionLabel icon={Zap} label="Dados de Consumo Energetico" />
          <div className="px-6 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4 text-amber-500" />
                </div>
                <div>
                  <p className="text-sm font-black text-gray-900">{monthlyKwh > 0 ? fmt(monthlyKwh) : "—"} <span className="text-xs font-medium text-gray-400">kWh/mes</span></p>
                  <p className="text-xs text-gray-400">consumo atual</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center shrink-0">
                  <TrendingDown className="w-4 h-4 text-blue-500" />
                </div>
                <div>
                  <p className="text-sm font-black text-gray-900">{reductionPct > 0 ? `${fmt(reductionPct, 0)}%` : "—"}</p>
                  <p className="text-xs text-gray-400">reducao energetica possivel</p>
                </div>
              </div>
            </div>

            {analysis?.aiSummary && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <p className="text-xs font-bold text-[#007A33] uppercase tracking-widest mb-2">Diagnostico da IA</p>
                <p className="text-sm text-gray-600 leading-relaxed">{analysis.aiSummary}</p>
              </div>
            )}
          </div>
        </Card>

        {/* ── CARD 6: PROBLEMAS E ALERTAS ── */}
        {(problems.length > 0 || level === "inefficient") && (
          <Card>
            <SectionLabel icon={AlertTriangle} label="Problemas e Alertas" />
            <div className="px-6 py-4 space-y-3">
              {level === "inefficient" && (
                <div className="flex items-start gap-3 rounded-lg bg-amber-50 border border-amber-200 p-4">
                  <BarChart2 className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-amber-800">Alto impacto de carbono no parque industrial</p>
                    <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                      Este equipamento esta entre os de maior emissao de CO₂ e maior potencial de descarbonizacao da instalacao.
                      Priorize o retrofit para reducao imediata das emissoes e do custo operacional.
                    </p>
                  </div>
                </div>
              )}
              {problems.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {problems.map((problem, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-3 rounded-lg bg-red-50 border border-red-100">
                      <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      <p className="text-sm text-red-700">{problem}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        {/* ── Dados Tecnicos (colapsavel) ── */}
        <Card>
          <button
            onClick={() => setShowTech(!showTech)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2 text-sm font-semibold text-gray-500">
              <Factory className="w-4 h-4 text-gray-300" />
              Dados Tecnicos do Equipamento
            </span>
            {showTech
              ? <ChevronUp className="w-4 h-4 text-gray-400" />
              : <ChevronDown className="w-4 h-4 text-gray-400" />}
          </button>
          {showTech && (
            <div className="border-t border-gray-100 px-6 pb-5 pt-3">
              {techRows.map(([label, value]) => (
                <div key={String(label)} className="flex gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-400 w-44 shrink-0 font-medium pt-0.5">{label}</span>
                  <span className="text-sm text-gray-700">{String(value)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── Botoes de acao ── */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1 pb-4">
          <Button
            variant="outline"
            className="flex-1 gap-2 h-11 border-gray-300 text-gray-700 hover:border-[#00B140] hover:text-[#00B140] rounded-lg"
            onClick={() => navigate("/chat")}
          >
            <MessageSquare className="w-4 h-4" /> Consultar IA Especialista
          </Button>
          <Button
            onClick={handleGenerateReport}
            disabled={generateReport.isPending}
            className="flex-1 h-11 bg-[#00B140] hover:bg-[#007A33] text-white gap-2 font-semibold rounded-lg"
          >
            {generateReport.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Gerando Relatorio...</>
            ) : (
              <><FileText className="w-4 h-4" /> {existingReport ? "Regerar Relatorio BNDES" : "Gerar Relatorio BNDES"}</>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
