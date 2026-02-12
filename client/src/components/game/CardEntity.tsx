import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CardData } from '@/lib/types';
import { Image as ImageIcon, Trash2, RotateCcw, Swords, Zap, Settings2 } from 'lucide-react';

import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog';

const ActionButton = ({ icon, label, onClick, color = "text-white" }: { icon: React.ReactNode, label: string, onClick: () => void, color?: string }) => (
  <Button 
    variant="ghost" 
    size="sm" 
    className={cn("w-full justify-start gap-3 h-9 px-3 hover:bg-white/10 text-white rounded-lg transition-all", color)}
    onClick={(e) => {
      e.stopPropagation();
      onClick();
    }}
  >
    <div className="opacity-70">{icon}</div>
    <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
  </Button>
);

interface GameCardProps {
  card: CardData;
  zone: string;
  onUpdate?: (id: string, updates: Partial<CardData>) => void;
  onMove?: (id: string, toZone: string) => void;
  isHidden?: boolean;
  isPreview?: boolean;
  isFaceDown?: boolean;
  isAlbum?: boolean;
}

export const GameCard: React.FC<GameCardProps> = ({ 
  card, 
  zone, 
  onUpdate, 
  onMove, 
  isHidden, 
  isPreview,
  isFaceDown,
  isAlbum
}) => {
  const [localIsFaceDown, setLocalIsFaceDown] = React.useState(isFaceDown || isHidden);
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    setLocalIsFaceDown(isFaceDown || isHidden);
  }, [isFaceDown, isHidden]);

  const stats = [
    { label: 'Cost', value: card.cost, color: 'text-blue-400', key: 'cost' as const },
    { label: 'Attack', value: card.attack, color: 'text-yellow-400', key: 'attack' as const },
    { label: 'Health', value: card.health, color: 'text-red-400', key: 'health' as const },
  ];

  const handleReset = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate?.(card.id, { 
      cost: card.templateCost ?? 1, 
      attack: card.templateAttack ?? 1, 
      health: card.templateHealth ?? 1 
    });
  };

  const bgColor = card.ownerId === 'player1' ? 'bg-blue-50 border-blue-200' : 'bg-red-50 border-red-200';

  if (localIsFaceDown && !isPreview) {
    return (
      <div 
        className="relative flex items-center group/container"
        onMouseEnter={() => setLocalIsFaceDown(false)}
        onMouseLeave={() => setLocalIsFaceDown(isHidden)}
      >
        <Card className={cn(
          "w-40 aspect-[6/9] flex-shrink-0 game-card relative transition-all overflow-hidden border-4 bg-slate-900 border-slate-700 shadow-xl cursor-pointer",
          "group-hover/container:scale-[2.8] group-hover/container:z-[100] group-hover/container:shadow-[0_0_60px_-15px_rgba(0,0,0,0.8)] duration-500 ease-out origin-center"
        )}>
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="w-full h-full rounded-lg border-2 border-slate-700/50 bg-slate-800 flex items-center justify-center overflow-hidden">
               <div className="w-full h-full pattern-grid-lg opacity-20 bg-slate-700" />
               <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 to-transparent" />
               <div className="absolute w-12 h-12 rounded-full border-4 border-slate-600/30 flex items-center justify-center">
                 <div className="w-6 h-6 rounded-full bg-slate-600/20" />
               </div>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  const CardVisual = ({ className }: { className?: string }) => (
    <Card className={cn(
      "w-40 aspect-[6/9] flex-shrink-0 game-card relative transition-all overflow-hidden border-2 duration-300 ease-out origin-center", 
      bgColor,
      className
    )}>
      {card.imageUrl ? (
        <div className="absolute inset-0 w-full h-full">
          <img src={card.imageUrl} alt={card.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-black/20" />
        </div>
      ) : (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
          <ImageIcon className="text-slate-300" size={48} />
        </div>
      )}
      
      {/* Stats Overlay - Only in small preview state */}
      {!open && (
        <div className="absolute bottom-2 left-2 right-2 flex justify-between items-center z-20">
          <div className="bg-yellow-500/90 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm border border-yellow-400">
            {card.attack}
          </div>
          <div className="bg-red-500/90 text-white text-[10px] font-black px-2 py-0.5 rounded-md shadow-sm border border-red-400">
            {card.health}
          </div>
        </div>
      )}
    </Card>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div 
          id={`card-${card.id}`}
          className="relative flex items-center group/container transition-all z-10 cursor-pointer"
          draggable={!isPreview}
          onDragStart={(e) => {
            if (!isPreview) e.dataTransfer.setData('cardId', card.id);
          }}
        >
          <CardVisual />
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-none w-auto p-0 bg-transparent border-none shadow-none flex items-center justify-center gap-24 z-[9999]">
        {/* Stats Panel - Left Side (Only for non-preview/non-album or specific zones) */}
        {!isAlbum && (
          <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-right-12 duration-300">
            <div className="bg-slate-900/95 backdrop-blur-2xl p-6 rounded-[40px] border-4 border-white/10 shadow-2xl space-y-6 min-w-[220px]">
              <div className="space-y-4">
                <p className="text-[12px] font-black uppercase text-slate-400 tracking-[0.2em] border-b border-white/10 pb-3 flex items-center gap-2">
                  <Settings2 size={12} /> Stats
                </p>
                <div className="grid grid-cols-1 gap-6">
                  {stats.map(stat => (
                    <div key={stat.label} className="flex flex-col gap-3">
                      <span className={cn("text-[12px] font-black uppercase tracking-widest", stat.color)}>{stat.label}</span>
                      <div className="flex items-center justify-center gap-2 bg-white/5 rounded-full p-2 border border-white/5 w-full">
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-8 w-8 rounded-full hover:bg-white/20 text-white"
                          onClick={() => onUpdate?.(card.id, { [stat.key]: Math.max(0, stat.value - 1) })}
                        >
                          -
                        </Button>
                        <input 
                          type="number"
                          className="text-lg font-black text-white w-16 bg-transparent border-none p-0 text-center focus:ring-0"
                          value={stat.value}
                          onChange={(e) => onUpdate?.(card.id, { [stat.key]: parseInt(e.target.value) || 0 })}
                        />
                        <Button 
                          size="icon" 
                          variant="ghost" 
                          className="h-8 w-8 rounded-full hover:bg-white/20 text-white"
                          onClick={() => onUpdate?.(card.id, { [stat.key]: stat.value + 1 })}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
                <Button 
                  variant="destructive" 
                  size="sm" 
                  className="w-full h-10 rounded-full text-[12px] font-black uppercase tracking-widest gap-2 mt-4"
                  onClick={handleReset}
                >
                  <RotateCcw size={14} /> RESET
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Enlarged Card Visual */}
        <div className="relative group">
          <CardVisual className="w-[480px] scale-100 shadow-[0_0_100px_rgba(0,0,0,0.9)] border-4" />
        </div>

        {/* Action Panel - Right Side */}
        {!isAlbum && (
          <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-left-12 duration-300">
            <div className="bg-slate-900/95 backdrop-blur-2xl p-6 rounded-[40px] border-4 border-white/10 shadow-2xl space-y-6 min-w-[240px]">
              <div className="space-y-2">
                <p className="text-[12px] font-black uppercase text-slate-400 tracking-[0.2em] pb-3 flex items-center gap-2">
                  <RotateCcw size={12} /> Actions
                </p>
                {zone !== 'board' && <ActionButton icon={<Swords size={16} />} label="Summon to Battle Area" onClick={() => onMove?.(card.id, 'board')} />}
                <ActionButton icon={<RotateCcw size={16} />} label="Return to Deck Top" onClick={() => onMove?.(card.id, 'deck')} />
                {zone !== 'hand' && <ActionButton icon={<RotateCcw size={16} />} label="Return to Hand" onClick={() => onMove?.(card.id, 'hand')} />}
                {zone !== 'discard' && <ActionButton icon={<Trash2 size={16} />} label="Destroy" onClick={() => onMove?.(card.id, 'discard')} color="text-red-400" />}
                <ActionButton icon={<Trash2 size={16} />} label="Remove from Game" onClick={() => onMove?.(card.id, 'vanish')} color="text-orange-400" />
              </div>
            </div>
          </div>
        )}

        {/* Card Album Edit Panel - Only for Library Mode */}
        {isAlbum && (
           <div className="flex flex-col gap-3 animate-in fade-in slide-in-from-left-12 duration-300">
             <div className="bg-slate-900/95 backdrop-blur-2xl p-6 rounded-[40px] border-4 border-white/10 shadow-2xl space-y-6 min-w-[220px]">
               <div className="space-y-4">
                 <p className="text-[12px] font-black uppercase text-slate-400 tracking-[0.2em] border-b border-white/10 pb-3 flex items-center gap-2">
                   <Settings2 size={12} /> Library Edit
                 </p>
                 <div className="grid grid-cols-1 gap-6">
                   {stats.map(stat => (
                     <div key={stat.label} className="flex flex-col gap-3">
                       <span className={cn("text-[12px] font-black uppercase tracking-widest", stat.color)}>{stat.label}</span>
                       <div className="flex items-center justify-center gap-2 bg-white/5 rounded-full p-2 border border-white/5 w-full">
                         <Button 
                           size="icon" 
                           variant="ghost" 
                           className="h-8 w-8 rounded-full hover:bg-white/20 text-white"
                           onClick={() => onUpdate?.(card.id, { [stat.key]: Math.max(0, stat.value - 1) })}
                         >
                           -
                         </Button>
                         <input 
                           type="number"
                           className="text-lg font-black text-white w-16 bg-transparent border-none p-0 text-center focus:ring-0"
                           value={stat.value}
                           onChange={(e) => onUpdate?.(card.id, { [stat.key]: parseInt(e.target.value) || 0 })}
                         />
                         <Button 
                           size="icon" 
                           variant="ghost" 
                           className="h-8 w-8 rounded-full hover:bg-white/20 text-white"
                           onClick={() => onUpdate?.(card.id, { [stat.key]: stat.value + 1 })}
                         >
                           +
                         </Button>
                       </div>
                     </div>
                   ))}
                 </div>
               </div>
             </div>
           </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
