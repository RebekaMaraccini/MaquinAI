import { useGetDashboardSummary, useGetEsgMetrics, useGetRetrofitPriorities } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line,
} from "recharts";

const GREEN_DARK  = "#005B2A";
const GREEN_MID   = "#00B140";
const GREEN_LIGHT = "#007A33";

function SectionHeader({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ backgroundColor: GREEN_DARK }} className="px-4 py-2">
      <p className="text-xs font-bold text-white uppercase tracking-widest">{children}</p>
    </div>
  );
}

function Panel({ header, children, className = "" }: { header: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-gray-200 overflow-hidden ${className}`}>
      <SectionHeader>{header}</SectionHeader>
      <div className="p-4">{children}</div>
    </div>
  );
}

function BigNumber({ value, unit, label, color = GREEN_DARK }: {
  value?: number | null; unit: string; label: string; color?: string;
}) {
  return (
    <div className="flex flex-col items-center text-center px-2 py-3">
      <p className="text-2xl md:text-3xl font-black tabular-nums leading-none" style={{ color }}>
        {value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 0 }) : "—"}
      </p>
      <p className="text-[10px] font-semibold mt-0.5" style={{ color }}>{unit}</p>
      <p className="text-[10px] text-gray-500 mt-1 leading-tight">{label}</p>
    </div>
  );
}

function DonutSVG({ data }: { data: { name: string; value: number; fill: string }[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return null;
  const size = 160; const cx = 80; const cy = 80; const R = 68; const ri = 42;
  let a = -Math.PI / 2;
  const slices = data.map((d) => {
    const da = (d.value / total) * 2 * Math.PI;
    const ea = a + da;
    const path = [
      `M ${cx + R * Math.cos(a)} ${cy + R * Math.sin(a)}`,
      `A ${R} ${R} 0 ${da > Math.PI ? 1 : 0} 1 ${cx + R * Math.cos(ea)} ${cy + R * Math.sin(ea)}`,
      `L ${cx + ri * Math.cos(ea)} ${cy + ri * Math.sin(ea)}`,
      `A ${ri} ${ri} 0 ${da > Math.PI ? 1 : 0} 0 ${cx + ri * Math.cos(a)} ${cy + ri * Math.sin(a)} Z`,
    ].join(" ");
    const ma = a + da / 2;
    const lx = cx + ((R + ri) / 2) * Math.cos(ma);
    const ly = cy + ((R + ri) / 2) * Math.sin(ma);
    const pct = Math.round((d.value / total) * 100);
    a = ea;
    return { ...d, path, lx, ly, pct };
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s, i) => (
        <g key={i}>
          <path d={s.path} fill={s.fill} />
          {s.pct >= 10 && (
            <text x={s.lx} y={s.ly} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="11" fontWeight="bold">
              {s.pct}%
            </text>
          )}
        </g>
      ))}
      <text x={cx} y={cy - 8} textAnchor="middle" dominantBaseline="central" fill={GREEN_DARK} fontSize="22" fontWeight="bold">{total}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" dominantBaseline="central" fill="#888" fontSize="9">equipamentos</text>
    </svg>
  );
}

function Legend({ items }: { items: { name: string; value: number; fill: string; pct: number }[] }) {
  return (
    <div className="space-y-1.5 mt-2">
      {items.map((it) => (
        <div key={it.name} className="flex items-center gap-2 text-xs">
          <span className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: it.fill }} />
          <span className="flex-1 text-gray-700">{it.name}</span>
          <span className="font-bold tabular-nums" style={{ color: it.fill }}>{it.pct}%</span>
          <span className="text-gray-400 w-6 text-right">{it.value}</span>
        </div>
      ))}
    </div>
  );
}

const EFFICIENCY_COLORS: Record<string, string> = {
  Ineficiente: "#C0392B",
  Media:       "#D97706",
  Otimizado:   "#059669",
};

export default function Dashboard() {
  const [, navigate] = useLocation();
  const { data: summary, isLoading: loadingS } = useGetDashboardSummary();
  const { data: esgMetrics, isLoading: loadingE } = useGetEsgMetrics();
  const { data: priorities, isLoading: loadingP } = useGetRetrofitPriorities();

  if (loadingS || loadingE || loadingP) return (
    <div className="bg-[#F5F5F5] min-h-screen flex justify-center items-center">
      <Loader2 className="w-8 h-8 animate-spin" style={{ color: GREEN_MID }} />
    </div>
  );

  const efficiencyData = summary ? [
    { name: "Ineficiente", value: summary.inefficientCount, fill: EFFICIENCY_COLORS.Ineficiente },
    { name: "Media",       value: summary.averageCount,     fill: EFFICIENCY_COLORS.Media       },
    { name: "Otimizado",   value: summary.optimizedCount,   fill: EFFICIENCY_COLORS.Otimizado   },
  ].filter(d => d.value > 0) : [];

  const total = efficiencyData.reduce((s, d) => s + d.value, 0);
  const legendItems = efficiencyData.map(d => ({ ...d, pct: total > 0 ? Math.round((d.value / total) * 100) : 0 }));

  const coTotalTon = summary ? ((summary.totalCo2MonthlyKg * 12) / 1000) : null;
  const coReductionTon = summary ? ((summary.totalCo2ReductionPotentialKg * 12) / 1000) : null;

  const conformanceData = summary ? [
    { name: "Ineficientes", value: summary.inefficientCount, fill: "#C0392B" },
    { name: "Em processo",  value: summary.averageCount,     fill: "#D97706" },
    { name: "Otimizados",   value: summary.optimizedCount,   fill: "#059669" },
  ].filter(d => d.value > 0) : [];

  return (
    <div className="bg-[#F5F5F5] min-h-screen">

      {/* ── Banner principal ── */}
      <div style={{ backgroundColor: GREEN_DARK }}>
        <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex-1">
              <p className="text-xs font-bold text-green-300 uppercase tracking-widest mb-2">
                MaquinAI — IA para Energia e Sustentabilidade
              </p>
              <h1 className="text-2xl md:text-3xl font-black text-white leading-tight">
                Inventario de Emissões de Gases de Efeito Estufa (GEE)
              </h1>
              <p className="text-green-200 text-xs mt-2 max-w-lg leading-relaxed">
                Diagnóstico em tempo real do parque industrial. Calculado automaticamente pela IA com base nos laudos
                técnicos e analises de eficiência energética dos equipamentos cadastrados.
              </p>
            </div>
            <div className="flex md:flex-col items-end gap-1 shrink-0">
              <p className="text-green-300 text-[10px] uppercase tracking-widest">Metodologia</p>
              <p className="text-white text-xs font-semibold">GHG Protocol · ISO 14064-1</p>
              <p className="text-green-400 text-[10px] mt-1">Atualizado em tempo real</p>
            </div>
          </div>

          {/* KPI strip inside banner */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: "Emissão anual estimada", value: coTotalTon, unit: "tCO₂/ano", highlight: true },
              { label: "Potencial de redução",   value: coReductionTon, unit: "tCO₂/ano reduz.", highlight: false },
              { label: "Consumo mensal",          value: summary?.totalConsumptionMonthlyKwh, unit: "kWh/mes", highlight: false },
              { label: "Economia identificada",   value: summary?.totalPotentialSavingsBrl,   unit: "R$/mes", highlight: false },
            ].map(({ label, value, unit, highlight }) => (
              <div key={label} className={`rounded px-3 py-3 ${highlight ? "bg-white/15" : "bg-white/8"}`}>
                <p className="text-[10px] text-green-300 uppercase tracking-wide leading-tight">{label}</p>
                <p className={`text-xl md:text-2xl font-black tabular-nums mt-0.5 ${highlight ? "text-white" : "text-green-100"}`}>
                  {value != null ? value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) : "—"}
                </p>
                <p className="text-[10px] text-green-300">{unit}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Conteudo ── */}
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-4">

        {/* Fila 1: Distribuicao + Emissões por Escopo */}
        <div className="grid md:grid-cols-3 gap-4">

          {/* Distribuicao de eficiência */}
          <Panel header="Distribuicao de Eficiência dos Ativos" className="md:col-span-1">
            {efficiencyData.length === 0 ? (
              <p className="text-sm text-gray-400 py-6 text-center">Nenhum dado disponivel</p>
            ) : (
              <div className="flex flex-col items-center">
                <DonutSVG data={efficiencyData} />
                <Legend items={legendItems} />
              </div>
            )}
          </Panel>

          {/* Status operacional (mini-cards + mini-donut) */}
          <Panel header="Status Operacional e Conformidade ESG" className="md:col-span-2">
            <div className="grid grid-cols-2 gap-3 mb-4">
              {summary && [
                { label: "Total de ativos",     value: summary.totalEquipment,       unit: "equipamentos",  color: GREEN_DARK },
                { label: "Analisados por IA",   value: summary.analyzedCount,        unit: "laudos gerados", color: GREEN_LIGHT },
                { label: "Retrofit pendente",   value: summary.pendingRetrofitCount, unit: "equipamentos",  color: "#B45309" },
                { label: "Ja otimizados",       value: summary.optimizedCount,       unit: "equipamentos",  color: "#059669" },
              ].map(({ label, value, unit, color }) => (
                <div key={label} className="border border-gray-200 rounded px-3 py-2.5">
                  <p className="text-[10px] text-gray-500 uppercase tracking-wide">{label}</p>
                  <p className="text-2xl font-black tabular-nums mt-0.5" style={{ color }}>{value}</p>
                  <p className="text-[10px] text-gray-400">{unit}</p>
                </div>
              ))}
            </div>

            {conformanceData.length > 0 && (() => {
              const confTotal = conformanceData.reduce((s, d) => s + d.value, 0);
              return (
                <div className="mt-2 pt-3 border-t border-gray-100">
                  <p className="text-[10px] text-gray-400 uppercase tracking-widest mb-2">Distribuicao por conformidade ESG</p>
                  {/* Stacked bar */}
                  <div className="flex h-6 rounded overflow-hidden w-full mb-2">
                    {conformanceData.map((d) => (
                      <div
                        key={d.name}
                        style={{ width: `${(d.value / confTotal) * 100}%`, backgroundColor: d.fill }}
                        className="flex items-center justify-center text-[9px] font-black text-white"
                      >
                        {Math.round((d.value / confTotal) * 100)}%
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-3 flex-wrap">
                    {conformanceData.map((d) => (
                      <div key={d.name} className="flex items-center gap-1.5 text-[10px]">
                        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.fill }} />
                        <span className="text-gray-500">{d.name}</span>
                        <span className="font-bold" style={{ color: d.fill }}>{d.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </Panel>
        </div>

        {/* Fila 2: CO2 tendencia + Consumo energético */}
        <div className="grid md:grid-cols-2 gap-4">
          <Panel header="Tendencia de CO₂ — Ultimos 6 Meses (kg/mes)">
            {!esgMetrics?.length ? (
              <p className="text-sm text-gray-400 py-6 text-center">Sem dados historicos</p>
            ) : (
              <>
                <div style={{ height: 200 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={esgMetrics} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                      <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v.toLocaleString("pt-BR")} />
                      <Tooltip
                        formatter={(val: number) => [`${val.toLocaleString("pt-BR")} kg`, "CO₂"]}
                        contentStyle={{ fontSize: 11 }}
                      />
                      <Line type="monotone" dataKey="co2Kg" stroke={GREEN_MID} strokeWidth={2.5}
                        dot={{ r: 3, fill: GREEN_MID }} name="CO₂ (kg)" />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-[10px] text-gray-400 mt-2 leading-tight">
                  Projecao retroativa com base no inventario atual. O mes mais recente coincide com o painel de Monitoramento.
                </p>
              </>
            )}
          </Panel>

          <Panel header="Consumo Energético Mensal (kWh)">
            {!esgMetrics?.length ? (
              <p className="text-sm text-gray-400 py-6 text-center">Sem dados</p>
            ) : (
              <div style={{ height: 218 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={esgMetrics} margin={{ top: 4, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} tickFormatter={v => v.toLocaleString("pt-BR")} />
                    <Tooltip
                      formatter={(val: number) => [`${val.toLocaleString("pt-BR")} kWh`, "Consumo"]}
                      contentStyle={{ fontSize: 11 }}
                    />
                    <Bar dataKey="consumptionKwh" fill={GREEN_MID} radius={[3, 3, 0, 0]} name="Consumo (kWh)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Panel>
        </div>

        {/* Fila 3: Prioridades de retrofit */}
        {priorities && priorities.length > 0 && (
          <Panel header="Indices de Prioridade para Retrofit e Descarbonização">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2 pr-4 text-gray-400 font-semibold uppercase tracking-wide">#</th>
                    <th className="text-left py-2 pr-4 text-gray-400 font-semibold uppercase tracking-wide">Equipamento</th>
                    <th className="text-left py-2 pr-4 text-gray-400 font-semibold uppercase tracking-wide">Status</th>
                    <th className="text-right py-2 pr-4 text-gray-400 font-semibold uppercase tracking-wide">CO₂ red./mes</th>
                    <th className="text-right py-2 text-gray-400 font-semibold uppercase tracking-wide">Economia R$/mes</th>
                  </tr>
                </thead>
                <tbody>
                  {priorities.map((p, i) => (
                    <tr
                      key={p.equipmentId}
                      onClick={() => navigate(`/equipment/${p.equipmentId}`)}
                      className="border-b border-gray-100 hover:bg-green-50 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 pr-4">
                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black text-white"
                          style={{ backgroundColor: i < 3 ? "#C0392B" : GREEN_LIGHT }}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-semibold text-gray-800 max-w-[180px] truncate">{p.name}</td>
                      <td className="py-2.5 pr-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                          p.efficiencyLevel === "inefficient"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-700"
                        }`}>
                          {p.efficiencyLevel === "inefficient" ? "Ineficiente" : "Efic. Media"}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 text-right font-bold" style={{ color: GREEN_LIGHT }}>
                        {p.co2ReductionKg.toFixed(1)} kg
                      </td>
                      <td className="py-2.5 text-right font-bold text-gray-800">
                        {p.estimatedSavingsBrl > 0
                          ? `R$ ${p.estimatedSavingsBrl.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        )}

        <p className="text-[10px] text-gray-400 text-center pb-2">
          MaquinAI — Plataforma de Descarbonização Industrial para PMEs Brasileiras · Dados calculados via IA com base nos laudos técnicos cadastrados
        </p>
      </div>
    </div>
  );
}
