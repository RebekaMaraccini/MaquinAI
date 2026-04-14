import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useConfirmAnalysis } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle, ArrowRight, Loader2, AlertTriangle } from "lucide-react";

interface MachineSuggestion {
  title: string;
  description: string;
  confidence: "high" | "medium" | "low";
}

interface Analysis {
  id: number;
  equipmentId?: number;
  machineSuggestions: MachineSuggestion[];
  aiSummary?: string;
}

const confidenceLabel = {
  high: { label: "Alta confiança", color: "text-green-600 bg-green-50 border-green-200" },
  medium: { label: "Média confiança", color: "text-amber-600 bg-amber-50 border-amber-200" },
  low: { label: "Baixa confiança", color: "text-gray-500 bg-gray-50 border-gray-200" },
};

export default function Suggestions() {
  const [, navigate] = useLocation();
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const confirmAnalysis = useConfirmAnalysis();

  useEffect(() => {
    const stored = localStorage.getItem("a2es_analysis");
    if (!stored) { navigate("/scan"); return; }
    try { setAnalysis(JSON.parse(stored)); } catch { navigate("/scan"); }
  }, [navigate]);

  const handleConfirm = async () => {
    if (!analysis || selected === null) return;
    try {
      await confirmAnalysis.mutateAsync({ id: analysis.id, data: { selectedSuggestionIndex: selected } });
      const target = analysis.equipmentId ? `/equipment/${analysis.equipmentId}` : "/equipment";
      localStorage.removeItem("a2es_analysis");
      navigate(target);
    } catch {
      // Still navigate even on error
      navigate("/equipment");
    }
  };

  if (!analysis) return (
    <div className="flex justify-center items-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-[#00B140]" />
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6 px-4 md:px-6 py-6">
      <div>
        <h1 className="text-2xl font-bold text-[#333333]">Sugestões da IA</h1>
        <p className="text-gray-500 mt-1">Selecione o tipo de equipamento que mais se assemelha ao analisado</p>
      </div>

      {analysis.aiSummary && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-lg text-sm text-[#333333]">
          <p className="font-medium text-[#007A33] mb-1">Resumo da Análise</p>
          <p className="text-gray-700">{analysis.aiSummary}</p>
        </div>
      )}

      <div className="space-y-3">
        {analysis.machineSuggestions.map((suggestion, idx) => {
          const conf = confidenceLabel[suggestion.confidence] || confidenceLabel.low;
          return (
            <button
              key={idx}
              onClick={() => setSelected(idx)}
              className={`w-full text-left p-5 rounded-lg border-2 transition-all ${
                selected === idx
                  ? "border-[#00B140] bg-green-50 shadow-sm"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    {selected === idx && <CheckCircle className="w-5 h-5 text-[#00B140] shrink-0" />}
                    <h3 className="font-semibold text-[#333333]">{suggestion.title}</h3>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed">{suggestion.description}</p>
                </div>
                <span className={`text-xs font-medium px-2 py-1 rounded border shrink-0 ${conf.color}`}>
                  {conf.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {analysis.machineSuggestions.length === 0 && (
        <div className="flex flex-col items-center gap-3 py-12 text-gray-400">
          <AlertTriangle className="w-10 h-10" />
          <p className="text-sm">Nenhuma sugestão gerada. Tente com mais informações.</p>
          <Button variant="outline" onClick={() => navigate("/scan")}>Voltar para Análise</Button>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={() => navigate("/scan")} className="flex-1">
          Analisar Novamente
        </Button>
        <Button
          onClick={handleConfirm}
          disabled={selected === null || confirmAnalysis.isPending}
          className="flex-1 bg-[#00B140] hover:bg-[#007A33] text-white"
        >
          {confirmAnalysis.isPending ? (
            <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Confirmando...</>
          ) : (
            <>Confirmar Seleção <ArrowRight className="w-4 h-4 ml-2" /></>
          )}
        </Button>
      </div>
    </div>
  );
}
