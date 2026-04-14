import { useGetDashboardSummary, useGetEsgMetrics, useGetRetrofitPriorities } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Loader2, Factory, Leaf, Zap, TrendingDown, AlertTriangle, BarChart2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
} from "recharts";

function KPICard({ icon, label, value, unit, accent = false }: {
  icon: React.ReactNode; label: string; value?: number | null; unit: string; accent?: boolean;
}) {
  return (
    <div className={`bg-white rounded-xl border shadow-sm p-5 ${accent ? "border-[#00B140]/30" : "border-gray-100"}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${accent ? "bg-green-50" : "bg-gray-50"}`}>
        {icon}
      </div>
      <p className="text-xs text-gray-400 font-semibold uppercase tracking-wide mb-1">{label}</p>
      <p className="text-2xl font-black text-[#333333]">
        {value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) : "—"}
        <span className="text-xs font-normal text-gray-400 ml-1">{unit}</span>
      </p>
    </div>
  );
}

function SectionCard({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
        <span className="text-gray-400">{icon}</span>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
      </div>
      <div className="px-6 py-5">
        {children}
      </div>
    </div>
  );
}

function DonutChart({ data }: { data: { name: string; value: number; fill: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;

  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const R = 70;
  const r = 42;
  let startAngle = -Math.PI / 2;

  const slices = data.map((d) => {
    const angle = (d.value / total) * 2 * Math.PI;
    const endAngle = startAngle + angle;
    const x1 = cx + R * Math.cos(startAngle);
    const y1 = cy + R * Math.sin(startAngle);
    const x2 = cx + R * Math.cos(endAngle);
    const y2 = cy + R * Math.sin(endAngle);
    const ix1 = cx + r * Math.cos(endAngle);
    const iy1 = cy + r * Math.sin(endAngle);
    const ix2 = cx + r * Math.cos(startAngle);
    const iy2 = cy + r * Math.sin(startAngle);
    const large = angle > Math.PI ? 1 : 0;
    const path = `M ${x1} ${y1} A ${R} ${R} 0 ${large} 1 ${x2} ${y2} L ${ix1} ${iy1} A ${r} ${r} 0 ${large} 0 ${ix2} ${iy2} Z`;
    const midAngle = startAngle + angle / 2;
    const lx = cx + ((R + r) / 2) * Math.cos(midAngle);
    const ly = cy + ((R + r) / 2) * Math.sin(midAngle);
    const pct = Math.round((d.value / total) * 100);
    startAngle = endAngle;
    return { ...d, path, lx, ly, pct };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s, i) => (
        <g key={i}>
          <path d={s.path} fill={s.fill} />
          {s.pct >= 8 && (
            <text x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="12" fontWeight="bold">
              {s.pct}%
            </text>
          )}
        </g>
      ))}
      <text x={cx} y={cy - 8} textAnchor="middle" dominantBaseline="central" fill="#333" fontSize="22" fontWeight="bold">{total}</text>
      <text x={cx} y={cy + 14} textAnchor="middle" dominantBaseline="central" fill="#999" fontSize="10">equipamentos</text>
    </svg>
  );
}

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: summary, isLoading: loadingS } = useGetDashboardSummary();
  const { data: esgMetrics, isLoading: loadingE } = useGetEsgMetrics();
  const { data: priorities, isLoading: loadingP } = useGetRetrofitPriorities();

  const isLoading = loadingS || loadingE || loadingP;

  if (isLoading) return (
    <div className="bg-[#F5F5F5] min-h-screen flex justify-center items-center">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  const efficiencyData = summary ? [
    { name: "Ineficiente", value: summary.inefficientCount, fill: "#DC2626" },
    { name: "Media",       value: summary.averageCount,     fill: "#D97706" },
    { name: "Otimizado",   value: summary.optimizedCount,   fill: "#059669" },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="bg-[#F5F5F5] min-h-screen">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 space-y-6">

        {/* Header */}
        <div>
          <div className="flex items-center gap-2 mb-1">
            <BarChart2 className="w-4 h-4 text-[#00B140]" />
            <p className="text-xs font-bold text-[#007A33] uppercase tracking-widest">Relatorios & Indicadores</p>
          </div>
          <h1 className="text-2xl font-black text-gray-900">Dashboard ESG</h1>
          <p className="text-sm text-gray-500 mt-1">
            Visao geral de sustentabilidade, eficiencia energetica e prioridades de modernizacao
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KPICard
            icon={<Factory className="w-4 h-4 text-gray-500" />}
            label="Total Equipamentos"
            value={summary?.totalEquipment}
            unit="unid."
          />
          <KPICard
            icon={<Leaf className="w-4 h-4 text-[#00B140]" />}
            label="CO₂ Mensal Total"
            value={summary?.totalCo2MonthlyKg}
            unit="kg/mes"
            accent
          />
          <KPICard
            icon={<Zap className="w-4 h-4 text-amber-500" />}
            label="Consumo Mensal"
            value={summary?.totalConsumptionMonthlyKwh}
            unit="kWh"
          />
          <KPICard
            icon={<TrendingDown className="w-4 h-4 text-[#00B140]" />}
            label="Potencial de Economia"
            value={summary?.totalPotentialSavingsBrl}
            unit="R$/mes"
            accent
          />
        </div>

        {/* Status cards */}
        {summary && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Analisados",       value: summary.analyzedCount,       color: "bg-green-50 border-green-200", textColor: "text-[#007A33]" },
              { label: "Retrofit Pendente",value: summary.pendingRetrofitCount, color: "bg-amber-50 border-amber-200", textColor: "text-amber-700" },
              { label: "Ineficientes",     value: summary.inefficientCount,    color: "bg-red-50 border-red-200",     textColor: "text-red-700"   },
              { label: "Otimizados",       value: summary.optimizedCount,      color: "bg-green-50 border-green-200", textColor: "text-[#007A33]" },
            ].map(({ label, value, color, textColor }) => (
              <div key={label} className={`rounded-xl border p-4 text-center ${color}`}>
                <p className={`text-xs font-semibold uppercase tracking-wide ${textColor}`}>{label}</p>
                <p className="text-3xl font-black text-[#333333] mt-1">{value}</p>
              </div>
            ))}
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-5">
          {/* Distribuicao de eficiencia */}
          <SectionCard title="Distribuicao de Eficiencia" icon={<Factory className="w-4 h-4" />}>
            {efficiencyData.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-gray-200">
                <Factory className="w-10 h-10" />
                <p className="text-sm text-gray-400">Nenhum dado disponivel</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <DonutChart data={efficiencyData} />
                <div className="flex justify-center gap-5">
                  {efficiencyData.map((d) => (
                    <div key={d.name} className="flex items-center gap-1.5 text-xs text-gray-600">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: d.fill }} />
                      <span>{d.name}: <strong>{d.value}</strong></span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </SectionCard>

          {/* CO₂ historico */}
          <SectionCard title="Tendencia de CO₂ — Ultimos 6 Meses (kg/mes)" icon={<Leaf className="w-4 h-4" />}>
            {!esgMetrics?.length ? (
              <div className="flex flex-col items-center gap-2 py-8 text-gray-200">
                <Leaf className="w-10 h-10" />
                <p className="text-sm text-gray-400">Sem dados historicos</p>
              </div>
            ) : (
              <>
                <div style={{ width: "100%", height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={esgMetrics} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number) => [`${val.toLocaleString("pt-BR")} kg`, "CO₂"]} />
                      <Line type="monotone" dataKey="co2Kg" stroke="#00B140" strokeWidth={2.5} dot={{ r: 4, fill: "#00B140" }} name="CO₂ (kg)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Projecao retroativa baseada no inventario atual. O mes mais recente coincide com o total do painel de Monitoramento.
                </p>
              </>
            )}
          </SectionCard>
        </div>

        {/* Consumo Energetico */}
        {esgMetrics && esgMetrics.length > 0 && (
          <SectionCard title="Consumo Energetico Mensal (kWh)" icon={<Zap className="w-4 h-4" />}>
            <div style={{ width: "100%", height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={esgMetrics} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => v.toLocaleString("pt-BR")} />
                  <Tooltip formatter={(val: number) => [`${val.toLocaleString("pt-BR")} kWh`, "Consumo"]} />
                  <Bar dataKey="consumptionKwh" fill="#00B140" radius={[4, 4, 0, 0]} name="Consumo (kWh)" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </SectionCard>
        )}

        {/* Retrofit Priorities */}
        {priorities && priorities.length > 0 && (
          <SectionCard title="Prioridades de Retrofit" icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}>
            <div className="space-y-2">
              {priorities.map((p, i) => (
                <div
                  key={p.equipmentId}
                  onClick={() => navigate(`/equipment/${p.equipmentId}`)}
                  className="flex items-center gap-4 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors border border-gray-100"
                >
                  <div className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-xs font-black text-gray-600 shrink-0">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-[#333333] truncate">{p.name}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                      p.efficiencyLevel === "inefficient"
                        ? "bg-red-50 text-red-700"
                        : "bg-amber-50 text-amber-700"
                    }`}>
                      {p.efficiencyLevel === "inefficient" ? "Ineficiente" : "Efic. Media"}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    {p.estimatedSavingsBrl > 0 && (
                      <p className="text-sm font-bold text-[#007A33]">
                        R$ {p.estimatedSavingsBrl.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}/mes
                      </p>
                    )}
                    <p className="text-xs text-gray-400">{p.co2ReductionKg.toFixed(1)} kg CO₂/mes red.</p>
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>
        )}
      </div>
    </div>
  );
}
