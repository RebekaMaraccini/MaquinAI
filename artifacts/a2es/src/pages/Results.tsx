import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Zap, Leaf, AlertCircle, Wrench, TrendingDown, FileText, ChevronRight } from "lucide-react";

function EfficiencyBadge({ level }: { level?: string | null }) {
  if (!level) return null;
  const map = {
    inefficient: { label: "Ineficiente", className: "efficiency-badge-inefficient" },
    average: { label: "Eficiência Média", className: "efficiency-badge-average" },
    optimized: { label: "Otimizado", className: "efficiency-badge-optimized" },
  };
  const b = map[level as keyof typeof map];
  if (!b) return null;
  return <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${b.className}`}>{b.label}</span>;
}

function StatCard({ icon, label, value, unit, color }: { icon: React.ReactNode; label: string; value?: number | null; unit: string; color: string }) {
  return (
    <div className="bg-white rounded-lg p-5 border border-gray-200 shadow-sm">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-[#333333] mt-1">
        {value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—"}
        <span className="text-sm font-normal text-gray-400 ml-1">{unit}</span>
      </p>
    </div>
  );
}

interface RetrofitRec {
  category: string;
  item: string;
  description: string;
  priority: "high" | "medium" | "low";
  estimatedCostBrl?: number;
}

const priorityColors = {
  high: "bg-red-100 text-red-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-gray-100 text-gray-600",
};
const priorityLabels = { high: "Alta", medium: "Média", low: "Baixa" };

export default function Results() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = parseInt(params.id || "0");

  const { data: equipment, isLoading: loadingEq } = useGetEquipment(id, { query: { enabled: !!id } });
  const { data: analysis, isLoading: loadingAn } = useGetEquipmentAnalysis(id, { query: { enabled: !!id } });

  if (loadingEq || loadingAn) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#333333]">{equipment?.name || "Equipamento"}</h1>
          <p className="text-gray-500 text-sm mt-1">{equipment?.brand} {equipment?.model} · {equipment?.sector || "Sem setor"}</p>
        </div>
        <EfficiencyBadge level={equipment?.efficiencyLevel} />
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Zap className="w-5 h-5 text-[#007A33]" />}
          label="Potência Estimada"
          value={analysis?.estimatedPowerKw ?? equipment?.estimatedPowerKw}
          unit="kW"
          color="bg-green-50"
        />
        <StatCard
          icon={<Zap className="w-5 h-5 text-amber-600" />}
          label="Consumo Mensal"
          value={analysis?.estimatedConsumptionMonthlyKwh ?? equipment?.estimatedConsumptionMonthlyKwh}
          unit="kWh"
          color="bg-amber-50"
        />
        <StatCard
          icon={<Leaf className="w-5 h-5 text-green-600" />}
          label="CO₂ Mensal"
          value={analysis?.estimatedCo2MonthlyKg ?? equipment?.estimatedCo2MonthlyKg}
          unit="kg"
          color="bg-green-50"
        />
        <StatCard
          icon={<TrendingDown className="w-5 h-5 text-[#00B140]" />}
          label="Economia Potencial"
          value={analysis?.estimatedMonthlySavingsBrl}
          unit="R$/mês"
          color="bg-green-50"
        />
      </div>

      {/* AI Summary */}
      {analysis?.aiSummary && (
        <Card>
          <CardHeader><CardTitle className="text-base text-[#333333]">Resumo da IA</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-gray-700 leading-relaxed">{analysis.aiSummary}</p>
          </CardContent>
        </Card>
      )}

      {/* Problems */}
      {analysis && Array.isArray(analysis.problemsFound) && analysis.problemsFound.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#333333] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500" /> Problemas Identificados
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {(analysis.problemsFound as string[]).map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 mt-2 shrink-0" />
                  {p}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Retrofit Recommendations */}
      {analysis && Array.isArray(analysis.retrofitRecommendations) && analysis.retrofitRecommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#333333] flex items-center gap-2">
              <Wrench className="w-4 h-4 text-[#00B140]" /> Recomendações de Retrofit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(analysis.retrofitRecommendations as RetrofitRec[]).map((r, i) => (
                <div key={i} className="flex items-start justify-between gap-3 p-4 bg-gray-50 rounded-lg border border-gray-100">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-medium text-gray-500">{r.category}</span>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${priorityColors[r.priority] || priorityColors.low}`}>
                        {priorityLabels[r.priority] || r.priority}
                      </span>
                    </div>
                    <p className="font-semibold text-sm text-[#333333]">{r.item}</p>
                    <p className="text-xs text-gray-600 mt-0.5">{r.description}</p>
                  </div>
                  {r.estimatedCostBrl && (
                    <p className="text-sm font-semibold text-[#007A33] shrink-0">
                      R$ {r.estimatedCostBrl.toLocaleString("pt-BR")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Economy simulation */}
      {analysis && (analysis.estimatedRetrofitCostBrl || analysis.estimatedAnnualSavingsBrl) && (
        <Card className="border-[#00B140] bg-green-50">
          <CardHeader><CardTitle className="text-base text-[#007A33]">Simulacao de Economia</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Custo Retrofit", value: analysis.estimatedRetrofitCostBrl, prefix: "R$ " },
                { label: "Economia Mensal", value: analysis.estimatedMonthlySavingsBrl, prefix: "R$ " },
                { label: "Economia Anual", value: analysis.estimatedAnnualSavingsBrl, prefix: "R$ " },
                { label: "Retorno do Investimento", value: analysis.estimatedRoiMonths, suffix: " meses" },
              ].map(({ label, value, prefix, suffix }) => (
                <div key={label}>
                  <p className="text-xs text-[#007A33] font-medium">{label}</p>
                  <p className="text-xl font-bold text-[#333333] mt-1">
                    {prefix}{value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) : "—"}{suffix}
                  </p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <Button variant="outline" onClick={() => navigate("/equipment")} className="flex-1">
          Ver Acervo
        </Button>
        <Button
          onClick={() => navigate(`/reports/${id}`)}
          className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white flex items-center gap-2"
        >
          <FileText className="w-4 h-4" /> Gerar Relatório Técnico
        </Button>
      </div>
    </div>
  );
}
