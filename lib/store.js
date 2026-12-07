'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useStore = create(
  persist(
    (set, get) => ({
      user: null,
      tramites: [],
      theme: 'light',
      sessionChecked: false,
      async syncSession() {
        try { const r = await fetch('/api/session'); if (!r.ok) { set({ user: null, tramites: [], sessionChecked: true }); return; } const d = await r.json(); set({ user: d.user, tramites: d.tramites, sessionChecked: true }); }
        catch { set({ sessionChecked: true }); }
      },
      async login(email, password) {
        const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
        const d = await r.json();
        if (!r.ok) return { ok: false, error: d.error };
        set({ user: d.user, tramites: d.tramites, sessionChecked: true });
        return { ok: true };
      },
      async register(data) {
        const r = await fetch('/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const d = await r.json();
        if (!r.ok) return { ok: false, error: d.error };
        set({ user: d.user, tramites: d.tramites, sessionChecked: true });
        return { ok: true };
      },
      logout: async () => { await fetch('/api/logout', { method: 'POST' }); set({ user: null, tramites: [], sessionChecked: true }); },
      toggleTheme: () => set((s) => ({ theme: s.theme === 'dark' ? 'light' : 'dark' })),
      async addTramite(t) {
        const response = await fetch('/api/tramites', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ ...t, periodo:'2026-II' }) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo registrar la solicitud.');
        set((state) => ({ tramites: [result, ...state.tramites] })); return result.id;
      },
      async transition(id, estado, motivo) {
        const response = await fetch('/api/tramites', { method:'PATCH', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id,estado,motivo}) });
        const result = await response.json(); if (!response.ok) return { ok:false, error:result.error };
        set((state) => ({ tramites: state.tramites.map((item) => item.id === id ? result : item) })); return { ok:true };
      },
      async applyImport(rows, filename) {
        const response = await fetch('/api/tramites/import', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ rows, filename }) });
        const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo importar el archivo.');
        const refresh = await fetch('/api/tramites'); if (refresh.ok) set({ tramites: await refresh.json() }); return result.imported;
      },
      async importExecutions(file) {
        const form = new FormData(); form.append('file',file);
        const response = await fetch('/api/tramites/ejecucion',{method:'POST',body:form});
        const result = await response.json(); if (!response.ok) throw new Error(result.error || 'No se pudo cargar el archivo de ejecución.');
        const refresh = await fetch('/api/tramites'); if (refresh.ok) set({ tramites:await refresh.json() }); return result;
      },
    }),
    { name: 'fisi-store', partialize: (state) => ({ theme: state.theme }) }
  )
);

import { useEffect, useState } from 'react';
export function useReady() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const off = useStore.persist.onFinishHydration(() => setOk(true));
    if (useStore.persist.hasHydrated()) setOk(true);
    return off;
  }, []);
  return ok;
}
