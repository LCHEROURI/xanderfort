import React, { useEffect, useState } from 'react';
import { useGameStore } from '../state/useGameStore';
import { ArrowLeft, Sparkles, Check, ShoppingBag } from 'lucide-react';
import { RARITY_MULTIPLIERS } from '../data/gameData';

export default function CosmeticsScreen() {
  const { cosmetics, loadUserData, buyCosmetic, equipCosmetic, setScreen } = useGameStore();
  const [activeCategory, setActiveCategory] = useState<'all' | 'outfit' | 'glider' | 'wrap'>('all');

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const filteredCosmetics = cosmetics.filter(item => {
    if (activeCategory === 'all') return true;
    return item.type === activeCategory;
  });

  const handleAction = (item: typeof cosmetics[0]) => {
    if (item.unlocked) {
      equipCosmetic(item.id);
    } else {
      buyCosmetic(item.id);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-between relative overflow-hidden select-none font-sans">
      {/* Background Graphic Elements - Editorial Wireframe Circles */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] border border-[#F5F5F5] rounded-full"></div>
        <div className="absolute top-[10%] right-[10%] w-[600px] h-[600px] border border-[#F5F5F5] rounded-full"></div>
      </div>

      {/* Header */}
      <header className="z-10 px-12 py-8 flex justify-between items-center border-b border-white border-opacity-10 backdrop-blur-md bg-black/20">
        <button 
          id="btn-back-from-cosmetics"
          onClick={() => setScreen('lobby')}
          className="flex items-center gap-2 px-5 py-2.5 border border-white/20 hover:bg-white hover:text-black transition text-xs tracking-widest uppercase font-serif font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Lobby
        </button>

        <div className="text-right">
          <h1 className="text-xl font-black italic uppercase font-serif tracking-tighter text-white">ARENA LOCKER</h1>
          <p className="text-[10px] font-mono tracking-widest text-white/40">COSMETIC ACCESSORIES SHOP</p>
        </div>
      </header>

      {/* Main Container */}
      <main className="z-10 flex-1 max-w-7xl w-full mx-auto px-12 py-12">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-12">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 bg-white/5 border border-white/10 flex items-center justify-center text-white">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-1 uppercase">Locker & Customizations</h2>
              <h1 className="text-3xl font-black uppercase tracking-tight text-white leading-tight">CUSTOM COSMETICS</h1>
              <p className="text-xs text-white/50 mt-1">Unlock weapon skins, dropship gliders, and combat gear using simulated token credits.</p>
            </div>
          </div>

          {/* Category Tabs */}
          <div className="flex border border-white/10 bg-white/[0.02]">
            {(['all', 'outfit', 'glider', 'wrap'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-6 py-3 text-xs font-bold uppercase tracking-wider transition cursor-pointer font-mono border-r border-white/10 last:border-r-0 ${
                  activeCategory === cat 
                    ? 'bg-white text-black' 
                    : 'text-white/50 hover:text-white hover:bg-white/5'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Cosmetics Deck Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
          {filteredCosmetics.map((item) => {
            const mult = RARITY_MULTIPLIERS[item.rarity];
            
            return (
              <div 
                key={item.id}
                className="group relative border border-white/10 bg-white/[0.02] flex flex-col justify-between h-80 hover:border-white/30 transition duration-300"
              >
                {/* Rarity color top bar indicator */}
                <div className="h-1 w-full" style={{ backgroundColor: mult.color }} />

                {/* Body */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    {/* Item Type & Rarity tag */}
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-[9px] font-mono tracking-widest uppercase text-white/40">
                        {item.type}
                      </span>
                      <span 
                        className="text-[9px] font-mono px-2 py-0.5 font-bold uppercase tracking-wider border"
                        style={{ borderColor: mult.color + '40', color: mult.color, backgroundColor: mult.color + '10' }}
                      >
                        {mult.label}
                      </span>
                    </div>

                    {/* Cosmetic Item Name */}
                    <h3 className="text-xl font-black italic font-serif text-white leading-tight group-hover:text-white/80 transition">
                      {item.name}
                    </h3>
                    <p className="text-[11px] text-white/50 mt-2 leading-relaxed">
                      {item.type === 'outfit' 
                        ? 'Exquisite pilot armor suit.' 
                        : item.type === 'glider' 
                          ? 'Sleek visual drop chute.' 
                          : 'Original weapon paint decal.'}
                    </p>
                  </div>

                  {/* Actions & Price */}
                  <div className="mt-6">
                    {item.equipped ? (
                      <div className="w-full py-3 bg-white/[0.05] border border-white/20 text-white text-xs font-bold tracking-widest uppercase font-mono flex items-center justify-center gap-2">
                        <Check className="w-4 h-4 text-white" />
                        Equipped
                      </div>
                    ) : item.unlocked ? (
                      <button
                        onClick={() => handleAction(item)}
                        className="w-full py-3 border border-white/20 hover:bg-white hover:text-black text-white text-xs font-bold tracking-widest uppercase font-serif transition flex items-center justify-center gap-1 cursor-pointer"
                      >
                        Equip Accessory
                      </button>
                    ) : (
                      <button
                        onClick={() => handleAction(item)}
                        className="w-full py-3 bg-white text-black hover:bg-white/90 text-white text-xs font-black tracking-widest uppercase font-serif transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        Unlock • {item.price} Tokens
                      </button>
                    )}
                  </div>
                </div>

                {/* Equip icon badge if active */}
                {item.equipped && (
                  <div className="absolute top-4 right-4 bg-white text-black p-1 rounded-none border border-black">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer info */}
      <footer className="z-10 px-12 py-6 border-t border-white border-opacity-10 bg-black/40 text-white/40 text-xs text-center font-mono tracking-[0.1em] uppercase">
        SANDBOX STORE REPLICA • NO REAL MONETIZATION IMPLEMENTED IN PILOT VERSION
      </footer>
    </div>
  );
}

