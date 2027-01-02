/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Usuario, Fichaje, Tarea } from '../types';
import { UserCheck, CheckCircle, FileText } from 'lucide-react';
import { calcularHorasTurno, getLocalDateString } from '../lib/supabaseClient';
import { resolveSafeAvatar } from '../utils/avatar';
import { confirmDialog } from '../utils/feedback';

interface FichajesAsistenciaModuleProps {
  empleados: Usuario[];
  fichajes: Fichaje[];
  usuarios: Usuario[];
  tareas: Tarea[];
  onDeleteFichaje?: (id: string) => void;
  onPreviewPhoto?: (url: string | null) => void;
}

export default function FichajesAsistenciaModule({
  empleados,
  fichajes,
  usuarios,
  tareas,
  onDeleteFichaje,
  onPreviewPhoto
}: FichajesAsistenciaModuleProps) {
  const getEmpleadoNombre = (id: string) => {
    const u = usuarios.find(usr => usr.id === id);
    return u?.nombre || id;
  };

  return (
    <div className="space-y-5 w-full">
      {/* 1. Asistencia del turno de hoy */}
      <div className="bg-white border border-slate-200 rounded-[8px] p-5">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-3 mb-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Asistencia hoy</h3>
          <span className="text-xs text-slate-500">{getLocalDateString()}</span>
        </div>

        {empleados.length === 0 ? (
          <p className="text-center py-8 text-[14px] text-slate-500">No hay colaboradores registrados.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 gap-x-6 gap-y-4">
            {empleados.map(emp => {
              const fichaje = fichajes.find(f => {
                const fId = f.usuario_id || (f as any).empleado_id;
                const fNom = String((f as any).empleado_nombre || (f as any).usuario_nombre || '').toLowerCase().trim();
                const empNom = String(emp.nombre || '').toLowerCase().trim();
                return ((fId && fId === emp.id) || (fNom && fNom === empNom)) && String(f.fecha || '') === getLocalDateString();
              });
              return (
                <div key={emp.id} className="py-2 flex items-center gap-3 border-b border-slate-100">
                  <img
                    src={emp.foto_avatar}
                    alt={emp.nombre}
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 text-[13px] truncate">{emp.nombre}</p>
                    {fichaje ? (
                      (() => {
                        const dur = calcularHorasTurno(fichaje.hora_entrada, fichaje.hora_salida);
                        return (
                          <div className="space-y-0.5 mt-0.5 text-xs">
                            <div className="flex items-center gap-2">
                              <span className={fichaje.puntual ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                                {fichaje.puntual ? 'Puntual' : 'Retraso'}
                              </span>
                              <span className="text-slate-500">
                                Entrada: {fichaje.hora_entrada || '--:--'}{fichaje.hora_salida ? ` · Salida: ${fichaje.hora_salida}` : ''}
                              </span>
                            </div>
                            <p className="text-slate-500">
                              {fichaje.hora_salida ? `Turno: ${dur.textoCorto}` : `En curso: ${dur.textoCorto}`}
                            </p>
                          </div>
                        );
                      })()
                    ) : (
                      <p className="text-xs text-slate-400 mt-0.5">Sin ingreso registrado hoy</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. Historial de ingresos y salidas */}
      <div className="bg-white border border-slate-200 rounded-[8px] p-5">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 pb-3 mb-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Registro de ingresos y salidas</h3>
          <span className="text-xs text-slate-500">
            {fichajes.length} {fichajes.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        <div className="overflow-x-auto">
          {fichajes.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-slate-500">
              No hay registros de asistencia.
            </p>
          ) : (
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs font-medium">
                  <th className="py-2.5 px-3">Colaborador</th>
                  <th className="py-2.5 px-3">Fecha</th>
                  <th className="py-2.5 px-3">Ingreso</th>
                  <th className="py-2.5 px-3">Salida</th>
                  <th className="py-2.5 px-3">Duración</th>
                  <th className="py-2.5 px-3">Puntualidad</th>
                  <th className="py-2.5 px-3 text-right">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...fichajes]
                  .sort((a, b) => {
                    const fechaB = String(b?.fecha || '');
                    const fechaA = String(a?.fecha || '');
                    const dDiff = fechaB.localeCompare(fechaA);
                    if (dDiff !== 0) return dDiff;
                    return String(b?.hora_entrada || '').localeCompare(String(a?.hora_entrada || ''));
                  })
                  .map(f => {
                    const empName = (f as any).empleado_nombre || (f as any).usuario_nombre || 'Colaborador';
                    const emp = usuarios.find(u => u.id === f.usuario_id || u.id === (f as any).empleado_id) || {
                      id: f.usuario_id || (f as any).empleado_id || 'emp',
                      nombre: empName,
                      foto_avatar: resolveSafeAvatar(undefined, empName)
                    };
                    const dur = calcularHorasTurno(f.hora_entrada, f.hora_salida);
                    const raw = f.fecha ? String(f.fecha).trim() : '';
                    let fechaDisplay = raw;
                    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
                      const [yyyy, mm, dd] = raw.split('-');
                      fechaDisplay = `${dd}/${mm}/${yyyy}`;
                    } else if (raw.includes('T')) {
                      const datePart = raw.split('T')[0];
                      if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
                        const [yyyy, mm, dd] = datePart.split('-');
                        fechaDisplay = `${dd}/${mm}/${yyyy}`;
                      }
                    } else if (!raw) {
                      const [yyyy, mm, dd] = getLocalDateString().split('-');
                      fechaDisplay = `${dd}/${mm}/${yyyy}`;
                    }

                    return (
                      <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <img
                              src={resolveSafeAvatar(emp?.foto_avatar, emp?.nombre || empName)}
                              alt={emp?.nombre}
                              className="w-7 h-7 rounded-full object-cover border border-slate-200"
                              referrerPolicy="no-referrer"
                            />
                            <span className="font-medium text-slate-900">{emp?.nombre || 'Colaborador'}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 tabular-nums">{fechaDisplay}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900 tabular-nums">
                          {f.hora_entrada || 'Sin registrar'}
                        </td>
                        <td className="py-2.5 px-3 tabular-nums">
                          {f.hora_salida ? (
                            <span className="font-medium text-slate-900">{f.hora_salida}</span>
                          ) : (
                            <span className="text-slate-500">En turno</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          {f.hora_entrada ? (
                            <span className="text-slate-700 tabular-nums">{dur.textoCorto}</span>
                          ) : (
                            <span className="text-slate-400">--</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`font-medium ${f.puntual ? 'text-emerald-600' : 'text-red-600'}`}>
                            {f.puntual ? 'Puntual' : 'Retraso'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirmDialog({
                                title: 'Eliminar registro de asistencia',
                                message: '¿Desea eliminar este registro de asistencia?',
                                confirmLabel: 'Eliminar',
                                tone: 'danger'
                              });
                              if (ok) {
                                onDeleteFichaje?.(f.id);
                              }
                            }}
                            className="text-red-600 hover:underline text-xs font-medium cursor-pointer"
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 3. Evidencias fotográficas */}
      <div className="bg-white border border-slate-200 rounded-[8px] p-5">
        <div className="pb-3 mb-4 border-b border-slate-200">
          <h3 className="text-base font-semibold text-slate-900">Evidencias fotográficas</h3>
        </div>

        {tareas.filter(t => t.requiere_foto && t.estado === 'Completada').length === 0 ? (
          <p className="text-center py-10 text-[14px] text-slate-500">
            No hay evidencias fotográficas completadas hoy.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {tareas.filter(t => t.requiere_foto && t.estado === 'Completada').map(t => (
              <div key={t.id} className="border-b border-slate-200 pb-4 flex flex-col justify-between gap-3">
                <div className="relative h-40 bg-slate-50 rounded-[6px] overflow-hidden border border-slate-200 flex items-center justify-center">
                  {t.foto_url ? (
                    <button
                      type="button"
                      onClick={() => onPreviewPhoto?.(t.foto_url || null)}
                      className="w-full h-full cursor-pointer hover:opacity-90 transition-opacity focus:outline-hidden"
                      title="Ver en tamaño completo"
                    >
                      <img
                        src={t.foto_url}
                        alt={t.titulo}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                  ) : (
                    <p className="text-[14px] text-slate-500">Sin foto cargada</p>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{getEmpleadoNombre(t.asignado_a)} · {t.area}</span>
                    <span>{t.hora_fin || '--:--'}</span>
                  </div>
                  <h4 className="font-semibold text-slate-900 text-sm">{t.titulo}</h4>
                  {t.nota_evidencia && (
                    <p className="text-xs text-slate-600">{t.nota_evidencia}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
