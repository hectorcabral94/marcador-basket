'use client'
import { useState, useEffect, use } from 'react'
import { supabase } from '@/lib/supabase'

export default function AdminPanel({ params }) {
  const { id } = use(params)
  const [game, setGame] = useState(null)
  const [copied, setCopied] = useState(false)
// ESTADOS LOCALES PARA LOS NOMBRES
  const [localHome, setLocalHome] = useState('')
  const [localAway, setLocalAway] = useState('')
  useEffect(() => {
    if (!id) return
    const fetchGame = async () => {
      const { data } = await supabase.from('marcador').select('*').eq('slug', id).maybeSingle()
      if (data) {
        setGame(data)
        setLocalHome(data.home_name)
        setLocalAway(data.away_name)
      }
    }
    fetchGame()

    const channel = supabase.channel(`admin-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'marcador', filter: `slug=eq.${id}` }, 
      payload => setGame(payload.new)).subscribe()

    return () => supabase.removeChannel(channel)
  }, [id])

  const update = async (fields) => {
    const { data } = await supabase.from('marcador').update(fields).eq('slug', id).select().single()
    if (data) setGame(data)
  }

  const copyOverlay = () => {
    const url = `${window.location.origin}/overlay/${id}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  const formatPeriod = (p) => {
    if (p <= 4) return `Q${p}`;
    return `E${p - 4}`; // Si p es 5, muestra E1. Si es 6, muestra E2.
  };

  if (!game) return <div className="p-10 text-white text-center">Conectando...</div>

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 font-sans max-w-4xl mx-auto pb-10">
      {/* HEADER & TOOLS */}
      <header className="mb-6 bg-slate-900 p-6 rounded-[2rem] border border-slate-800 shadow-xl flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h1 className="text-orange-500 font-black text-2xl uppercase tracking-tighter">Cancha: {id}</h1>
          <button onClick={() => window.open(`/overlay/${id}`, '_blank')} className="text-[10px] text-slate-500 underline uppercase tracking-widest">Abrir Vista Previa ↗</button>
        </div>
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button onClick={copyOverlay} className={`px-6 py-2 rounded-lg font-bold text-xs uppercase transition-all ${copied ? 'bg-green-600' : 'bg-slate-800'}`}>
            {copied ? '¡URL COPIADA!' : 'COPIAR URL PARA OBS'}
          </button>
        </div>
        <div className="flex items-center gap-4 bg-slate-800 p-2 rounded-xl">
           <button onClick={() => update({ period: Math.max(1, game.period - 1) })} className="w-8 h-8 bg-slate-700 rounded">-</button>
           <span className="font-bold">{formatPeriod(game.period)}</span>
           <button onClick={() => update({ period: game.period + 1 })} className="w-8 h-8 bg-slate-700 rounded">+</button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {['home', 'away'].map((type) => (
          <div key={type} className="bg-slate-900 rounded-3xl p-6 border-b-8 shadow-2xl transition-all" style={{ borderColor: game[`${type}_color`] }}>
            <input 
              value={type == 'home' ? localHome : localAway}
              onChange={(e) => type == 'home' ? setLocalHome(e.target.value) : setLocalAway(e.target.value)}
              onBlur={() => update({ [`${type}_name`]: type == 'home' ? localHome : localAway })}
              className="bg-slate-800 w-full p-3 rounded-xl font-black text-center text-xl outline-none mb-2"
            />
            <input 
              value={game[`${type}_logo`]} 
              onChange={(e) => update({ [`${type}_logo`]: e.target.value })}
              className="bg-slate-950/50 w-full p-2 rounded-lg text-[10px] font-mono mb-4 outline-none"
              placeholder="URL Logo"
            />
            <div className="flex items-center justify-between mb-4 px-2">
               <span className="text-[10px] font-bold text-slate-500 uppercase">Color Puntos</span>
               <input type="color" value={game[`${type}_color`]} onChange={(e) => update({ [`${type}_color`]: e.target.value })} className="bg-transparent w-10 h-6 cursor-pointer" />
            </div>
            <div className="flex flex-col items-center">
              <span className="text-8xl font-black font-mono mb-4 tabular-nums" style={{ color: game[`${type}_color`] }}>{game[`${type}_score`]}</span>
              <div className="grid grid-cols-3 gap-3 w-full">
                {[1, 2, 3].map(n => <button key={n} onClick={() => update({ [`${type}_score`]: game[`${type}_score`] + n })} className="bg-slate-800 h-16 rounded-2xl text-2xl font-bold">+{n}</button>)}
              </div>
              <button onClick={() => update({ [`${type}_score`]: Math.max(0, game[`${type}_score`] - 1) })} className="w-full mt-2 py-2 text-red-500 font-bold bg-red-500/10 rounded-xl text-xs uppercase italic">Corregir -1</button>
            </div>
            <div className="mt-8 pt-6 border-t border-slate-800 flex items-center justify-between">
              <button onClick={() => update({ [`${type}_fouls`]: Math.max(0, game[`${type}_fouls`] - 1) })} className="w-10 h-10 bg-slate-800 rounded-full">-</button>
              <div className="text-center"><p className="text-[10px] text-slate-500 font-bold uppercase">Faltas</p><p className="text-3xl font-black">{game[`${type}_fouls`]}</p></div>
              <button onClick={() => update({ [`${type}_fouls`]: game[`${type}_fouls`] + 1 })} className="bg-orange-600 px-6 h-10 rounded-xl font-bold uppercase text-xs">Falta +</button>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-8 flex gap-4">
        <button onClick={() => update({ possession: 'home' })} className={`flex-1 py-4 rounded-2xl font-black border-2 transition-all ${game.possession === 'home' ? 'bg-orange-600 border-orange-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>POSESIÓN LOCAL (←)</button>
        <button onClick={() => update({ possession: 'away' })} className={`flex-1 py-4 rounded-2xl font-black border-2 transition-all ${game.possession === 'away' ? 'bg-orange-600 border-orange-400' : 'bg-slate-900 border-slate-800 text-slate-500'}`}>POSESIÓN VISITANTE (→)</button>
      </div>
    </div>
  )
}