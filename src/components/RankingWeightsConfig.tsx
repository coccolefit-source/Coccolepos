import React, { useState, useEffect } from 'react';
import { RankingWeights, DEFAULT_RANKING_WEIGHTS } from '../types';
import { saveRankingWeightsToSupabase } from '../lib/supabaseClient';

interface RankingWeightsConfigProps {
  currentWeights: RankingWeights;
  onUpdateWeights: (weights: RankingWeights) => void;
  upsellRules?: any[];
  onUpdateUpsellRules?: (rules: any[]) => void;
}

export const RankingWeightsConfig: React.FC<RankingWeightsConfigProps> = ({
  currentWeights,
  onUpdateWeights,
}) => {
  const [weights, setWeights] = useState<RankingWeights>(currentWeights);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setWeights(currentWeights);
  }, [currentWeights]);

  const totalSum =
    (Number(weights.ventas_monto_pct) || 0) +
    (Number(weights.ventas_cantidad_pct) || 0) +
    (Number(weights.tareas_cumplimiento_pct) || 0) +
    (Number(weights.captura_clientes_pct) || 0) +
    (Number(weights.puntualidad_fichaje_pct) || 0) +
    (Number(weights.ventas_sugeridas_pct) || 0);

  const isValid100 = totalSum === 100;

  const handleChange = (key: keyof RankingWeights, value: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(value || 0)));
    setWeights((prev) => ({ ...prev, [key]: clamped }));
    setSaveSuccessMessage(null);
  };

  const handleReset = () => {
    setWeights(DEFAULT_RANKING_WEIGHTS);
    setSaveSuccessMessage(null);
  };

  const handleSaveWeights = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid100) return;

    setIsSaving(true);
    try {
      const success = await saveRankingWeightsToSupabase(weights);
      onUpdateWeights(weights);
      if (success) {
        setSaveSuccessMessage('Configuración de ponderación guardada exitosamente y ranking recalculado.');
      } else {
        setSaveSuccessMessage('Guardado en almacenamiento local y ranking recalculado.');
      }
      setTimeout(() => setSaveSuccessMessage(null), 4000);
    } catch (err) {
      console.error('Error guardando ponderación:', err);
      onUpdateWeights(weights);
    } finally {
      setIsSaving(false);
    }
  };

  const criteriaList: Array<{
    key: keyof RankingWeights;
    label: string;
    description: string;
  }> = [
    {
      key: 'ventas_monto_pct',
      label: 'Ventas Totales ($ Facturado)',
      description: 'Porcentaje de peso atribuido al volumen de dinero facturado por el colaborador.'
    },
    {
      key: 'ventas_cantidad_pct',
      label: 'Cantidad de Transacciones / Ventas',
      description: 'Porcentaje de peso atribuido al número de tickets y ventas completadas.'
    },
    {
      key: 'tareas_cumplimiento_pct',
      label: 'Cumplimiento de Checklist / Tareas Diarias',
      description: 'Porcentaje de peso atribuido al cumplimiento de las tareas operativas asignadas.'
    },
    {
      key: 'captura_clientes_pct',
      label: 'Captura / Registro de Clientes (Fidelización)',
      description: 'Porcentaje de peso atribuido a la vinculación de teléfonos o datos de clientes en las ventas POS.'
    },
    {
      key: 'ventas_sugeridas_pct',
      label: 'Efectividad en Ventas Sugeridas / Cross-selling',
      description: 'Porcentaje de peso atribuido a la colocación de adiciones o complementos sugeridos en la compra.'
    },
    {
      key: 'puntualidad_fichaje_pct',
      label: 'Puntualidad / Fichaje de Turno',
      description: 'Porcentaje de peso atribuido a los fichajes de entrada a tiempo en cada sesión de trabajo.'
    }
  ];

  return (
    <div className="w-full">
      <div className="w-full bg-white border border-slate-200 rounded-[8px] p-5 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Ponderación del ranking</h3>
          <span className={`text-xs font-medium ${isValid100 ? 'text-emerald-600' : 'text-red-600'}`}>
            {isValid100
              ? 'Suma total: 100%'
              : `Suma actual: ${totalSum}% (${100 - totalSum > 0 ? `faltan ${100 - totalSum}%` : `sobran ${totalSum - 100}%`})`}
          </span>
        </div>

        {saveSuccessMessage && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-[6px] text-xs font-medium text-emerald-800">
            {saveSuccessMessage}
          </div>
        )}

        <form onSubmit={handleSaveWeights} className="space-y-4">
          <div className="divide-y divide-slate-200">
            {criteriaList.map((item) => {
              const val = weights[item.key] || 0;
              return (
                <div
                  key={item.key}
                  className="py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-0.5 flex-1">
                    <span className="font-medium text-[13px] text-slate-900 block">
                      {item.label}
                    </span>
                    <p className="text-xs text-slate-500">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 w-full md:w-64 shrink-0">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={val}
                      onChange={(e) => handleChange(item.key, Number(e.target.value))}
                      className="flex-1 accent-[#4B9CD3] cursor-pointer"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={val}
                        onChange={(e) => handleChange(item.key, Number(e.target.value))}
                        className="w-16 text-center font-semibold text-xs px-2 py-1.5 border border-slate-200 rounded-[6px] focus:outline-hidden focus:border-[#4B9CD3] bg-white h-8 tabular-nums"
                      />
                      <span className="text-xs text-slate-500">%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row justify-between items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs rounded-[6px] transition-colors cursor-pointer text-center"
            >
              Restablecer valores
            </button>

            <button
              type="submit"
              disabled={!isValid100 || isSaving}
              className="w-full sm:w-auto px-5 py-2 bg-[#4B9CD3] hover:bg-[#3A82B4] disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-xs rounded-[6px] transition-colors cursor-pointer text-center"
            >
              {isSaving ? 'Guardando...' : 'Guardar ponderación'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
