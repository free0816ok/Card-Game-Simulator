import React from 'react';
import { cn } from '@/lib/utils';
import { ZoneType, CardData } from '@/lib/types';
import { GameCard } from './CardEntity';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Trash2 } from 'lucide-react';

interface ZoneProps {
  type: ZoneType | string;
  cards: CardData[];
  playerId: string;
  onUpdateCard: (id: string, updates: Partial<CardData>) => void;
  onMoveCard: (id: string, toZone: string) => void;
  className?: string;
  isHidden?: boolean;
}

export const Zone: React.FC<ZoneProps> = ({ 
  type, 
  cards, 
  playerId, 
  onUpdateCard, 
  onMoveCard, 
  className,
  isHidden
}) => {
  const isBoard = type === 'board';
  const isHand = type === 'hand';
  const isDeck = type === 'deck';

  if (isDeck) {
    return (
      <div className={cn("relative w-32 h-44 flex items-center justify-center bg-slate-100 rounded-xl border-2 border-dashed border-slate-200", className)}>
        <div className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
          DECK ({cards.length})
        </div>
        {cards.length > 0 ? (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="relative cursor-help">
                  <div className="w-24 h-32 bg-slate-800 rounded-lg border-2 border-slate-600 shadow-sm relative z-20">
                    <div className="w-20 h-28 bg-slate-700 rounded border border-slate-600 pattern-grid-lg opacity-50" />
                  </div>
                  {cards.length > 1 && <div className="absolute -top-1 -left-1 w-24 h-32 bg-slate-800 rounded-lg border-2 border-slate-600 z-10" />}
                  {cards.length > 5 && <div className="absolute -top-2 -left-2 w-24 h-32 bg-slate-800 rounded-lg border-2 border-slate-600 z-0" />}
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>{cards.length} cards remaining</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <div className="text-slate-300 text-sm italic">Empty</div>
        )}
      </div>
    );
  }

  if (type === 'discard') {
    return (
      <Popover>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <div className={cn("relative w-32 h-44 flex items-center justify-center bg-slate-100 rounded-xl border-2 border-dashed border-slate-200 cursor-pointer hover:bg-slate-200 transition-colors", className)}>
                  <div className="absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    DISCARD ({cards.length})
                  </div>
                  {cards.length > 0 ? (
                    <div className="relative">
                      <div className="w-24 h-32 bg-slate-400 rounded-lg border-2 border-slate-500 shadow-sm relative z-20 flex items-center justify-center overflow-hidden">
                         {cards[cards.length - 1].imageUrl ? (
                           <img src={cards[cards.length - 1].imageUrl} className="w-full h-full object-cover opacity-50 grayscale" />
                         ) : (
                           <Trash2 className="text-slate-600 opacity-20" size={32} />
                         )}
                      </div>
                      {cards.length > 1 && <div className="absolute -top-1 -left-1 w-24 h-32 bg-slate-400 rounded-lg border-2 border-slate-500 z-10" />}
                      {cards.length > 5 && <div className="absolute -top-2 -left-2 w-24 h-32 bg-slate-400 rounded-lg border-2 border-slate-500 z-0" />}
                    </div>
                  ) : (
                    <div className="text-slate-300 text-sm italic">Empty</div>
                  )}
                </div>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>
              <p>Discard Pile: {cards.length} cards</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <PopoverContent side="top" className="w-[60vw] h-[60vh] p-6 bg-white/95 backdrop-blur-xl shadow-2xl border-4 border-slate-300 rounded-[32px] overflow-visible">
          <div className="space-y-4 h-full flex flex-col">
            <div className="flex justify-between items-center border-b-2 pb-4 border-slate-100">
              <h3 className="font-black uppercase text-sm text-slate-500 tracking-[0.2em]">Discard Graveyard</h3>
              <Badge variant="outline" className="text-sm font-black border-2 px-4 py-1 rounded-full">{cards.length} Souls</Badge>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
              <div className="flex flex-wrap gap-8 justify-center">
                {cards.map(card => (
                  <div key={card.id} className="hover:z-50 transition-all">
                    <GameCard 
                      card={card}
                      zone="discard"
                      onUpdate={onUpdateCard}
                      onMove={(id, to) => onMoveCard(id, to)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <div className={cn(
      "relative min-h-[160px] p-4 rounded-xl border-4 border-dashed transition-all",
      isBoard ? "border-slate-400/20 bg-transparent flex flex-wrap content-center justify-center gap-12 min-h-[320px] w-full" : "",
      isHand ? "border-transparent flex justify-center items-end px-12 min-h-[220px] w-full" : "",
      !isBoard && !isHand && !isDeck && type !== 'discard' ? "border-indigo-200 bg-indigo-50/30 flex flex-wrap content-start gap-4" : "",
      className
    )}>
      {isBoard && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 pointer-events-none z-10 whitespace-nowrap">
          Battle Area <span className="text-slate-300 ml-2">/</span> {cards.length} Units Active
        </div>
      )}

      {cards.length === 0 && (
        <div className="w-full h-full flex items-center justify-center text-slate-300 text-sm font-bold uppercase tracking-widest opacity-50 italic">
          Empty Zone
        </div>
      )}

      <div className={cn(
        "flex flex-wrap items-center justify-center gap-8",
        isHand ? "flex-nowrap -space-x-28 py-12" : "w-full"
      )}>
        {cards.slice(0, isBoard ? 7 : 10).map((card) => (
          <div 
            key={card.id} 
            className={cn(
              "transition-all duration-300",
              isHand ? "cursor-pointer" : "relative z-20"
            )}
          >
             <GameCard 
               card={card} 
               zone={type} 
               onUpdate={onUpdateCard} 
               onMove={(id, to) => onMoveCard(id, to)}
               isFaceDown={isHidden}
             />
          </div>
        ))}
      </div>
    </div>
  );
};
