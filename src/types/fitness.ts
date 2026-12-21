export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Neck'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Core'
  | 'Full Body';

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  'Chest',
  'Back',
  'Shoulders',
  'Neck',
  'Quadriceps',
  'Hamstrings',
  'Glutes',
  'Calves',
  'Biceps',
  'Triceps',
  'Forearms',
  'Core',
  'Full Body',
] as const;

export type EquipmentType =
  | 'Barbell'
  | 'Dumbbell'
  | 'Machine'
  | 'Cable'
  | 'Bodyweight'
  | 'Kettlebell'
  | 'EZ Bar'
  | 'Other';

export const EQUIPMENT_TYPES: readonly EquipmentType[] = [
  'Barbell',
  'Dumbbell',
  'Machine',
  'Cable',
  'Bodyweight',
  'Kettlebell',
  'EZ Bar',
  'Other',
] as const;

export type SetType = 'normal' | 'warmup' | 'drop';

export interface ExerciseItem {
  id: string;
  name: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  equipment: EquipmentType;
  instructions: string;
  isCustom: boolean;
  createdAt: number;
  createdByUserId?: string;
  forgerName?: string;
  forgerUsername?: string;
}

export interface SetEntry {
  id: string;
  weightKg: number | null;
  reps: number | null;
  setType: SetType;
  completed: boolean;
  completedAt?: number;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  equipment: EquipmentType;
  notes?: string;
  /** Optional grouping label (e.g. "A", "B") linking exercises into a superset or giant set. */
  supersetGroup?: string;
  sets: SetEntry[];
}

export interface WorkoutSession {
  id: string;
  title: string;
  startedAt: number;
  finishedAt: number | null;
  notes?: string;
  exercises: WorkoutExercise[];
}

export interface PreviousSetSummary {
  weightKg: number;
  reps: number;
  setType: SetType;
}

export interface LastExercisePerformance {
  workoutId: string;
  workoutDate: number;
  sets: PreviousSetSummary[];
}

export interface RestTimerState {
  durationSec: number;
  remainingSec: number;
  endTimeMs: number | null;
  status: 'idle' | 'running' | 'paused' | 'completed';
  muted: boolean;
}

export interface WarScrollExercise {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroup;
  equipment: EquipmentType;
  targetSets: number;
  targetReps?: string;
}

export interface WarScroll {
  id: string;
  name: string;
  tag: string;
  description?: string;
  exercises: WarScrollExercise[];
  isPreset?: boolean;
  createdAt: number;
}

export type AppTab = 'workout' | 'exercises' | 'history' | 'reports' | 'agora';
