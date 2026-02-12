import React, { useState, useRef, useEffect } from 'react';
import { CardData, GameState, INITIAL_GAME_STATE, PlayerStats, ZoneType, Deck, RelatedZone } from '@/lib/types';
import { PlayerBoard } from '@/components/game/PlayerBoard';
import { GameCard } from '@/components/game/CardEntity';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { RotateCcw, PlusCircle, Trash2, BookOpen, Layers, Swords, Image as ImageIcon, Upload, Search, Plus, Menu, X, FileText, ChevronDown, ChevronRight } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { nanoid } from 'nanoid';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

import { get, set } from 'idb-keyval';

export default function Tabletop() {
  const [view, setView] = useState<'builder' | 'battle'>('builder');
  const [library, setLibrary] = useState<CardData[]>([]);
  const [newCard, setNewCard] = useState<Partial<CardData>>({
    name: '', cost: 1, attack: 1, health: 1, imageUrl: ''
  });
  const [decks, setDecks] = useState<Deck[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  // --- Persistence with IndexedDB ---
  useEffect(() => {
    const loadData = async () => {
      try {
        const savedLibrary = await get('cf-library');
        const savedDecks = await get('cf-decks');
        if (savedLibrary) setLibrary(savedLibrary);
        if (savedDecks) setDecks(savedDecks);
      } catch (e) {
        console.error('Failed to load data from IndexedDB:', e);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const saveData = async () => {
      try {
        await set('cf-library', library);
      } catch (e) {
        console.error('Failed to save library to IndexedDB:', e);
      }
    };
    if (library.length > 0) saveData();
  }, [library]);

  useEffect(() => {
    const saveData = async () => {
      try {
        await set('cf-decks', decks);
      } catch (e) {
        console.error('Failed to save decks to IndexedDB:', e);
      }
    };
    if (decks.length > 0) saveData();
  }, [decks]);

  const filteredLibrary = library.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.cost.toString() === searchTerm
  );

  const deleteCardFromLibrary = (id: string) => {
    if (window.confirm('Delete this card from library?')) {
      setLibrary(prev => prev.filter(c => c.id !== id));
    }
  };

  const deleteDeckFromForge = (id: string) => {
    if (window.confirm('Delete this entire deck?')) {
      setDecks(prev => prev.filter(d => d.id !== id));
      setSelectedDecks(prev => ({
        player1: prev.player1 === id ? null : prev.player1,
        player2: prev.player2 === id ? null : prev.player2
      }));
    }
  };

  const updateLibraryCard = (id: string, updates: Partial<CardData>) => {
    setLibrary(prev => prev.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const [dicePopup, setDicePopup] = useState<{ isOpen: boolean; max: number; result: number | null }>({ isOpen: false, max: 20, result: null });
  const [rulePdf, setRulePdf] = useState<string | null>(null);
  const [expandedDecks, setExpandedDecks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const loadPdf = async () => {
      const savedPdf = await get('cf-rule-pdf');
      if (savedPdf) setRulePdf(savedPdf);
    };
    loadPdf();
  }, []);

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setRulePdf(base64);
        set('cf-rule-pdf', base64);
        toast({ title: "Rules Uploaded", description: "PDF has been stored locally." });
      };
      reader.readAsDataURL(file);
    } else {
      toast({ variant: 'destructive', title: 'Invalid format', description: 'Please upload a PDF file.' });
    }
  };

  const toggleDeck = (deckId: string) => {
    setExpandedDecks(prev => ({ ...prev, [deckId]: !prev[deckId] }));
  };

  const rollDice = () => {
    const res = Math.floor(Math.random() * dicePopup.max) + 1;
    setDicePopup(prev => ({ ...prev, result: res }));
  };
  const [gameState, setGameState] = useState<GameState>(INITIAL_GAME_STATE);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [gameOver, setGameOver] = useState<{ winner: string; loser: string } | null>(null);

  const addToLibrary = () => {
    if (!newCard.name) return;
    const card: CardData = {
      id: nanoid(),
      name: newCard.name,
      cost: newCard.cost || 0,
      attack: newCard.attack || 0,
      health: newCard.health || 0,
      imageUrl: newCard.imageUrl,
      ownerId: 'player1'
    };
    setLibrary([...library, card]);
    setNewCard({ name: '', cost: 1, attack: 1, health: 1, imageUrl: '' });
    toast({ title: "Card Added", description: `${card.name} saved to library.` });
  };

  const createDeck = () => {
    const deck: Deck = {
      id: nanoid(),
      name: `New Deck ${decks.length + 1}`,
      cardIds: [],
      relatedZones: []
    };
    setDecks([...decks, deck]);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && (file.type === 'image/png' || file.type === 'image/jpeg')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewCard({ ...newCard, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    } else {
      toast({ variant: 'destructive', title: 'Invalid format', description: 'Please upload a PNG or JPG file.' });
    }
  };

  const addRelatedZone = (deckId: string) => {
    const name = prompt("Enter related zone name (e.g. Extra Deck, Tokens):");
    if (!name) return;
    setDecks(decks.map(d => d.id === deckId ? { 
      ...d, 
      relatedZones: [...d.relatedZones, { id: nanoid(), name, cardIds: [] }] 
    } : d));
  };

  const addToDeckZone = (deckId: string, cardId: string, zoneId: 'main' | string) => {
    setDecks(decks.map(d => {
      if (d.id === deckId) {
        if (zoneId === 'main') {
          return { ...d, cardIds: [...d.cardIds, cardId] };
        } else {
          return {
            ...d,
            relatedZones: d.relatedZones.map(rz => rz.id === zoneId ? { ...rz, cardIds: [...rz.cardIds, cardId] } : rz)
          };
        }
      }
      return d;
    }));
  };

  const removeFromDeckZone = (deckId: string, cardIndex: number, zoneId: 'main' | string) => {
    setDecks(decks.map(d => {
      if (d.id === deckId) {
        if (zoneId === 'main') {
          const newIds = [...d.cardIds];
          newIds.splice(cardIndex, 1);
          return { ...d, cardIds: newIds };
        } else {
          return {
            ...d,
            relatedZones: d.relatedZones.map(rz => {
              if (rz.id === zoneId) {
                const newIds = [...rz.cardIds];
                newIds.splice(cardIndex, 1);
                return { ...rz, cardIds: newIds };
              }
              return rz;
            })
          };
        }
      }
      return d;
    }));
  };

  // --- Battle Transition ---
  const startBattle = () => {
    if (!selectedDecks.player1 || !selectedDecks.player2) return;

      const getPlayerState = (deckId: string, ownerId: string) => {
      const deck = decks.find(d => d.id === deckId)!;
      let mainDeck = deck.cardIds.map(id => {
        const template = library.find(c => c.id === id);
        if (!template) {
          console.warn(`Card with id ${id} not found in library`);
          return null;
        }
        return { 
          ...template, 
          id: nanoid(), 
          ownerId,
          templateCost: template.cost,
          templateAttack: template.attack,
          templateHealth: template.health
        };
      }).filter((c): c is CardData => c !== null);
      
      // Shuffle at start
      for (let i = mainDeck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [mainDeck[i], mainDeck[j]] = [mainDeck[j], mainDeck[i]];
      }

      const relatedZonesState: { [key: string]: CardData[] } = {};
      deck.relatedZones.forEach(rz => {
        relatedZonesState[rz.name] = rz.cardIds.map(id => {
          const template = library.find(c => c.id === id);
          if (!template) return null;
          return { ...template, id: nanoid(), ownerId };
        }).filter((c): c is CardData => c !== null);
      });

      return {
        deck: mainDeck,
        hand: [],
        board: [],
        discard: [],
        ...relatedZonesState
      };
    };

    setGameState({
      ...INITIAL_GAME_STATE,
      zones: {
        player1: getPlayerState(selectedDecks.player1, 'player1'),
        player2: getPlayerState(selectedDecks.player2, 'player2'),
      }
    });
    setTurnState({ number: 1, activePlayer: 'player1' });
    setGameOver(null);
    setView('battle');
  };

  const handleShuffle = (playerId: string) => {
    setGameState(prev => {
      const deck = [...prev.zones[playerId].deck];
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      return {
        ...prev,
        zones: {
          ...prev.zones,
          [playerId]: { ...prev.zones[playerId], deck }
        }
      };
    });
    toast({ title: "Deck Shuffled", description: `${gameState.players[playerId].name}'s deck has been randomized.` });
  };

  // --- Battle Actions ---
  const handleUpdatePlayerStats = (playerId: string, updates: Partial<PlayerStats>) => {
    setGameState(prev => {
      const newStats = { ...prev.players[playerId], ...updates };
      return {
        ...prev,
        players: { ...prev.players, [playerId]: newStats }
      };
    });
  };

  const handleDrawCard = (playerId: string) => {
    setGameState(prev => {
      const deck = prev.zones[playerId].deck;
      if (deck.length === 0) return prev;
      const [card, ...rest] = deck;
      
      const hand = prev.zones[playerId].hand;
      const discard = prev.zones[playerId].discard;
      
      if (hand.length >= 10) {
        toast({ title: "Hand Full", description: "Hand limit reached. Card moved to discard." });
        return {
          ...prev,
          zones: {
            ...prev.zones,
            [playerId]: { 
              ...prev.zones[playerId], 
              deck: rest, 
              discard: [...discard, card] 
            }
          }
        };
      }

      return {
        ...prev,
        zones: {
          ...prev.zones,
          [playerId]: { ...prev.zones[playerId], deck: rest, hand: [...hand, card] }
        }
      };
    });
  };

  const handleMoveCard = (playerId: string, cardId: string, toZone: string) => {
    setGameState(prev => {
      const currentZones = prev.zones[playerId] as Record<string, CardData[]>;
      let fromZone: string | null = null;
      let cardToMove: CardData | null = null;

      Object.keys(currentZones).forEach(zone => {
        const found = currentZones[zone].find(c => c.id === cardId);
        if (found) { fromZone = zone; cardToMove = found; }
      });

      if (!fromZone || !cardToMove) return prev;
      
      // Battlefield Card Display Limit (10 cards max)
      if (toZone === 'board' && currentZones.board.length >= 10) {
        toast({ 
          variant: "destructive", 
          title: "Zone Full", 
          description: "Battlefield limit reached (Max 10 cards)." 
        });
        return prev;
      }
      
      const isRelatedZone = !['deck', 'hand', 'board', 'discard'].includes(fromZone);
      
      // Related Card Zone – Infinite Source Logic
      // If moving from a related zone, don't remove the card from the source
      // Instead, we create a fresh instance for the target zone
      const newFromZoneCards = isRelatedZone 
        ? currentZones[fromZone] 
        : currentZones[fromZone].filter(c => c.id !== cardId);

      const targetZoneCards = toZone === 'vanish' ? [] : [...(currentZones[toZone] || [])];
      
      // When extracting from infinite source, ensure the target gets a unique ID if needed
      // but the original logic already uses the cardId found. 
      // To ensure it's a "standard card instance" after leaving, it's already a copy
      // from the library added during battle start or added via this logic.
      const movingCard = isRelatedZone ? { ...cardToMove, id: nanoid() } : cardToMove;

      if (toZone === 'deck') {
        targetZoneCards.unshift(movingCard); // Add to top
      } else if (toZone !== 'vanish') {
        targetZoneCards.push(movingCard);
      }
      
      const updatedZones: Record<string, CardData[]> = {
        ...currentZones,
        [fromZone]: newFromZoneCards
      };

      if (toZone !== 'vanish') {
        updatedZones[toZone] = targetZoneCards;
      }
      
      return {
        ...prev,
        zones: {
          ...prev.zones,
          [playerId]: updatedZones
        }
      } as GameState;
    });
  };

  const handleUpdateCard = (playerId: string, cardId: string, updates: Partial<CardData>) => {
    setGameState(prev => {
      const newZones = { ...prev.zones[playerId] } as Record<string, CardData[]>;
      Object.keys(newZones).forEach(zone => {
         newZones[zone] = newZones[zone].map(c => c.id === cardId ? { ...c, ...updates } : c);
      });
      return { ...prev, zones: { ...prev.zones, [playerId]: newZones } } as GameState;
    });
  };

  const [turnState, setTurnState] = useState({
    number: 1,
    activePlayer: 'player1' as 'player1' | 'player2'
  });

  const handleEndTurn = (playerId: 'player1' | 'player2') => {
    if (turnState.activePlayer !== playerId) return;

    setTurnState(prev => {
      const isP1 = playerId === 'player1';
      const nextPlayer = isP1 ? 'player2' : 'player1';
      const nextNumber = isP1 ? prev.number : prev.number + 1;

      // Logic for round completion: restore mana and increase max
      if (!isP1) {
        setGameState(g => {
          const players = { ...g.players };
          ['player1', 'player2'].forEach(pId => {
            const p = players[pId as 'player1' | 'player2'];
            const newMax = p.maxMana < 10 ? p.maxMana + 1 : p.maxMana;
            players[pId as 'player1' | 'player2'] = {
              ...p,
              maxMana: newMax,
              mana: newMax
            };
          });
          return { ...g, players };
        });
      }

      return {
        number: nextNumber,
        activePlayer: nextPlayer
      };
    });
  };

  useEffect(() => {
    (window as any).handleEndTurn = handleEndTurn;
    (window as any).turnState = turnState;
  }, [turnState, gameState]);

  const PlayerStatus = ({ player, isActive }: { player: PlayerStats, isActive: boolean }) => {
    const isP1 = player.id === 'player1';
    return (
      <div className={cn(
        "flex items-center gap-6 px-8 py-3 rounded-2xl border-2 transition-all duration-500",
        isActive 
          ? (isP1 ? "bg-blue-600 border-blue-400 shadow-xl shadow-blue-500/30 ring-2 ring-white/20" : "bg-green-700 border-green-500 shadow-xl shadow-green-500/30 ring-2 ring-white/20")
          : "bg-slate-800 border-slate-700 opacity-40 grayscale"
      )}>
        <div className="flex items-center gap-4">
          {isActive && (
            <div className="w-0 h-0 border-y-[8px] border-y-transparent border-l-[12px] border-l-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse" />
          )}
          <span className="text-xs font-black uppercase tracking-[0.3em] text-white">{player.name}</span>
        </div>
        
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">HP</span>
            <input 
              type="number" 
              className="w-14 bg-transparent border-none p-0 text-center text-3xl font-black text-white focus:ring-0 cursor-pointer"
              value={player.health}
              onChange={(e) => handleUpdatePlayerStats(player.id, { health: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-widest">Mana</span>
            <div className="flex items-center gap-1">
              <input 
                type="number" 
                className="w-10 bg-transparent border-none p-0 text-center text-3xl font-black text-white focus:ring-0 cursor-pointer"
                value={player.mana}
                onChange={(e) => handleUpdatePlayerStats(player.id, { mana: parseInt(e.target.value) || 0 })}
              />
              <span className="text-white/40 text-2xl font-bold">/</span>
              <input 
                type="number" 
                className="w-10 bg-transparent border-none p-0 text-center text-3xl font-black text-white focus:ring-0 cursor-pointer"
                value={player.maxMana}
                onChange={(e) => handleUpdatePlayerStats(player.id, { maxMana: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (view === 'builder') {
    return (
      <div className="min-h-screen bg-slate-50 p-8 font-sans">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border">
            <div>
              <h1 className="text-4xl font-bold font-heading tracking-tight text-slate-900">Deck Builder</h1>
              <p className="text-slate-500 mt-1">Design cards and assemble your battle force.</p>
            </div>
            <div className="flex items-center gap-4">
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                id="pdf-upload"
                onChange={handlePdfUpload}
              />
              <Button variant="outline" className="gap-2" asChild>
                <label htmlFor="pdf-upload" className="cursor-pointer">
                  <Upload size={18} /> Rules (PDF)
                </label>
              </Button>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="gap-2"><Search size={18} /> Card Album</Button>
                </DialogTrigger>
                  <DialogContent className="w-[85vw] h-[85vh] max-w-none overflow-hidden flex flex-col bg-white border-slate-200 text-slate-900">
                    <DialogHeader>
                      <div className="flex justify-between items-center pr-8">
                        <DialogTitle className="text-slate-900">Card Album</DialogTitle>
                        <div className="relative w-64">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                          <Input 
                            placeholder="Search name or cost..." 
                            className="pl-9 bg-slate-50 border-slate-200"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                      </div>
                    </DialogHeader>
                    <ScrollArea className="flex-1 p-8">
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-12 justify-items-center pb-12">
                        {filteredLibrary.map(card => (
                          <div key={card.id} className="flex flex-col items-center gap-4 group relative w-44">
                             <GameCard card={card} zone="preview" isPreview isAlbum />
                             <div className="flex flex-col items-center text-center">
                               <span className="text-sm font-black uppercase tracking-tight text-slate-700 leading-tight">{card.name}</span>
                               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Lvl {card.cost}</span>
                             </div>
                             <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all absolute top-2 right-2 z-50 translate-y-2 group-hover:translate-y-0">
                               <Dialog>
                                 <DialogTrigger asChild>
                                   <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow-xl bg-white border border-slate-100 text-indigo-600 hover:bg-indigo-50">
                                     <Plus className="h-4 w-4" />
                                   </Button>
                                 </DialogTrigger>
                                 <DialogContent className="bg-white border-slate-200">
                                   <DialogHeader><DialogTitle className="text-slate-900 font-heading text-2xl">Edit Collection Card</DialogTitle></DialogHeader>
                                   <div className="grid gap-6 py-6">
                                     <div className="space-y-2">
                                       <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Card Name</Label>
                                       <Input className="h-12 text-lg font-bold bg-slate-50 border-slate-100" value={card.name} onChange={(e) => updateLibraryCard(card.id, { name: e.target.value })} />
                                     </div>
                                     <div className="grid grid-cols-3 gap-4">
                                       <div className="space-y-2">
                                         <Label className="text-[10px] font-black uppercase text-blue-500 tracking-widest text-center block">Cost</Label>
                                         <Input type="number" className="h-12 text-center font-black bg-blue-50/30 border-blue-100" value={card.cost} onChange={(e) => updateLibraryCard(card.id, { cost: parseInt(e.target.value) || 0 })} />
                                       </div>
                                       <div className="space-y-2">
                                         <Label className="text-[10px] font-black uppercase text-yellow-600 tracking-widest text-center block">Atk</Label>
                                         <Input type="number" className="h-12 text-center font-black bg-yellow-50/30 border-yellow-100" value={card.attack} onChange={(e) => updateLibraryCard(card.id, { attack: parseInt(e.target.value) || 0 })} />
                                       </div>
                                       <div className="space-y-2">
                                         <Label className="text-[10px] font-black uppercase text-red-600 tracking-widest text-center block">Hp</Label>
                                         <Input type="number" className="h-12 text-center font-black bg-red-50/30 border-red-100" value={card.health} onChange={(e) => updateLibraryCard(card.id, { health: parseInt(e.target.value) || 0 })} />
                                       </div>
                                     </div>
                                   </div>
                                 </DialogContent>
                               </Dialog>
                               <Button size="icon" variant="destructive" className="h-8 w-8 rounded-full shadow-xl bg-white border border-red-100 text-red-500 hover:bg-red-50 hover:text-red-600" onClick={() => deleteCardFromLibrary(card.id)}>
                                 <Trash2 className="h-4 w-4" />
                               </Button>
                             </div>
                          </div>
                        ))}
                        {filteredLibrary.length === 0 && <p className="col-span-full text-center text-slate-400 italic py-24 text-lg">No cards found in library</p>}
                      </div>
                    </ScrollArea>
                  </DialogContent>
              </Dialog>
              <Button 
                size="lg" 
                className="gap-2 bg-indigo-600 hover:bg-indigo-700 px-8 text-lg h-14" 
                disabled={!selectedDecks.player1 || !selectedDecks.player2}
                onClick={startBattle}
              >
                <Swords /> Start Battle
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Library Section */}
            <div className="lg:col-span-4 space-y-6">
              <Card className="border-2">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-xl font-heading">
                    <BookOpen size={24} className="text-indigo-600" /> New Card
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="flex justify-center mb-4">
                     {newCard.name ? (
                       <GameCard card={{ 
                         id: 'preview', 
                         name: newCard.name, 
                         cost: newCard.cost || 0, 
                         attack: newCard.attack || 0, 
                         health: newCard.health || 0, 
                         imageUrl: newCard.imageUrl, 
                         ownerId: 'player1' 
                       }} zone="preview" isPreview isAlbum />
                     ) : (
                       <div className="w-40 h-56 border-4 border-dashed rounded-xl flex items-center justify-center text-slate-300 bg-slate-50 italic text-sm text-center px-4">
                         Enter name to preview card
                       </div>
                     )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-bold uppercase text-slate-500">Card Name</Label>
                    <Input value={newCard.name} onChange={e => setNewCard({...newCard, name: e.target.value})} placeholder="e.g. Spectral Dragon" className="h-11" />
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-slate-400">Cost</Label>
                      <Input type="number" value={newCard.cost} onChange={e => setNewCard({...newCard, cost: parseInt(e.target.value)})} className="h-11" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-yellow-600">Attack</Label>
                      <Input type="number" value={newCard.attack} onChange={e => setNewCard({...newCard, attack: parseInt(e.target.value)})} className="h-11" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[10px] uppercase font-bold text-red-600">Health</Label>
                      <Input type="number" value={newCard.health} onChange={e => setNewCard({...newCard, health: parseInt(e.target.value)})} className="h-11" />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-bold uppercase text-slate-500">Illustration</Label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="h-24 border-2 border-dashed rounded-lg flex flex-col items-center justify-center text-slate-400 hover:border-indigo-400 hover:text-indigo-600 cursor-pointer transition-all bg-slate-50"
                    >
                      {newCard.imageUrl ? (
                        <div className="flex items-center gap-2">
                          <ImageIcon size={20} />
                          <span className="text-xs font-bold uppercase">Image Loaded</span>
                        </div>
                      ) : (
                        <>
                          <Upload size={24} />
                          <span className="text-[10px] font-bold uppercase mt-2">Upload PNG/JPG</span>
                        </>
                      )}
                    </div>
                    <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept=".png,.jpg,.jpeg" className="hidden" />
                  </div>

                  <Button className="w-full h-12 gap-2 text-lg font-bold" onClick={addToLibrary}><PlusCircle size={20} /> Add to Collection</Button>
                </CardContent>
              </Card>
            </div>

          {/* Deck Section */}
          <div className="lg:col-span-8 space-y-6 bg-white p-8 rounded-[40px] border shadow-sm">
            <div className="flex gap-4 items-center mb-4">
              <h2 className="text-2xl font-bold font-heading flex items-center gap-2 text-slate-700"><Layers size={24} /> Deck Forge</h2>
              <Button variant="outline" size="sm" onClick={createDeck} className="gap-2 border-2 bg-transparent text-slate-600 border-slate-200 hover:bg-slate-50 font-black uppercase tracking-widest"><PlusCircle size={16} /> Create New Deck</Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {decks.map(deck => (
                <Card key={deck.id} className={cn("flex flex-col h-[600px] border-2 group relative bg-white border-slate-200 shadow-sm", (selectedDecks.player1 === deck.id || selectedDecks.player2 === deck.id) && "border-indigo-500 ring-4 ring-indigo-500/10")}>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="absolute top-2 right-2 h-8 w-8 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity z-50"
                    onClick={() => deleteDeckFromForge(deck.id)}
                  >
                    <Trash2 size={16} />
                  </Button>
                  <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-4">
                    <div className="flex justify-between items-center mb-4">
                      <Input 
                        value={deck.name} 
                        onChange={e => setDecks(decks.map(d => d.id === deck.id ? {...d, name: e.target.value} : d))}
                        className="font-bold border-none p-0 focus-visible:ring-0 text-xl h-auto w-2/3 bg-transparent text-slate-900"
                      />
                      <Badge variant="secondary" className="px-3 py-1 bg-slate-100 text-slate-600 border-none">{deck.cardIds.length} cards</Badge>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant={selectedDecks.player1 === deck.id ? 'default' : 'outline'}
                        className={cn("flex-1 font-bold h-10")}
                        onClick={() => setSelectedDecks({...selectedDecks, player1: selectedDecks.player1 === deck.id ? null : deck.id})}
                      >
                        P1 Select
                      </Button>
                      <Button 
                        size="sm" 
                        variant={selectedDecks.player2 === deck.id ? 'secondary' : 'outline'}
                        className={cn("flex-1 font-bold h-10")}
                        onClick={() => setSelectedDecks({...selectedDecks, player2: selectedDecks.player2 === deck.id ? null : deck.id})}
                      >
                        P2 Select
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-1 overflow-hidden p-6 bg-white">
                    <div className="flex flex-col h-full gap-6">
                      <div className="flex justify-between items-center">
                         <h3 className="text-sm font-black uppercase tracking-widest text-slate-400">Deck Composition</h3>
                         <Dialog>
                           <DialogTrigger asChild>
                             <Button variant="outline" size="sm" className="gap-2 border-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50 font-bold uppercase tracking-widest">
                               <Plus size={16} /> Add Cards
                             </Button>
                           </DialogTrigger>
                           <DialogContent className="w-[90vw] h-[90vh] max-w-none overflow-hidden flex flex-col bg-white border-slate-200 text-slate-900">
                             <DialogHeader>
                               <DialogTitle className="text-slate-900">Add Cards to {deck.name}</DialogTitle>
                               <div className="relative w-64 mt-2">
                                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                                 <Input 
                                   placeholder="Search library..." 
                                   className="pl-9 bg-slate-50 border-slate-200 text-slate-900"
                                   value={searchTerm}
                                   onChange={(e) => setSearchTerm(e.target.value)}
                                 />
                               </div>
                             </DialogHeader>
                             <ScrollArea className="flex-1 p-4">
                               <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8 justify-items-center pb-8">
                                 {filteredLibrary.map(card => (
                                   <div key={card.id} className="flex flex-col items-center gap-2 group relative w-40">
                                     <GameCard card={card} zone="preview" isPreview isAlbum />
                                     <div className="flex flex-col gap-2 mt-2 w-full">
                                       <Button 
                                         size="sm" 
                                         className="w-full text-[10px] font-black uppercase h-8 bg-slate-900 text-white hover:bg-slate-800"
                                         onClick={() => addToDeckZone(deck.id, card.id, 'main')}
                                       >
                                         + Main Deck
                                       </Button>
                                       <div className="flex gap-1">
                                         {deck.relatedZones.map(rz => (
                                           <Button 
                                             key={rz.id}
                                             size="sm" 
                                             variant="outline"
                                             className="flex-1 text-[8px] font-black uppercase h-6 px-1 truncate border-slate-200 text-slate-600"
                                             onClick={() => addToDeckZone(deck.id, card.id, rz.id)}
                                           >
                                             + {rz.name}
                                           </Button>
                                         ))}
                                         <Button 
                                           size="icon" 
                                           variant="ghost" 
                                           className="h-6 w-6 rounded-lg border border-dashed border-slate-200 text-slate-400"
                                           onClick={() => addRelatedZone(deck.id)}
                                         >
                                           <Plus size={12} />
                                         </Button>
                                       </div>
                                     </div>
                                   </div>
                                 ))}
                               </div>
                             </ScrollArea>
                           </DialogContent>
                         </Dialog>
                      </div>

                      <ScrollArea className="flex-1 border border-slate-100 rounded-xl bg-slate-50/50 p-4">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-100 pb-1">Main Deck</h4>
                            {deck.cardIds.length === 0 ? (
                              <p className="text-xs text-slate-400 italic py-4 text-center">No cards added</p>
                            ) : (
                              <div className="grid grid-cols-2 gap-2">
                                {deck.cardIds.map((id, idx) => {
                                  const card = library.find(c => c.id === id);
                                  if (!card) return null;
                                  return (
                                    <div key={idx} className="flex items-center justify-between bg-white border border-slate-200 rounded-lg p-2 group shadow-sm">
                                      <span className="text-[10px] font-bold truncate text-slate-700">{card.name}</span>
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-5 w-5 opacity-0 group-hover:opacity-100 text-red-500"
                                        onClick={() => removeFromDeckZone(deck.id, idx, 'main')}
                                      >
                                        <Trash2 size={10} />
                                      </Button>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          {deck.relatedZones.map(rz => (
                            <div key={rz.id} className="space-y-2">
                              <h4 className="text-[10px] font-black uppercase text-indigo-400 tracking-widest border-b border-indigo-50 pb-1">{rz.name}</h4>
                              <div className="grid grid-cols-2 gap-2">
                                {rz.cardIds.map((id, idx) => {
                                  const card = library.find(c => c.id === id);
                                  if (!card) return null;
                                  return (
                                    <div key={idx} className="flex items-center justify-between bg-indigo-50/30 border border-indigo-100 rounded-lg p-2 group shadow-sm">
                                      <span className="text-[10px] font-bold truncate text-indigo-700">{card.name}</span>
                                      <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="h-5 w-5 opacity-0 group-hover:opacity-100 text-red-500"
                                        onClick={() => removeFromDeckZone(deck.id, idx, rz.id)}
                                      >
                                        <Trash2 size={10} />
                                      </Button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-slate-900 overflow-hidden font-sans select-none">
      {/* Universal Status Top Bar */}
      <header className="h-24 bg-slate-900 border-b-4 border-slate-800 flex items-center justify-between px-10 z-[200] shrink-0 shadow-2xl relative">
        <div className="flex items-center gap-10">
          {/* Round Counter */}
          <div className="flex flex-col items-center bg-slate-800/80 px-8 py-3 rounded-2xl border-2 border-slate-600 shadow-inner">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Round</span>
            <span className="text-4xl font-black text-white leading-none mt-1">{turnState.number}</span>
          </div>
          
          <div className="h-12 w-[2px] bg-slate-800 mx-2" />

          {/* Player 1 Status */}
          <PlayerStatus 
            player={gameState.players.player1} 
            isActive={turnState.activePlayer === 'player1'} 
          />

          <div className="text-slate-700 font-black text-2xl px-2 italic">VS</div>

          {/* Player 2 Status */}
          <PlayerStatus 
            player={gameState.players.player2} 
            isActive={turnState.activePlayer === 'player2'} 
          />
        </div>

        <div className="flex items-center gap-6">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-12 w-12 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl border border-slate-700 transition-all"
              >
                <Menu size={24} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 bg-slate-900 border-slate-800 text-slate-200 p-2 shadow-2xl">
              <DropdownMenuItem 
                onClick={() => setDicePopup({ ...dicePopup, isOpen: true })}
                className="gap-3 font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 focus:bg-slate-800 p-3 rounded-lg cursor-pointer"
              >
                <RotateCcw size={16} /> Dice
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => {
                  if (rulePdf) {
                    const win = window.open();
                    win?.document.write(`<iframe src="${rulePdf}" frameborder="0" style="border:0; top:0px; left:0px; bottom:0px; right:0px; width:100%; height:100%;" allowfullscreen></iframe>`);
                  } else {
                    toast({ title: "No Rules", description: "Please upload a PDF in the Deck Builder." });
                  }
                }}
                className="gap-3 font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 focus:bg-slate-800 p-3 rounded-lg cursor-pointer"
              >
                <FileText size={16} /> Rule
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={() => setView('builder')}
                className="gap-3 font-black uppercase tracking-widest text-[10px] hover:bg-slate-800 focus:bg-slate-800 p-3 rounded-lg cursor-pointer text-red-400 hover:text-red-300"
              >
                <RotateCcw size={16} /> Exit Battle
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>

      {/* Dice Popup */}
      {dicePopup.isOpen && (
        <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[300] bg-white rounded-3xl border-4 border-slate-900 shadow-2xl p-6 w-72 animate-in zoom-in duration-200">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-900">Dice Tool</h3>
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full hover:bg-slate-100" onClick={() => setDicePopup({ ...dicePopup, isOpen: false })}>
              <X size={16} />
            </Button>
          </div>
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Max Value</Label>
              <Input 
                type="number" 
                className="h-12 text-center text-xl font-black bg-slate-50 border-slate-200"
                value={dicePopup.max}
                onChange={(e) => setDicePopup({ ...dicePopup, max: Math.max(1, parseInt(e.target.value) || 1) })}
              />
            </div>
            <Button 
              className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 text-lg font-black uppercase tracking-widest shadow-lg shadow-indigo-200"
              onClick={rollDice}
            >
              Roll
            </Button>
            {dicePopup.result !== null && (
              <div className="bg-slate-900 rounded-2xl p-6 text-center shadow-inner">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 block mb-2">Result</span>
                <span className="text-5xl font-black text-white">{dicePopup.result}</span>
              </div>
            )}
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto p-6 bg-[radial-gradient(circle_at_center,_var(--color-slate-800)_1px,_transparent_1px)] bg-[length:40px_40px] relative">
        <div className="grid grid-cols-2 gap-10 h-full">
           <div className="flex flex-col gap-6 relative">
             <PlayerBoard 
               player={gameState.players.player1}
               zones={gameState.zones.player1}
               onUpdateStats={(updates) => handleUpdatePlayerStats('player1', updates)}
               onUpdateCard={(id, updates) => handleUpdateCard('player1', id, updates)}
               onMoveCard={(id, to) => handleMoveCard('player1', id, to)}
               onDrawCard={() => handleDrawCard('player1')}
               onShuffle={() => handleShuffle('player1')}
             />
           </div>

           <div className="flex flex-col gap-6 relative">
             <PlayerBoard 
               player={gameState.players.player2}
               zones={gameState.zones.player2}
               onUpdateStats={(updates) => handleUpdatePlayerStats('player2', updates)}
               onUpdateCard={(id, updates) => handleUpdateCard('player2', id, updates)}
               onMoveCard={(id, to) => handleMoveCard('player2', id, to)}
               onDrawCard={() => handleDrawCard('player2')}
               onShuffle={() => handleShuffle('player2')}
               isTop={false}
             />
           </div>
        </div>
      </main>
    </div>
  );
}
