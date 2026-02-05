'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'

export default function Lobby() {
  const [slug, setSlug] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const router = useRouter()

  const crearOEntrar = async () => {
    if (!slug) return alert("Escribe un nombre para el partido")
    
    setIsCreating(true)
    const cleanSlug = slug.toLowerCase().trim().replace(/\s+/g, '-')

    try {
      // 1. Intentamos ver si ya existe
      const { data: existente } = await supabase
        .from('marcador')
        .select('slug')
        .eq('slug', cleanSlug)
        .maybeSingle()

      if (!existente) {
        // 2. Si no existe, lo creamos
        const { error: insertError } = await supabase
          .from('marcador')
          .insert([{ 
            slug: cleanSlug, 
            home_name: 'LOCAL', 
            away_name: 'VISITANTE',
            home_score: 0,
            away_score: 0,
            home_fouls: 0,
            away_fouls: 0,
            period: 1,
            possession: 'home',
            home_color: '#3b82f6',
            away_color: '#ef4444'
          }])

        if (insertError) throw insertError
      }

      // 3. Redirigimos al admin de ese partido
      router.push(`/admin/${cleanSlug}`)
      
    } catch (error) {
      console.error("Error completo:", error)
      alert("Error al crear el partido: " + error.message)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 font-sans">
      <div className="bg-slate-900 p-10 rounded-[2.5rem] border border-slate-800 shadow-2xl w-full max-w-md text-center">
        <div className="mb-6">
            <span className="bg-orange-500/10 text-orange-500 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">OBS Scoreboard</span>
            <h1 className="text-4xl font-black mt-2">BASKET <span className="text-slate-500">PRO</span></h1>
        </div>

        <div className="space-y-4 text-left">
          <div>
            <label className="text-[10px] font-bold text-slate-500 uppercase ml-2 mb-1 block">Identificador del Partido</label>
            <input 
              placeholder="ej: final-torneo-2026" 
              className="w-full bg-slate-800 p-4 rounded-2xl outline-none border-2 border-transparent focus:border-orange-500 transition-all text-lg font-mono"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && crearOEntrar()}
            />
          </div>

          <button 
            onClick={crearOEntrar}
            disabled={isCreating}
            className={`w-full py-4 rounded-2xl font-black text-lg transition-all shadow-lg ${
                isCreating 
                ? 'bg-slate-700 cursor-not-allowed' 
                : 'bg-orange-600 hover:bg-orange-500 active:scale-95 shadow-orange-900/20'
            }`}
          >
            {isCreating ? 'CONECTANDO...' : 'ENTRAR AL PANEL'}
          </button>
        </div>

        <p className="mt-6 text-slate-500 text-xs">
          Si el partido ya existe, entrarás al panel de control.<br/> 
          Si no existe, se creará uno nuevo automáticamente.
        </p>
      </div>
    </div>
  )
}