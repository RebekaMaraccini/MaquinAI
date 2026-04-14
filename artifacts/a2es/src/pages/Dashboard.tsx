import { useGetDashboardSummary, useGetEsgMetrics, useGetRetrofitPriorities } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Loader2, Factory, Leaf, Zap, TrendingDown, AlertTriangle, Award } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from "recharts";

const COLORS_PIE = ["#DC2626", "#D97706", "#059669"];

function KPICard({ icon, label, value, unit, color }: {
  icon: React.ReactNode; label: string; value?: number | null; unit: string; color: string
}) {
  return (
    <div className="bg-white rounded-lg p-5 border border-gray-200 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>{icon}</div>
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-[#333333] mt-1">
        {value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) : "—"}
        <span className="text-sm font-normal text-gray-400 ml-1">{unit}</span>
      </p>
    </div>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: summary, isLoading: loadingS } = useGetDashboardSummary();
  const { data: esgMetrics, isLoading: loadingE } = useGetEsgMetrics();
  const { data: priorities, isLoading: loadingP } = useGetRetrofitPriorities();

  const isLoading = loadingS || loadingE || loadingP;

  if (isLoading) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  const efficiencyData = summary ? [
    { name: "Ineficiente", value: summary.inefficientCount, fill: "#DC2626" },
    { name: "Média", value: summary.averageCount, fill: "#D97706" },
    { name: "Otimizado", value: summary.optimizedCount, fill: "#059669" },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#333333]">Dashboard ESG</h1>
        <p className="text-gray-500 mt-1 text-sm">Visão geral dos indicadores de sustentabilidade e eficiência</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard icon={<Factory className="w-5 h-5 text-gray-600" />} label="Total Equipamentos" value={summary?.totalEquipment} unit="unid." color="bg-gray-50" />
        <KPICard icon={<Leaf className="w-5 h-5 text-green-600" />} label="CO₂ Mensal Total" value={summary?.totalCo2MonthlyKg} unit="kg/mês" color="bg-green-50" />
        <KPICard icon={<Zap className="w-5 h-5 text-amber-600" />} label="Consumo Mensal" value={summary?.totalConsumptionMonthlyKwh} unit="kWh" color="bg-amber-50" />
        <KPICard icon={<TrendingDown className="w-5 h-5 text-[#00B140]" />} label="Potencial de Economia" value={summary?.totalPotentialSavingsBrl} unit="R$/mês" color="bg-green-50" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Efficiency Distribution Pie */}
        <Card>
          <CardHeader><CardTitle className="text-base text-[#333333]">Distribuição de Eficiência</CardTitle></CardHeader>
          <CardContent>
            {efficiencyData.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-gray-300">
                <Factory className="w-10 h-10" />
                <p className="text-sm">Nenhum dado disponível</p>
              </div>
            ) : (
              <div className="flex items-center gap-6">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie data={efficiencyData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value">
                      {efficiencyData.map((entry, index) => (
                        <Cell key={index} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(val: number) => [`${val} equipamentos`]} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2 shrink-0">
                  {efficiencyData.map((d) => (
                    <div key={d.name} className="flex items-center gap-2 text-xs">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: d.fill }} />
                      <span className="text-gray-600">{d.name}: <strong>{d.value}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ESG Metrics Line Chart */}
        <Card>
          <CardHeader><CardTitle className="text-base text-[#333333]">Histórico CO₂ (kg/mês)</CardTitle></CardHeader>
          <CardContent>
            {!esgMetrics?.length ? (
              <div className="flex flex-col items-center gap-2 py-8 text-gray-300">
                <Leaf className="w-10 h-10" />
                <p className="text-sm">Sem dados históricos</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={esgMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="co2Kg" stroke="#00B140" strokeWidth={2} dot={false} name="CO₂ (kg)" />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Consumo bar chart */}
      {esgMetrics && esgMetrics.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base text-[#333333]">Consumo Energético (kWh/mês)</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={esgMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="consumptionKwh" fill="#00B140" radius={[3, 3, 0, 0]} name="Consumo (kWh)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Retrofit Priorities */}
      {priorities && priorities.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-[#333333] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Prioridades de Retrofit
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {priorities.map((p, i) => (
                <div
                  key={p.equipmentId}
                  onClick={() => navigate(`/equipment/${p.equipmentId}`)}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors border border-gray-100"
                >
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600 shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-[#333333] truncate">{p.name}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded ${
                        p.efficiencyLevel === "inefficient" ? "efficiency-badge-inefficient" : "efficiency-badge-average"
                      }`}>
                        {p.efficiencyLevel === "inefficient" ? "Ineficiente" : "Média"}
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-semibold text-[#007A33]">R$ {p.estimatedSavingsBrl.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}/mês</p>
                    <p className="text-xs text-gray-400">{p.co2ReductionKg.toFixed(1)} kg CO₂ red.</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary stats */}
      {summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-xs text-[#007A33] font-medium">Equipamentos Analisados</p>
            <p className="text-2xl font-bold text-[#333333] mt-1">{summary.analyzedCount}</p>
          </div>
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
            <p className="text-xs text-amber-700 font-medium">Retrofit Pendente</p>
            <p className="text-2xl font-bold text-[#333333] mt-1">{summary.pendingRetrofitCount}</p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-xs text-red-700 font-medium">Ineficientes</p>
            <p className="text-2xl font-bold text-[#333333] mt-1">{summary.inefficientCount}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-xs text-[#007A33] font-medium">Otimizados</p>
            <p className="text-2xl font-bold text-[#333333] mt-1">{summary.optimizedCount}</p>
          </div>
        </div>
      )}
    </div>
  );
}
