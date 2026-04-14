import { useParams, useLocation } from "wouter";
import { useGetEquipment, useGetEquipmentAnalysis, useGenerateReport, useGetReport } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, ArrowLeft, FileText, MessageSquare, Factory, Zap, Leaf } from "lucide-react";

function DataRow({ label, value }: { label: string; value?: string | number | boolean | null }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex gap-2 py-2 border-b border-gray-100 last:border-0">
      <span className="text-xs text-gray-500 w-36 shrink-0 font-medium pt-0.5">{label}</span>
      <span className="text-sm text-[#333333]">{typeof value === "boolean" ? (value ? "Sim" : "Não") : String(value)}</span>
    </div>
  );
}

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

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button onClick={() => navigate("/equipment")} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors">
        <ArrowLeft className="w-4 h-4" /> Voltar para Acervo
      </button>

      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[#333333]">{equipment.name}</h1>
          <p className="text-gray-500 text-sm mt-1">{equipment.brand} {equipment.model}</p>
        </div>
        <EfficiencyBadge level={equipment.efficiencyLevel} />
      </div>

      {/* Energy stats */}
      {(equipment.estimatedPowerKw || equipment.estimatedConsumptionMonthlyKwh || equipment.estimatedCo2MonthlyKg) && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center shadow-sm">
            <Zap className="w-5 h-5 text-[#00B140] mx-auto mb-1" />
            <p className="text-xs text-gray-500">Potência</p>
            <p className="font-bold text-[#333333]">{equipment.estimatedPowerKw?.toFixed(1)} kW</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center shadow-sm">
            <Zap className="w-5 h-5 text-amber-500 mx-auto mb-1" />
            <p className="text-xs text-gray-500">Consumo Mensal</p>
            <p className="font-bold text-[#333333]">{equipment.estimatedConsumptionMonthlyKwh?.toLocaleString("pt-BR", { maximumFractionDigits: 0 })} kWh</p>
          </div>
          <div className="bg-white border border-gray-200 rounded-lg p-4 text-center shadow-sm">
            <Leaf className="w-5 h-5 text-green-500 mx-auto mb-1" />
            <p className="text-xs text-gray-500">CO₂ Mensal</p>
            <p className="font-bold text-[#333333]">{equipment.estimatedCo2MonthlyKg?.toFixed(1)} kg</p>
          </div>
        </div>
      )}

      {/* Equipment data */}
      <Card>
        <CardHeader><CardTitle className="text-base text-[#333333] flex items-center gap-2"><Factory className="w-4 h-4 text-[#00B140]" /> Dados do Equipamento</CardTitle></CardHeader>
        <CardContent>
          <DataRow label="Tipo" value={equipment.type} />
          <DataRow label="Marca" value={equipment.brand} />
          <DataRow label="Modelo" value={equipment.model} />
          <DataRow label="Ano de Fabricação" value={equipment.yearManufactured} />
          <DataRow label="Tensão" value={equipment.voltage} />
          <DataRow label="Corrente" value={equipment.current} />
          <DataRow label="Potência" value={equipment.power} />
          <DataRow label="Cor" value={equipment.color} />
          <DataRow label="Tamanho" value={equipment.size} />
          <DataRow label="Horas de Uso/Dia" value={equipment.hoursPerDay ? `${equipment.hoursPerDay}h` : null} />
          <DataRow label="Dias de Operação/Semana" value={equipment.daysPerWeek ? `${equipment.daysPerWeek} dias` : null} />
          <DataRow label="Setor" value={equipment.sector} />
          <DataRow label="Localização" value={equipment.location} />
          <DataRow label="Condição Aparente" value={equipment.apparentCondition} />
          <DataRow label="Ruído Anormal" value={equipment.noiseObserved} />
          <DataRow label="Aquecimento Excessivo" value={equipment.heatingObserved} />
          <DataRow label="Vibração Excessiva" value={equipment.vibrationObserved} />
          {equipment.operatorNotes && <DataRow label="Observações" value={equipment.operatorNotes} />}
        </CardContent>
      </Card>

      {/* Analysis summary */}
      {analysis && (
        <Card>
          <CardHeader><CardTitle className="text-base text-[#333333]">Resultado da Análise</CardTitle></CardHeader>
          <CardContent>
            {analysis.aiSummary && <p className="text-sm text-gray-700 leading-relaxed mb-4">{analysis.aiSummary}</p>}
            {analysis.identifiedType && <DataRow label="Tipo Identificado" value={analysis.identifiedType} />}
            {analysis.estimatedRoiMonths && <DataRow label="ROI Estimado" value={`${analysis.estimatedRoiMonths} meses`} />}
            {analysis.estimatedConsumptionReductionPct && (
              <DataRow label="Redução de Consumo" value={`${analysis.estimatedConsumptionReductionPct}%`} />
            )}
            <Button
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => navigate(`/results/${id}`)}
            >
              Ver Análise Completa
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          variant="outline"
          className="flex-1 gap-2"
          onClick={() => navigate(`/chat`)}
        >
          <MessageSquare className="w-4 h-4" /> Consultar IA Especialista
        </Button>
        <Button
          onClick={handleGenerateReport}
          disabled={generateReport.isPending}
          className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white gap-2"
        >
          {generateReport.isPending ? (
            <><Loader2 className="w-4 h-4 animate-spin" /> Gerando Relatório...</>
          ) : (
            <><FileText className="w-4 h-4" /> {existingReport ? "Regerar Relatório" : "Gerar Relatório"}</>
          )}
        </Button>
      </div>
    </div>
  );
}
