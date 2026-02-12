import React from 'react';
import { PlayerStats, CardData } from '@/lib/types';
import { Zone } from './Zone';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { Plus, User, Layers, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface PlayerBoardProps {
  player: PlayerStats;
  zones: { deck: CardData[]; hand: CardData[]; board: CardData[]; discard: CardData[]; [key: string]: CardData[] };
  onUpdateStats: (updates: Partial<PlayerStats>) => void;
  onUpdateCard: (id: string, updates: Partial<CardData>) => void;
  onMoveCard: (id: string, toZone: string) => void;
  onDrawCard: () => void;
  onShuffle: () => void;
  isTop?: boolean;
}

export const PlayerBoard: React.FC<PlayerBoardProps> = ({
  player,
  zones,
  onUpdateStats,
  onUpdateCard,
  onMoveCard,
  onDrawCard,
  onShuffle,
  isTop = false,
}) => {
  const isP1 = player.id === 'player1';
  const [showHand, setShowHand] = React.useState(true);
  
  const relatedZoneKeys = Object.keys(zones).filter(k => !['deck', 'hand', 'board', 'discard', 'vanish'].includes(k));

  const turnState = (window as any).turnState;
  const isActive = turnState?.activePlayer === player.id;

  return (
    <div 
      className={cn(
        "flex flex-col gap-2 p-4 rounded-3xl border shadow-lg border-b-8 relative min-h-screen overflow-visible",
        isP1 ? "bg-[#b0c4de] border-slate-400/50" : "bg-[#90ee90] border-green-700/50"
      )}
      onDragOver={(e) => e.preventDefault()}
    >
      <div className={`flex flex-col gap-4 flex-1 pl-4 pr-4`}>
        {/* Battle Area */}
        <div className="flex-1">
           <Zone 
             type="board" 
             cards={zones.board} 
             playerId={player.id} 
             onUpdateCard={onUpdateCard} 
             onMoveCard={onMoveCard}
             className={cn(
               "min-h-[400px] shadow-inner rounded-[40px] border-4 border-dashed flex flex-wrap items-center justify-center p-4 gap-4",
               isP1 ? "bg-slate-900/10 border-slate-400/30" : "bg-black/10 border-green-800/30"
             )}
           />
        </div>

        {/* Hand Area Wrapper */}
        <div className="space-y-4 relative pb-4">
          <div className="flex justify-center items-center gap-4">
            <div className={cn("h-px flex-1", isP1 ? "bg-slate-400/30" : "bg-green-800/20")} />
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowHand(!showHand)}
              className={cn(
                "text-[10px] font-black uppercase tracking-[0.2em] gap-3 rounded-full px-6 border-2 shadow-sm",
                isP1 ? "bg-white/80 text-slate-700 border-slate-200 hover:bg-white" : "bg-white text-green-800 border-green-300 hover:bg-green-50"
              )}
            >
              {showHand ? <EyeOff size={14} /> : <Eye size={14} />}
              {showHand ? 'Collapse Hand' : 'Expand Hand'}
            </Button>
            <div className={cn("h-px flex-1", isP1 ? "bg-slate-400/30" : "bg-green-800/20")} />
          </div>

          <div className="flex justify-center gap-8 mb-4">
            <div className="flex flex-col items-center gap-2">
              <span className={cn("text-[10px] font-black uppercase tracking-widest", isP1 ? "text-slate-600" : "text-green-900")}>Deck</span>
              <div className="flex items-center gap-2">
                <Button 
                  onClick={onDrawCard} 
                  disabled={zones.deck.length === 0} 
                  variant="outline" 
                  size="sm" 
                  className={cn(
                    "h-10 px-4 rounded-xl border-2 font-black gap-2 shadow-sm",
                    isP1 ? "bg-white text-blue-600 border-blue-100 hover:bg-blue-50" : "bg-white text-green-700 border-green-200 hover:bg-green-50"
                  )}
                >
                  <Plus size={16} /> Draw
                </Button>
                <Button 
                  onClick={onShuffle} 
                  variant="outline" 
                  size="sm" 
                  className={cn(
                    "h-10 w-10 rounded-xl border-2 shadow-sm",
                    isP1 ? "bg-white text-slate-600 border-slate-200 hover:bg-slate-50" : "bg-white text-green-700 border-green-200 hover:bg-green-50"
                  )}
                >
                  <RefreshCw size={16} />
                </Button>
                {relatedZoneKeys.map(key => (
                  <Popover key={key}>
                    <PopoverTrigger asChild>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className={cn(
                          "h-10 w-10 rounded-xl border-2 shadow-sm",
                          isP1 ? "bg-white text-blue-600 border-blue-100 hover:bg-blue-50" : "bg-white text-green-700 border-green-200 hover:bg-green-50"
                        )}
                      >
                        <Layers size={16} />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent side="top" className="w-[60vw] h-[60vh] p-6 bg-white/95 backdrop-blur-xl shadow-2xl border-4 border-indigo-100 rounded-3xl overflow-visible">
                      <div className="space-y-4 h-full flex flex-col">
                        <div className="flex justify-between items-center border-b-2 border-indigo-50 pb-3">
                          <h3 className="font-black uppercase text-xs text-indigo-500 tracking-widest">{key}</h3>
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-black">Infinite Supply</Badge>
                            <Badge variant="outline" className="text-[10px] uppercase font-bold text-slate-400 tracking-tighter">Source Zone</Badge>
                          </div>
                        </div>
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                          <Zone 
                            type={key}
                            cards={zones[key]}
                            playerId={player.id}
                            onUpdateCard={onUpdateCard}
                            onMoveCard={onMoveCard}
                            className="min-h-[200px] border-none bg-transparent p-0"
                          />
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                ))}
              </div>
              <Zone 
                type="deck" 
                cards={zones.deck} 
                playerId={player.id} 
                onUpdateCard={onUpdateCard} 
                onMoveCard={onMoveCard}
                className={cn("w-24 h-32 shadow-sm", isP1 ? "bg-slate-200/50" : "bg-green-800/10")}
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <span className={cn("text-[10px] font-black uppercase tracking-widest", isP1 ? "text-slate-600" : "text-green-900")}>Discard</span>
              <div className="flex items-center gap-4">
                <Zone 
                  type="discard" 
                  cards={zones.discard} 
                  playerId={player.id} 
                  onUpdateCard={onUpdateCard} 
                  onMoveCard={onMoveCard}
                  className={cn("w-24 h-32 shadow-sm", isP1 ? "bg-slate-200/50" : "bg-green-800/10")}
                />
                <div className="flex flex-col gap-2">
                  <Button 
                    onClick={() => (window as any).handleEndTurn?.(player.id)}
                    className={cn(
                      "font-black uppercase tracking-widest px-6 py-4 rounded-xl shadow-md border-b-4 transition-all active:translate-y-1 active:border-b-0 text-[10px]",
                      !isActive 
                        ? "bg-slate-400 border-slate-500 text-white cursor-not-allowed opacity-50" 
                        : isP1 
                          ? "bg-white text-blue-600 border-blue-200 hover:bg-blue-50" 
                          : "bg-white text-green-700 border-green-200 hover:bg-green-50"
                    )}
                    disabled={!isActive}
                  >
                    {isActive ? 'End Turn' : 'Wait'}
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className={cn("transition-all duration-500 ease-in-out relative z-[70]", showHand ? "h-auto opacity-100 pointer-events-auto" : "h-0 opacity-0 pointer-events-none overflow-hidden")}>
            <Zone 
              type="hand" 
              cards={zones.hand} 
              playerId={player.id} 
              onUpdateCard={onUpdateCard} 
              onMoveCard={onMoveCard}
              className={cn(
                "min-h-[180px] rounded-[32px] border-2 shadow-sm flex items-center justify-center p-4 gap-[-40px]",
                isP1 ? "bg-white/50 border-white/30" : "bg-white/60 border-green-300/40"
              )}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
