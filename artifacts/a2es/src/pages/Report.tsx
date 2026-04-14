import { useParams, useLocation } from "wouter";
import { useGetReport, useGenerateReport, useGetEquipment } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, FileText, Printer, ArrowLeft, Building2, Leaf, Wrench, TrendingDown, DollarSign } from "lucide-react";

function ReportSection({ icon, title, content, className }: {
  icon: React.ReactNode; title: string; content?: string | null; className?: string
}) {
  if (!content) return null;
  return (
    <div className={`report-section ${className || ""}`}>
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded bg-green-50 border border-green-200 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <h3 className="font-semibold text-[#333333] text-sm">{title}</h3>
      </div>
      <div className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap pl-9">{content}</div>
    </div>
  );
}

export default function Report() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const equipmentId = parseInt(params.id || "0");

  const { data: report, isLoading: loadingR, refetch } = useGetReport(equipmentId, {
    query: { enabled: !!equipmentId, retry: false }
  });
  const { data: equipment } = useGetEquipment(equipmentId, { query: { enabled: !!equipmentId } });
  const generateReport = useGenerateReport();

  const handleGenerate = async () => {
    await generateReport.mutateAsync({ equipmentId });
    await refetch();
  };

  const handlePrint = () => window.print();

  if (loadingR) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3 no-print">
        <button onClick={() => navigate(`/equipment/${equipmentId}`)} className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#00B140] transition-colors">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </button>
        <div className="flex gap-2">
          {report && (
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
              <Printer className="w-4 h-4" /> Imprimir / Exportar PDF
            </Button>
          )}
          <Button
            onClick={handleGenerate}
            disabled={generateReport.isPending}
            size="sm"
            className="bg-[#00B140] hover:bg-[#007A33] text-white gap-2"
          >
            {generateReport.isPending ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Gerando...</>
            ) : (
              <><FileText className="w-4 h-4" /> {report ? "Regenerar" : "Gerar Relatório"}</>
            )}
          </Button>
        </div>
      </div>

      {!report && !generateReport.isPending && (
        <div className="flex flex-col items-center gap-6 py-16">
          <div className="w-20 h-20 rounded-full bg-green-50 border border-green-200 flex items-center justify-center">
            <FileText className="w-10 h-10 text-[#00B140]" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-[#333333]">Relatório Técnico e ESG</h2>
            <p className="text-gray-500 text-sm mt-2 max-w-md">
              Gere um relatório completo com análise técnica, impacto ambiental e justificativa para financiamento (BNDES e outros programas).
            </p>
          </div>
          <Button
            onClick={handleGenerate}
            className="bg-[#00B140] hover:bg-[#007A33] text-white gap-2 h-12 px-8"
          >
            <FileText className="w-5 h-5" /> Gerar Relatório com IA
          </Button>
        </div>
      )}

      {generateReport.isPending && (
        <div className="flex flex-col items-center gap-4 py-16">
          <Loader2 className="w-10 h-10 animate-spin text-[#00B140]" />
          <p className="text-gray-600 font-medium">Gerando relatório com IA...</p>
          <p className="text-sm text-gray-400">Isso pode levar alguns segundos</p>
        </div>
      )}

      {report && (
        <>
          {/* Report Header */}
          <div className="bg-[#007A33] text-white rounded-lg p-8 print-header">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                <Leaf className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold">A²ES — Relatório Técnico e ESG</h1>
                <p className="text-green-200 text-sm">AI for Energy &amp; Sustainability</p>
              </div>
            </div>
            <div className="border-t border-white/20 pt-4 mt-4">
              <h2 className="text-lg font-semibold">{equipment?.name}</h2>
              <p className="text-green-200 text-sm mt-1">
                {[equipment?.brand, equipment?.model, equipment?.type].filter(Boolean).join(" · ")}
              </p>
              <p className="text-green-200 text-xs mt-2">
                Relatório gerado em {new Date(report.generatedAt).toLocaleDateString("pt-BR", { dateStyle: "long" })}
              </p>
            </div>
          </div>

          {/* Metrics Summary */}
          {(report.estimatedCostsBrl || report.consumptionReductionPct || report.co2ReductionKgMonth || report.financialGainsBrl) && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: <DollarSign className="w-4 h-4 text-[#007A33]" />, label: "Custo Estimado Retrofit", value: report.estimatedCostsBrl, format: (v: number) => `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` },
                { icon: <TrendingDown className="w-4 h-4 text-green-600" />, label: "Redução de Consumo", value: report.consumptionReductionPct, format: (v: number) => `${v.toFixed(0)}%` },
                { icon: <Leaf className="w-4 h-4 text-green-600" />, label: "Redução CO₂", value: report.co2ReductionKgMonth, format: (v: number) => `${v.toFixed(1)} kg/mês` },
                { icon: <DollarSign className="w-4 h-4 text-[#007A33]" />, label: "Ganhos Financeiros/Ano", value: report.financialGainsBrl, format: (v: number) => `R$ ${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}` },
              ].filter(m => m.value != null).map(({ icon, label, value, format }) => (
                <div key={label} className="bg-white rounded-lg p-4 border border-gray-200 shadow-sm text-center">
                  <div className="flex justify-center mb-2">{icon}</div>
                  <p className="text-xs text-gray-500 font-medium">{label}</p>
                  <p className="font-bold text-[#333333] text-lg mt-1">{format(value!)}</p>
                </div>
              ))}
            </div>
          )}

          {/* Report Sections */}
          <Card>
            <CardContent className="pt-6 space-y-8 divide-y divide-gray-100">
              <ReportSection
                icon={<Building2 className="w-4 h-4 text-[#007A33]" />}
                title="1. Situação Atual do Equipamento"
                content={report.currentSituation}
              />
              <div className="pt-6">
                <ReportSection
                  icon={<FileText className="w-4 h-4 text-red-500" />}
                  title="2. Problemas Identificados"
                  content={report.problemsIdentified}
                />
              </div>
              <div className="pt-6">
                <ReportSection
                  icon={<TrendingDown className="w-4 h-4 text-[#007A33]" />}
                  title="3. Oportunidades de Melhoria"
                  content={report.improvementOpportunities}
                />
              </div>
              <div className="pt-6">
                <ReportSection
                  icon={<Wrench className="w-4 h-4 text-[#00B140]" />}
                  title="4. Soluções de Retrofit Recomendadas"
                  content={report.retrofitSolutions}
                />
              </div>
              {report.sustainableImpact && (
                <div className="pt-6">
                  <ReportSection
                    icon={<Leaf className="w-4 h-4 text-green-600" />}
                    title="5. Impacto Ambiental e Social"
                    content={report.sustainableImpact}
                  />
                </div>
              )}
              {report.technicalJustification && (
                <div className="pt-6">
                  <ReportSection
                    icon={<FileText className="w-4 h-4 text-[#007A33]" />}
                    title="6. Justificativa Técnica e Econômica"
                    content={report.technicalJustification}
                  />
                </div>
              )}
              {report.financingReadiness && (
                <div className="pt-6">
                  <ReportSection
                    icon={<Building2 className="w-4 h-4 text-blue-600" />}
                    title="7. Adequacao para Financiamento (BNDES e Outros)"
                    content={report.financingReadiness}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <div className="text-center text-xs text-gray-400 py-4 no-print">
            Relatório gerado automaticamente pela plataforma A²ES — AI for Energy &amp; Sustainability
          </div>
        </>
      )}
    </div>
  );
}
