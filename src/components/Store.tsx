import React, { useState } from 'react';

interface StoreItem {
  id: string;
  name: string;
  cost: number;
  effect: string;
  icon: string;
  desc: string;
  category: 'potions' | 'troops' | 'defenses' | 'utility';
}

interface StoreProps {
  gold: number;
  hearts: number;
  onBuyItem: (itemId: string, cost: number, rewardType: string, amount: number) => void;
}

const SLOT_ICONS: Record<string, string> = {
  stone_palisade: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105608-removebg-preview_e4vpnx.png",
  focus_elixir: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940721/Screenshot_2026-05-28_105618-removebg-preview_bxuy4z.png",
  musketeer: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940915/Screenshot_2026-05-28_105517-removebg-preview_eqmbri.png",
  reinforced_gates: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940721/Screenshot_2026-05-28_105614-removebg-preview_su5dz7.png",
  grenadier: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105521-removebg-preview_rtivze.png",
  cannon: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940883/Screenshot_2026-05-28_105533-removebg-preview_n27je4.png",
  hussar: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105528-removebg-preview_x92kqc.png",
};

const STORE_ITEMS: StoreItem[] = [
  // ELIXIRS & POTIONS
  {
    id: 'health_potion',
    name: "Aethelgard Rejuvenator",
    cost: 150,
    effect: "Heals 3 Hearts (+30 HP)",
    icon: 'liquids',
    desc: "A glowing ruby potion brewed from mountain herbs. Restores garrison's physical health.",
    category: 'potions'
  },
  {
    id: 'focus_elixir',
    name: "Focus Potion / Elixir",
    cost: 400,
    effect: "+250 Level XP & Aura Overdrive",
    icon: 'science',
    desc: "A swirling cyan potion that unlocks extreme strategic speed and increases level XP instantly.",
    category: 'potions'
  },
  {
    id: 'xp_scroll',
    name: "Strategy Manuscript",
    cost: 300,
    effect: "+200 Level XP Block",
    icon: 'auto_stories',
    desc: "Ancient strategy tactics scrolls of command. Grants instant technical insights.",
    category: 'potions'
  },

  // SPECIALIST TROOPS
  {
    id: 'musketeer',
    name: "Experienced Musketeer",
    cost: 500,
    effect: "+15 Defense & Sentry Firearm",
    icon: 'military_tech',
    desc: "Elite blue-jacketed soldier who stands on battlements firing warning musket salvos.",
    category: 'troops'
  },
  {
    id: 'grenadier',
    name: "Regimental Grenadier",
    cost: 1000,
    effect: "+35 Defense Rating & Bombers",
    icon: 'brightness_high',
    desc: "Tough bear-skin hatted soldier throwing heavy black fuses that deal enormous splash fire damage.",
    category: 'troops'
  },
  {
    id: 'hussar',
    name: "Royal Golden Hussar",
    cost: 2500,
    effect: "+100 Defense & Saber Chargers",
    icon: 'sports_martial_arts',
    desc: "Lightning fast cavalry soldier riding white charging stallions across field flanks.",
    category: 'troops'
  },
  {
    id: 'cannon',
    name: "Heavy Field Cannon",
    cost: 4000,
    effect: "+180 Defense & Blast Blaster",
    icon: 'gavel',
    desc: "Massive iron barrel weapon throwing giant round lead bullets causing seismic fire explosions on contact.",
    category: 'troops'
  },

  // FORTRESS DEFENSES
  {
    id: 'stone_palisade',
    name: "Stone Palisade Walls",
    cost: 2000,
    effect: "+50 Permanent Defense Wall Block",
    icon: 'domain',
    desc: "Erect robust grey masonry walls that block the center perimeter and absorb incoming wave hits safely.",
    category: 'defenses'
  },
  {
    id: 'reinforced_gates',
    name: "Iron-Reinforced Oak Gates",
    cost: 5000,
    effect: "+150 Defense Gate Fortress Block",
    icon: 'door_sliding',
    desc: "Massive heavy double-door gate with double-iron trims. Secures the citadel core permanently.",
    category: 'defenses'
  },

  // UTILITY / BUFFS
  {
    id: 'peace_treaty',
    name: "Crown Peace Treaty",
    cost: 1200,
    effect: "Vacation Mode / Pauses Decay",
    icon: 'handshake',
    desc: "Signs high treaties with neighboring kingdoms. Pauses nightly health decay/HP loss penalty while you are away.",
    category: 'utility'
  }
];

export default function Store({ gold, hearts, onBuyItem }: StoreProps) {
  const [activeCategory, setActiveCategory] = useState<'potions' | 'troops' | 'defenses' | 'utility'>('potions');

  const filteredItems = STORE_ITEMS.filter(item => item.category === activeCategory);

  return (
    <div className="flex flex-col gap-4 animate-fade-in mb-8">
      
      {/* Wooden Signpost Header */}
      <div 
        className="relative p-6 border-4 border-[#D4AF37] bg-[#4E0B0B] text-center rounded-xl shadow-lg"
        style={{ 
          backgroundImage: "linear-gradient(rgba(0,0,0,0.65), rgba(0,0,0,0.65)), url(https://lh3.googleusercontent.com/aida-public/AB6AXuCH1KO6GOJVlQHODWAcOn73YFTZrsh9GBVy4faqBzHBNY-tCYDCx3OWrbWSMDluXWpJ69Do8IP6UheEGem_r2YRoziDirL98xX-uU6IrrMdr_QihAJHsGnkCOJ5OtyOfCj1I6BvQv_eKUSjF3d-Uq776M4N8jYKG-DgeKa0zur754dRynH6q5WaOAly_1vAc9qH9_UoKIA2_PoKdE4WiA7MmXm7Rv2T1Yp6u6aPaaXFkgPT5Su05xK1-XfPdKWSPBzolZ0GW0Swkfc)",
          backgroundSize: "cover",
          backgroundPosition: "center"
        }}
      >
        <span className="material-symbols-outlined text-[#D4AF37] text-4xl select-none leading-none">
          military_tech
        </span>
        <h2 className="font-serif text-2xl font-bold text-[#D4AF37] tracking-tight uppercase mt-1">
          The Grand Armory
        </h2>
        <p className="font-serif text-xs text-amber-200 mt-1 italic leading-relaxed">
          "Expend treasury gold to muster elite forces, build legendary defenses, or brew restorative elixirs."
        </p>
      </div>

      {/* Gold Treasury Card */}
      <div className="flex justify-between items-center bg-[#00113a] border border-[#D4AF37] rounded-lg p-3">
        <span className="font-sans text-xs font-bold uppercase tracking-wider text-slate-300">
          Citadel Treasures:
        </span>
        <div className="flex items-center gap-1.5 font-bold text-base text-[#D4AF37]">
          <span className="material-symbols-outlined text-[#D4AF37] text-lg select-none" style={{ fontVariationSettings: "'FILL' 1" }}>
            payments
          </span>
          {gold.toLocaleString()} Gold
        </div>
      </div>

      {/* Category selector pills tab deck */}
      <div className="grid grid-cols-4 gap-1 bg-[#00113a]/80 p-1 rounded-lg border border-white/5">
        {(['potions', 'troops', 'defenses', 'utility'] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`py-2 px-1 rounded text-[9px] font-serif font-bold uppercase tracking-tighter text-center cursor-pointer transition-colors ${
              activeCategory === cat
                ? 'bg-[#D4AF37] text-[#002366] font-extrabold shadow-sm'
                : 'text-slate-300 hover:bg-slate-900/40'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Store list items */}
      <div className="flex flex-col gap-3">
        {filteredItems.map((item) => {
          const canAfford = gold >= item.cost;
          
          return (
            <article 
              key={item.id}
              className="bg-[#002366]/90 border border-[#D4AF37]/35 rounded-lg p-4 flex gap-4 items-start active:border-[#D4AF37] shadow-md transition-all hover:bg-[#002366]"
            >
              <div className="w-14 h-14 rounded-lg bg-[#4E0B0B]/30 border border-[#D4AF37]/30 flex items-center justify-center shrink-0 shadow-inner overflow-hidden">
                {SLOT_ICONS[item.id] ? (
                  <img 
                    src={SLOT_ICONS[item.id]} 
                    alt={item.name} 
                    className="w-12 h-12 object-contain hover:scale-110 transition-transform duration-200" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="material-symbols-outlined text-[#D4AF37] text-3xl select-none">
                    {item.icon}
                  </span>
                )}
              </div>
              
              <div className="flex-1 flex flex-col gap-0.5">
                <div className="flex justify-between items-start gap-1">
                  <h3 className="font-serif text-[15px] font-bold text-[#D4AF37] leading-tight">
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-0.5 font-bold text-[11px] text-[#D4AF37]">
                    <span>{item.cost}</span>
                    <span className="material-symbols-outlined text-[12px]" style={{ fontVariationSettings: "'FILL' 1" }}>payments</span>
                  </div>
                </div>
                
                <p className="text-[10px] uppercase font-sans tracking-wide text-emerald-400 font-extrabold mb-1">
                  {item.effect}
                </p>
                <p className="text-[11px] text-slate-300 font-sans leading-relaxed">
                  {item.desc}
                </p>
                
                <button
                  disabled={!canAfford}
                  onClick={() => {
                    // Normalize parameters mapped correctly
                    let amount = 1;
                    if (item.id === 'health_potion') amount = 3; // +30 HP
                    if (item.id === 'xp_scroll') amount = 200;
                    if (item.id === 'focus_elixir') amount = 250;
                    
                    onBuyItem(item.id, item.cost, item.category === 'potions' ? 'potion' : item.category, amount);
                  }}
                  className={`mt-3 font-serif py-1.5 px-3 rounded text-xs font-bold flex justify-center items-center gap-1 active:scale-95 transition-transform cursor-pointer ${
                    canAfford 
                      ? 'bg-[#D4AF37] text-[#002366] hover:bg-[#D4AF37]/90 border border-transparent shadow' 
                      : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <span className="material-symbols-outlined text-sm">shopping_cart</span>
                  {canAfford ? 'Purchase' : 'Insufficient Treasury'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
      
    </div>
  );
}
