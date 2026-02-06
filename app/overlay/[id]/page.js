'use client'
import { useEffect, useState, use } from 'react'
import { supabase } from '@/lib/supabase'

export default function Overlay({ params }) {
  const { id } = use(params)
  const [game, setGame] = useState(null)

  useEffect(() => {
    if (!id) return

    const init = async () => {
      let { data } = await supabase.from('marcador').select('*').eq('slug', id).single()
      if (data) setGame(data)
    }
    init()

    const channel = supabase.channel(`live-${id}`)
      .on('postgres_changes', { 
        event: 'UPDATE', 
        schema: 'public', 
        table: 'marcador',
        filter: `slug=eq.${id}` 
      }, 
      payload => setGame(payload.new))
      .subscribe()

    return () => supabase.removeChannel(channel)
  }, [id])

  if (!game) return null

  const FoulBars = ({ count, color }) => (
    <div className="flex gap-1 mt-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className={`h-1.5 w-6 rounded-full transition-all duration-500 ${i <= count ? (count >= 5 ? 'bg-red-500' : 'bg-orange-400') : 'bg-white/20'}`} />
      ))}
    </div>
  )
  const formatPeriod = (p) => {
    if (p <= 4) return p;
    return `E${p - 4}`; // Si p es 5, muestra E1. Si es 6, muestra E2.
  };
  return (
    <div className="w-full h-screen flex justify-center items-start pt-10 bg-transparent text-white font-sans">
      <div 
        className="flex items-center bg-black/90 backdrop-blur-md rounded-xl shadow-2xl overflow-hidden h-24 border-b-4 transition-all duration-700"
        style={{ borderColor: game.possession === 'home' ? game.home_color : game.away_color }}
      >
        
        {/* LADO LOCAL */}
        <div className="flex items-center px-8 gap-5 border-r border-white/10 h-full">
          {game.home_logo && <img src={game.home_logo} className="w-14 h-14 object-contain" />}
          <div className="flex flex-col">
            <span className="text-2xl font-black uppercase tracking-tighter leading-none italic">{game.home_name}</span>
            <FoulBars count={game.home_fouls} />
          </div>
          <span className="text-6xl font-mono font-bold ml-4" style={{ color: game.home_color }}>{game.home_score}</span>
        </div>

        {/* CENTRO: PERIODO Y FLECHA */}
        <div className="px-6 flex flex-col items-center justify-center bg-white/5 h-full min-w-[100px]">
            <span className="text-[10px] text-gray-500 uppercase font-black tracking-widest">{game.period > 4 ? 'Extra' : 'Cuarto'}</span>
            <span className="text-3xl font-black">{formatPeriod(game.period)}</span>
            <div className="mt-1 h-4 flex items-center">
              {game.possession === 'home' ? (
                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-r-[15px] border-r-orange-500" />
              ) : (
                <div className="w-0 h-0 border-t-[8px] border-t-transparent border-b-[8px] border-b-transparent border-l-[15px] border-l-orange-500" />
              )}
            </div>
        </div>

        {/* LADO VISITANTE */}
        <div className="flex items-center px-8 gap-5 border-l border-white/10 h-full text-right">
          <span className="text-6xl font-mono font-bold mr-4" style={{ color: game.away_color }}>{game.away_score}</span>
          <div className="flex flex-col items-end">
            <span className="text-2xl font-black uppercase tracking-tighter leading-none italic">{game.away_name}</span>
            <FoulBars count={game.away_fouls} />
          </div>
          {game.away_logo && <img src={game.away_logo} className="w-14 h-14 object-contain" />}
        </div>

      </div>
    </div>
  )
}