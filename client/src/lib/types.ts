export type ZoneType = 'deck' | 'hand' | 'board' | 'discard' | 'related';

export interface CardData {
  id: string;
  name: string;
  cost: number;
  attack: number;
  health: number;
  description?: string;
  imageUrl?: string;
  ownerId: string; // 'player1' or 'player2'
  templateCost?: number;
  templateAttack?: number;
  templateHealth?: number;
}

export interface RelatedZone {
  id: string;
  name: string;
  cardIds: string[];
}

export interface Deck {
  id: string;
  name: string;
  cardIds: string[];
  relatedZones: RelatedZone[];
}

export interface PlayerStats {
  id: string;
  name: string;
  health: number;
  mana: number;
  maxMana: number;
}

export interface GameState {
  players: {
    [key: string]: PlayerStats;
  };
  zones: {
    [playerId: string]: {
      deck: CardData[];
      hand: CardData[];
      board: CardData[];
      discard: CardData[];
      [key: string]: CardData[]; // Allow for dynamic related zones
    };
  };
}

export const INITIAL_GAME_STATE: GameState = {
  players: {
    player1: { id: 'player1', name: 'Player 1', health: 30, mana: 1, maxMana: 1 },
    player2: { id: 'player2', name: 'Player 2', health: 30, mana: 1, maxMana: 1 },
  },
  zones: {
    player1: { deck: [], hand: [], board: [], discard: [] },
    player2: { deck: [], hand: [], board: [], discard: [] },
  },
};
