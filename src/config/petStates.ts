export type PetState =
  | 'idle'
  | 'running-right'
  | 'running-left'
  | 'waving'
  | 'jumping'
  | 'failed'
  | 'waiting'
  | 'running'
  | 'review'

export interface PetStateConfig {
  row: number
  frames: number
  durations: number[]
}

export const CELL_WIDTH = 192
export const CELL_HEIGHT = 208
export const ATLAS_COLUMNS = 8
export const ATLAS_ROWS = 9

export const PET_STATES: Record<PetState, PetStateConfig> = {
  idle: {
    row: 0,
    frames: 6,
    durations: [280, 110, 110, 140, 140, 320]
  },
  'running-right': {
    row: 1,
    frames: 8,
    durations: [120, 120, 120, 120, 120, 120, 120, 220]
  },
  'running-left': {
    row: 2,
    frames: 8,
    durations: [120, 120, 120, 120, 120, 120, 120, 220]
  },
  waving: {
    row: 3,
    frames: 4,
    durations: [140, 140, 140, 280]
  },
  jumping: {
    row: 4,
    frames: 5,
    durations: [140, 140, 140, 140, 280]
  },
  failed: {
    row: 5,
    frames: 8,
    durations: [140, 140, 140, 140, 140, 140, 140, 240]
  },
  waiting: {
    row: 6,
    frames: 6,
    durations: [150, 150, 150, 150, 150, 260]
  },
  running: {
    row: 7,
    frames: 6,
    durations: [120, 120, 120, 120, 120, 220]
  },
  review: {
    row: 8,
    frames: 6,
    durations: [150, 150, 150, 150, 150, 280]
  }
}
