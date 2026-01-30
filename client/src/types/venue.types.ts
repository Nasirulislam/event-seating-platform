export type SeatStatus = 'available' | 'reserved' | 'sold' | 'held';

export interface Seat {
  id: string;
  col: number;
  x: number;
  y: number;
  priceTier: number;
  status: SeatStatus;
}

export interface Row {
  id: string;
  seats: Seat[];
}

export interface Transform {
  x: number;
  y: number;
  scale: number;
}

export interface MapDimensions {
  width: number;
  height: number;
}

export interface Section {
  id: string;
  name: string;
  rows: Row[];
  transform: Transform;
}

export interface Venue {
  id: string;
  name: string;
  sections: Section[];
  dimensions: MapDimensions;
}
