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
    label: "Alto Potencial de Descarbonização",
    sublabel: "Esta máquina contribui significativamente para as emissões de carbono do processo produtivo — ação imediata recomendada",
    topBorder: "border-t-red-500",
    badgeBg: "bg-red-500",
    badgeText: "text-white",
    accentText: "text-red-600",
    lightBg: "bg-red-50",
    lightBorder: "border-red-200",
    Icon: AlertTriangle,
  },
  average: {
    label: "Potencial de Descarbonização Moderado",
    sublabel: "Baseado em padrões industriais, este equipamento apresenta potencial relevante de redução de emissões",
    topBorder: "border-t-amber-400",
    badgeBg: "bg-amber-400",
    badgeText: "text-white",
    accentText: "text-amber-600",
    lightBg: "bg-amber-50",
    lightBorder: "border-amber-200",
    Icon: TrendingDown,
  },
  optimized: {
    label: "Equipamento com Baixa Emissão",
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
  const [showTech, setShowTech] = useState(true);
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
    ["Ano de Fabricação",       equipment.yearManufactured],
    ["Tensao",                  equipment.voltage],
    ["Corrente",                equipment.current],
    ["Potência",                equipment.power],
    ["Horas de Uso/Dia",        equipment.hoursPerDay  ? `${equipment.hoursPerDay}h`     : null],
    ["Dias de Operação/Semana", equipment.daysPerWeek  ? `${equipment.daysPerWeek} dias` : null],
    ["Setor",                   equipment.sector],
    ["Localização",             equipment.location],
    ["Condicao Aparente",       equipment.apparentCondition],
    ["Ruido Anormal",           equipment.noiseObserved     ? "Sim" : null],
    ["Aquecimento Excessivo",   equipment.heatingObserved   ? "Sim" : null],
    ["Vibracao Excessiva",      equipment.vibrationObserved ? "Sim" : null],
    ["Observacoes",             equipment.operatorNotes],
  ].filter(([, v]) => v != null && v !== "");

  return (
    <div className="bg-[#F5F5F5] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 space-y-6">

        {/* Voltar */}
        <button
          onClick={() => navigate("/equipment")}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
        </button>

        {/* ── 1. TITULO / STATUS ── */}
        <Card className="overflow-hidden shadow-md">
          {/* Colored banner top */}
          <div className={`px-6 py-3 flex items-center justify-between gap-3 ${
            level === "inefficient" ? "bg-red-500" : level === "optimized" ? "bg-[#00B140]" : "bg-amber-400"
          }`}>
            <div className="flex items-center gap-2">
              <Icon className="w-4 h-4 text-white" />
              <p className="text-white text-xs font-black uppercase tracking-widest">{status.label}</p>
            </div>
            <span className={`text-xs font-bold px-2.5 py-1 rounded-full bg-white/20 text-white`}>
              {priority.label}
            </span>
          </div>

          <div className="px-6 py-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex-1">
                {equipment.type && (
                  <p className="text-xs text-gray-400 uppercase tracking-wide font-medium mb-1 flex items-center gap-1.5">
                    <Factory className="w-3.5 h-3.5" /> {equipment.type}
                  </p>
                )}
                <h1 className="text-2xl font-black text-gray-900 leading-tight">{equipment.name}</h1>
                <div className="flex items-center flex-wrap gap-2 mt-2">
                  {[equipment.brand, analysis?.identifiedBrand && !equipment.brand ? analysis.identifiedBrand : null].filter(Boolean).map(b => (
                    <span key={b} className="inline-flex items-center text-xs font-semibold bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full">{b}</span>
                  ))}
                  {[equipment.model, analysis?.identifiedModel && !equipment.model ? analysis.identifiedModel : null].filter(Boolean).map(m => (
                    <span key={m} className="inline-flex items-center text-xs font-semibold bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full">{m}</span>
                  ))}
                  {equipment.yearManufactured && (
                    <span className="inline-flex items-center text-xs font-black bg-[#005B2A] text-white px-2.5 py-0.5 rounded-full">
                      {equipment.yearManufactured}
                    </span>
                  )}
                </div>
                {(equipment as typeof equipment & { logisticsCode?: string }).logisticsCode && (
                  <div className="flex items-center gap-1 mt-2.5 text-xs font-mono font-bold text-[#007A33] bg-green-50 border border-green-200 px-2 py-1 rounded-md w-fit">
                    <Hash className="w-3 h-3" />
                    {(equipment as typeof equipment & { logisticsCode?: string }).logisticsCode}
                  </div>
                )}
              </div>
              {/* Quick action */}
              <div className="shrink-0">
                <button
                  onClick={handleGenerateReport}
                  disabled={generateReport.isPending}
                  className="flex items-center gap-2 bg-[#005B2A] hover:bg-[#007A33] text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors"
                >
                  <FileText className="w-3.5 h-3.5" />
                  {existingReport ? "Relatório BNDES" : "Gerar Relatório"}
                </button>
              </div>
            </div>

            <p className="text-sm text-gray-500 mt-3 leading-relaxed">{status.sublabel}</p>

            {/* Efficiency gauge */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-2">Nível de eficiência</p>
              <div className="flex items-center gap-3">
                <div className="flex-1 flex gap-1">
                  <div className={`h-2 flex-1 rounded-l-full transition-all ${level === "inefficient" ? "bg-red-500" : "bg-gray-100"}`} />
                  <div className={`h-2 flex-1 transition-all ${level === "average" ? "bg-amber-400" : "bg-gray-100"}`} />
                  <div className={`h-2 flex-1 rounded-r-full transition-all ${level === "optimized" ? "bg-[#00B140]" : "bg-gray-100"}`} />
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-400 font-medium shrink-0">
                  <span className="text-red-400">Ineficiente</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-amber-400">Médio</span>
                  <span className="text-gray-300">·</span>
                  <span className="text-[#00B140]">Otimizado</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* ── 1b. COMPONENTES DETECTADOS ── */}
        {(() => {
          type DetectedComponent = { name: string; type: string; specs?: string; condition?: string; co2Impact?: string };
          const comps = ((analysis as unknown as { detectedComponents?: DetectedComponent[] })?.detectedComponents ?? []);
          if (comps.length === 0) return null;

          const conditionStyle: Record<string, { bg: string; text: string; dot: string }> = {
            critico:  { bg: "bg-red-50",    text: "text-red-700",    dot: "bg-red-500" },
            degradado:{ bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500" },
            regular:  { bg: "bg-yellow-50", text: "text-yellow-700", dot: "bg-yellow-500" },
            bom:      { bg: "bg-green-50",  text: "text-[#007A33]",  dot: "bg-[#00B140]" },
          };
          const typeIcon: Record<string, string> = {
            motor: "M", painel: "P", ventilacao: "V", bomba: "B",
            compressor: "C", transformador: "T", sensor: "S", outro: "O",
          };

          return (
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-[#005B2A] flex items-center justify-center">
                  <span className="text-[9px] font-black text-white">C</span>
                </div>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Componentes Detectados</p>
                <span className="ml-auto text-xs font-bold text-gray-400">{comps.length} componente{comps.length !== 1 ? "s" : ""}</span>
              </div>
              <div className="divide-y divide-gray-50">
                {comps.map((comp, i) => {
                  const cs = conditionStyle[comp.condition ?? "regular"] ?? conditionStyle["regular"];
                  return (
                    <div key={i} className="flex items-start gap-4 px-6 py-4">
                      <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-xs font-black text-gray-500">{typeIcon[comp.type] ?? "O"}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="text-sm font-bold text-gray-800">{comp.name}</p>
                          {comp.condition && (
                            <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${cs.bg} ${cs.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${cs.dot}`} />
                              {comp.condition.charAt(0).toUpperCase() + comp.condition.slice(1)}
                            </span>
                          )}
                          {comp.co2Impact === "alto" && (
                            <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded-full">
                              Impacto CO₂ alto
                            </span>
                          )}
                        </div>
                        {comp.specs && (
                          <p className="text-xs text-gray-500 mt-0.5">{comp.specs}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ── 2. IMPACTO DE CARBONO (destaque principal) ── */}
        {co2Monthly > 0 && (
          <Card className="border-t-4 border-t-[#00B140] shadow-md">
            <div className="px-6 py-4 bg-[#005B2A]">
              <div className="flex items-center gap-2">
                <Leaf className="w-5 h-5 text-green-300" />
                <div>
                  <p className="text-xs font-bold text-green-200 uppercase tracking-widest leading-none mb-0.5">
                    Impacto de Carbono
                  </p>
                  <p className="text-xs text-green-400">Emissões atuais e potencial de descarbonização</p>
                </div>
              </div>
            </div>

            <div className="px-6 pt-6 pb-5">
              {/* Frase principal — emissão em destaque absoluto */}
              <p className="text-sm text-gray-500 mb-1">Esta máquina emite</p>
              <p className="text-5xl md:text-6xl font-black text-gray-900 leading-none">
                {fmt(co2Monthly, 0)}
              </p>
              <p className="text-xl font-bold text-gray-500 mt-1 mb-1">kg de CO₂ por mes</p>
              <p className="text-xs text-gray-400 mb-6">
                gerados mensalmente no processo produtivo
              </p>

              {/* Grid de redução — % em destaque, depois mensal, depois anual */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                {reductionPct > 0 && (
                  <div className="rounded-xl bg-green-50 border-2 border-green-300 px-4 py-4 text-center">
                    <p className="text-3xl font-black text-[#007A33]">{fmt(reductionPct, 0)}%</p>
                    <p className="text-xs font-bold text-[#007A33] mt-1">potencial de redução</p>
                    <p className="text-xs text-gray-400 mt-0.5">das emissões totais</p>
                  </div>
                )}
                {co2Saving > 0 && (
                  <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-4 text-center">
                    <p className="text-2xl font-black text-[#00B140]">-{fmt(co2Saving, 0)}</p>
                    <p className="text-xs font-semibold text-[#007A33] mt-1">kg CO₂ por mes</p>
                    <p className="text-xs text-gray-400 mt-0.5">redução mensal possivel</p>
                  </div>
                )}
                {co2AnnualTons > 0 && (
                  <div className="rounded-xl bg-green-50 border border-green-200 px-4 py-4 text-center">
                    <p className="text-2xl font-black text-[#00B140]">{fmt(co2AnnualTons, 1)}</p>
                    <p className="text-xs font-semibold text-[#007A33] mt-1">toneladas CO₂/ano</p>
                    <p className="text-xs text-gray-400 mt-0.5">redução anual estimada</p>
                  </div>
                )}
              </div>

              {/* Sentenca de impacto */}
              <div className="flex items-start gap-2.5 p-4 bg-[#005B2A] rounded-xl">
                <Leaf className="w-4 h-4 text-green-300 mt-0.5 shrink-0" />
                <p className="text-sm text-green-100 leading-relaxed font-medium">
                  Esta máquina apresenta alto potencial de descarbonização. Com as ações corretas,
                  e possivel eliminar <strong className="text-white">{fmt(co2Saving, 0)} kg de CO₂</strong> por mes
                  — equivalente a <strong className="text-white">{fmt(co2AnnualTons, 1)} toneladas por ano</strong>.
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
                  Ação Recomendada para Descarbonização
                </p>
                <p className="text-xs text-gray-500">Análise com IA necessaria para gerar plano de redução de CO₂</p>
              </div>
            </div>
            <div className="px-6 py-6 text-center">
              <div className="w-14 h-14 rounded-full bg-green-50 border-2 border-green-200 flex items-center justify-center mx-auto mb-4">
                <Sparkles className="w-7 h-7 text-[#00B140]" />
              </div>
              <p className="text-base font-black text-gray-800 mb-1">Nenhuma análise de IA disponivel</p>
              <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto leading-relaxed">
                Realize uma análise com a IA para obter recomendações de redução de emissões, plano de descarbonização e estimativa de impacto ambiental.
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
                  Ação Recomendada para Descarbonização
                </p>
                <p className="text-xs text-gray-500">Análise realizada, recomendações nao geradas</p>
              </div>
            </div>
            <div className="px-6 py-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-gray-800 mb-1">Plano de descarbonização nao disponivel nesta análise</p>
                <p className="text-sm text-gray-500 mb-4">
                  Esta análise nao gerou sugestoes de redução de emissões. Realize uma nova análise para obter um plano detalhado.
                </p>
                <Button
                  onClick={() => navigate("/")}
                  className="bg-[#00B140] hover:bg-[#007A33] text-white font-bold px-5 h-9 rounded-lg gap-2 text-sm"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Nova Análise
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ── 3. ACAO RECOMENDADA (decisao principal) ── */}
        {topRec && ap && (
          <Card className="border-t-4 border-t-[#007A33] shadow-md">
            <div className="px-6 py-4 bg-[#005B2A]">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-green-300" />
                  <div>
                    <p className="text-xs font-bold text-green-200 uppercase tracking-widest leading-none mb-0.5">
                      Ação Recomendada para Descarbonização
                    </p>
                    <p className="text-xs text-green-400">O que deve ser feito para reduzir as emissões de CO₂</p>
                  </div>
                </div>
                <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${ap.badge}`}>
                  {ap.label}
                </span>
              </div>
            </div>

            {/* Alerta de urgencia para alta prioridade */}
            {topRec.priority === "high" && (
              <div className="mx-6 mt-5 flex items-start gap-3 p-3 bg-red-50 border border-red-200 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 font-medium leading-relaxed">
                  Recomendamos intervenção imediata para reduzir emissões continuas e o impacto ambiental acumulado deste equipamento.
                </p>
              </div>
            )}

            <div className="px-6 pt-4 pb-5">
              <p className="text-xs text-gray-400 uppercase tracking-widest font-semibold mb-2">
                {topRec.category}
              </p>
              <h2 className="text-2xl font-black text-gray-900 leading-snug mb-3">
                {topRec.item}
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed mb-5">
                {topRec.description}
              </p>

              {/* Metricas — ordem: % CO2, kg/mes, ton/ano, financeiro */}
              <div className="space-y-3">
                {/* Linha 1: metricas de CO2 (destaque principal) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {reductionPct > 0 && (
                    <div className="bg-green-50 rounded-xl p-4 text-center border-2 border-green-300">
                      <p className="text-3xl font-black text-[#007A33]">{fmt(reductionPct, 0)}%</p>
                      <p className="text-xs font-bold text-[#007A33] mt-1">redução de emissões</p>
                      <p className="text-xs text-gray-400 mt-0.5">descarbonização</p>
                    </div>
                  )}
                  {co2Saving > 0 && (
                    <div className="bg-green-50 rounded-xl p-4 text-center border border-green-200">
                      <p className="text-2xl font-black text-[#00B140]">-{fmt(co2Saving, 0)}</p>
                      <p className="text-xs font-semibold text-[#007A33] mt-1">kg CO₂/mes</p>
                      <p className="text-xs text-gray-400 mt-0.5">redução mensal</p>
                    </div>
                  )}
                  {co2AnnualTons > 0 && (
                    <div className="bg-green-50 rounded-xl p-4 text-center border border-green-200">
                      <p className="text-2xl font-black text-[#00B140]">{fmt(co2AnnualTons, 1)}</p>
                      <p className="text-xs font-semibold text-[#007A33] mt-1">ton CO₂/ano</p>
                      <p className="text-xs text-gray-400 mt-0.5">impacto anual</p>
                    </div>
                  )}
                </div>

                {/* Linha 2: financeiro (menor destaque, cinza) */}
                {(monthlySavings > 0 || roiMonths || topRec.estimatedCostBrl) && (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {monthlySavings > 0 && (
                      <div className="bg-gray-50 rounded-lg px-3 py-2.5 text-center border border-gray-100">
                        <p className="text-sm font-bold text-gray-600">{brl(monthlySavings)}</p>
                        <p className="text-xs text-gray-400 mt-0.5">economia/mes</p>
                      </div>
                    )}
                    {roiMonths && (
                      <div className="bg-gray-50 rounded-lg px-3 py-2.5 text-center border border-gray-100">
                        <p className="text-sm font-bold text-gray-600">{fmt(roiMonths, 0)} meses</p>
                        <p className="text-xs text-gray-400 mt-0.5">payback</p>
                      </div>
                    )}
                    {topRec.estimatedCostBrl && (
                      <div className="bg-gray-50 rounded-lg px-3 py-2.5 text-center border border-gray-100">
                        <p className="text-sm font-bold text-gray-600">{brl(topRec.estimatedCostBrl)}</p>
                        <p className="text-xs text-gray-400 mt-0.5">investimento</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Ações adicionais de descarbonização */}
            {otherRecs.length > 0 && (
              <div className="border-t border-gray-100">
                <div className="px-6 py-3 bg-gray-50">
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                    Ações adicionais de descarbonização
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

        {/* ── 4. DIAGNÓSTICO FINAL IA ── */}
        {analysis && (
          <div className="rounded-xl border border-[#005B2A] shadow-md overflow-hidden">
            {/* Cabeçalho escuro */}
            <div className="bg-[#005B2A] px-6 py-4 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-green-300 shrink-0" />
              <div>
                <p className="text-sm font-black text-white uppercase tracking-widest leading-none mb-0.5">Diagnóstico Final IA</p>
                <p className="text-xs text-green-300">Resultado completo da análise por inteligência artificial — 4 etapas</p>
              </div>
            </div>

            {/* Identidade da Máquina */}
            <div className="bg-[#007A33] px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "Tipo", value: analysis.identifiedType || equipment.type || "—" },
                { label: "Marca", value: analysis.identifiedBrand || equipment.brand || "—" },
                { label: "Modelo", value: analysis.identifiedModel || equipment.model || "—" },
                { label: "Ano de Fabricação", value: equipment.yearManufactured || (analysis as unknown as {estimatedYearManufactured?: number}).estimatedYearManufactured || "—" },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-[10px] text-green-300 uppercase tracking-widest font-semibold mb-0.5">{label}</p>
                  <p className="text-sm font-bold text-white truncate">{String(value)}</p>
                </div>
              ))}
            </div>

            {/* Métricas principais */}
            <div className="bg-white px-6 py-4 grid grid-cols-2 md:grid-cols-4 gap-3 border-b border-gray-100">
              <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-1">Nível de Eficiência</p>
                <p className={`text-sm font-black ${level === "inefficient" ? "text-red-600" : level === "optimized" ? "text-[#007A33]" : "text-amber-600"}`}>{status.label}</p>
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-1">Emissão CO₂</p>
                <p className="text-sm font-black text-gray-800">{fmt(co2Monthly, 1)} <span className="text-xs font-normal text-gray-400">kg/mês</span></p>
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-1">Consumo Mensal</p>
                <p className="text-sm font-black text-gray-800">{fmt(monthlyKwh)} <span className="text-xs font-normal text-gray-400">kWh</span></p>
              </div>
              <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold mb-1">Fator de Envelhecimento</p>
                <p className="text-sm font-black text-gray-800">
                  {(analysis as unknown as {agingFactor?: number}).agingFactor
                    ? `${Math.round(((analysis as unknown as {agingFactor?: number}).agingFactor!) * 100)}%`
                    : "—"
                  }
                  <span className="text-xs font-normal text-gray-400 ml-1">eficiência atual</span>
                </p>
              </div>
            </div>

            {/* Resumo da IA */}
            {analysis.aiSummary && (
              <div className="bg-green-50 px-6 py-4 border-b border-green-100">
                <p className="text-[10px] font-bold text-[#007A33] uppercase tracking-widest mb-2">Laudo Técnico</p>
                <p className="text-sm text-gray-700 leading-relaxed">{analysis.aiSummary}</p>
              </div>
            )}

            {/* Problemas detectados */}
            {problems.length > 0 && (
              <div className="px-6 py-4 border-b border-gray-100 bg-white">
                <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-3">Problemas Detectados</p>
                <div className="space-y-2">
                  {problems.map((p, i) => (
                    <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-red-50 border border-red-100">
                      <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-red-700">{p}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Método de identificação */}
            <div className="bg-white px-6 py-4">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-3">Metodologia — 4 Etapas da Análise</p>
              <div className="space-y-3">
                {[
                  {
                    n: "1",
                    title: "Visão Computacional e OCR",
                    text: analysis.identifiedBrand || analysis.identifiedModel
                      ? `Marca e modelo extraídos${(analysis as unknown as {identificationMethod?: string}).identificationMethod ? ` por ${(analysis as unknown as {identificationMethod?: string}).identificationMethod}` : " via leitura da placa de identificação"}. Identificado: ${[analysis.identifiedBrand, analysis.identifiedModel].filter(Boolean).join(" ")}.`
                      : "A IA analisou a imagem e dados textuais buscando placa de identificação, silhueta e componentes visíveis do equipamento.",
                  },
                  {
                    n: "2",
                    title: "Redes Neurais de Similaridade",
                    text: `Perfil de consumo e características técnicas comparados com banco de dados histórico de equipamentos industriais brasileiros.${analysis.identifiedType ? ` Tipo confirmado: ${analysis.identifiedType}.` : ""}`,
                  },
                  {
                    n: "3",
                    title: "Banco de Legados + Fator de Envelhecimento",
                    text: "Curvas de eficiência nominal cruzadas com o tempo de operação para calcular o Carbono Invisível — CO₂ extra gerado pela degradação que não aparece nos medidores convencionais.",
                  },
                  {
                    n: "4",
                    title: "Motor Prescritivo de Retrofit",
                    text: `Biblioteca de soluções de descarbonização consultada: inversores de frequência para cargas variáveis, motores IE3/IE4 para substituição, sensores de temperatura/vibração.${topRec ? ` Ação principal recomendada: ${topRec.item}.` : ""}`,
                  },
                ].map(({ n, title, text }) => (
                  <div key={n} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-[#005B2A] flex items-center justify-center shrink-0 mt-0.5">
                      <span className="text-[10px] font-black text-white">{n}</span>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-bold text-gray-700 mb-0.5">{title}</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── 5. IMPACTO FINANCEIRO (secundario) ── */}
        {(monthlySavings > 0 || annualSavings > 0 || roiMonths) && (
          <Card>
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-gray-300" />
              <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">
                Impacto Financeiro (Secundario)
              </p>
            </div>
            <div className="px-6 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {monthlySavings > 0 && (
                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Economia mensal</p>
                    <p className="text-base font-bold text-gray-600">{brl(monthlySavings)}</p>
                  </div>
                )}
                {annualSavings > 0 && (
                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Economia anual</p>
                    <p className="text-base font-bold text-gray-600">{brl(annualSavings)}</p>
                  </div>
                )}
                {roiMonths && (
                  <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3">
                    <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Retorno do investimento</p>
                    <p className="text-base font-bold text-gray-600">
                      {fmt(roiMonths, 0)} <span className="text-xs font-medium text-gray-400">meses payback</span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* ── MONITORAMENTO IoT ── */}
        {monitoring.length > 0 && (
          <div className="bg-white rounded-xl border border-blue-100 shadow-sm overflow-hidden border-t-4 border-t-blue-500">
            <div className="px-6 py-4 bg-blue-50 border-b border-blue-100 flex items-center gap-3">
              <Wifi className="w-5 h-5 text-blue-600 shrink-0" />
              <div>
                <p className="text-xs font-bold text-blue-700 uppercase tracking-widest leading-none mb-0.5">
                  Monitoramento IoT em Tempo Real
                </p>
                <p className="text-xs text-blue-500">Sensores e dispositivos para rastrear emissões de CO₂ continuamente</p>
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
                          <span className="font-medium text-gray-500">Integração: </span>{rec.integrations}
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

        {/* ── PROBLEMAS E ALERTAS ── */}
        {(problems.length > 0 || level === "inefficient") && (
          <Card>
            <SectionLabel icon={AlertTriangle} label="Problemas e Alertas Detectados" />
            <div className="px-6 py-4 space-y-3">
              {level === "inefficient" && (
                <div className="flex items-start gap-3 rounded-lg bg-amber-50 border border-amber-200 p-4">
                  <BarChart2 className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-bold text-amber-800">Alto impacto de CO₂ no parque industrial</p>
                    <p className="text-xs text-amber-700 mt-0.5 leading-relaxed">
                      Este equipamento esta entre os de maior emissão de CO₂ e maior potencial de descarbonização da instalação.
                      Priorize as ações de redução de emissões para impacto imediato.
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

        {/* ── 6. DADOS TECNICOS (ultimo, menor destaque) ── */}
        <Card>
          <button
            onClick={() => setShowTech(!showTech)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-widest">
              <Factory className="w-3.5 h-3.5 text-gray-300" />
              Dados Técnicos e Consumo Energético
            </span>
            {showTech
              ? <ChevronUp className="w-4 h-4 text-gray-300" />
              : <ChevronDown className="w-4 h-4 text-gray-300" />}
          </button>
          {showTech && (
            <div className="border-t border-gray-100 px-6 pb-5 pt-3">
              {/* Consumo energético — horário, diário, mensal e total anual */}
              {monthlyKwh > 0 && (() => {
                const hourlyKwh  = analysis?.estimatedConsumptionHourlyKwh ?? null;
                const dailyKwh   = hourlyKwh && equipment.hoursPerDay ? hourlyKwh * equipment.hoursPerDay : null;
                const annualKwh  = monthlyKwh * 12;
                return (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                    {hourlyKwh && (
                      <div className="flex items-center gap-2.5 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2.5">
                        <Zap className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-gray-700">{fmt(hourlyKwh, 2)} <span className="font-normal text-gray-400">kWh/h</span></p>
                          <p className="text-xs text-gray-400">consumo horário</p>
                        </div>
                      </div>
                    )}
                    {dailyKwh && (
                      <div className="flex items-center gap-2.5 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5">
                        <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-gray-700">{fmt(dailyKwh, 1)} <span className="font-normal text-gray-400">kWh/dia</span></p>
                          <p className="text-xs text-gray-400">consumo diário</p>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center gap-2.5 rounded-lg bg-gray-50 border border-gray-100 px-3 py-2.5">
                      <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-gray-700">{fmt(monthlyKwh)} <span className="font-normal text-gray-400">kWh/mês</span></p>
                        <p className="text-xs text-gray-400">consumo mensal</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 rounded-lg bg-green-50 border border-green-200 px-3 py-2.5">
                      <BarChart2 className="w-3.5 h-3.5 text-[#00B140] shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-[#007A33]">{fmt(annualKwh)} <span className="font-normal text-gray-400">kWh/ano</span></p>
                        <p className="text-xs text-gray-400">consumo máximo total</p>
                      </div>
                    </div>
                  </div>
                );
              })()}
              {reductionPct > 0 && (
                <div className="flex items-center gap-2.5 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2.5 mb-4">
                  <TrendingDown className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <div>
                    <p className="text-xs font-bold text-gray-700">{fmt(reductionPct, 0)}% <span className="font-normal text-gray-400">de redução possível</span></p>
                    <p className="text-xs text-gray-400">potencial de descarbonização estimado</p>
                  </div>
                </div>
              )}
              {techRows.map(([label, value]) => (
                <div key={String(label)} className="flex gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-400 w-44 shrink-0 font-medium pt-0.5">{label}</span>
                  <span className="text-xs text-gray-600">{String(value)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* ── Botoes de ação ── */}
        <div className="flex flex-col sm:flex-row gap-3 pb-4">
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
