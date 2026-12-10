import type { ExerciseItem } from '../types/fitness';

const SEED_TIMESTAMP = 1704067200000; // 2024-01-01T00:00:00.000Z

export const SEED_EXERCISES: ExerciseItem[] = [
  // CHEST
  {
    id: 'seed-bench-press-barbell',
    name: 'Bench Press (Barbell)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    equipment: 'Barbell',
    instructions:
      'Retract shoulder blades into the bench, plant feet firmly, lower the bar under control to mid-chest, and press upward to full lockout.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-incline-dumbbell-press',
    name: 'Incline Bench Press (Dumbbell)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Set the bench to a 30° incline. Lower dumbbells beside your upper chest with elbows at ~45°, then drive them up without clanging them together.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cable-chest-fly',
    name: 'Cable Chest Fly',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Cable',
    instructions:
      'Set pulleys at chest height, step forward with a slight bend in the elbows, and sweep your hands together in a wide arc until your pecs fully contract.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-chest-dips',
    name: 'Chest Dips',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    equipment: 'Bodyweight',
    instructions:
      'Lean torso slightly forward on parallel bars, lower until shoulders are just below elbows, and press back up strongly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-machine-chest-press',
    name: 'Chest Press (Machine)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    equipment: 'Machine',
    instructions:
      'Adjust seat height so handles align with mid-chest. Keep shoulder blades back against the pad and press smoothly to near lockout.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // BACK
  {
    id: 'seed-pull-up',
    name: 'Pull Up',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Grip the bar slightly wider than shoulder-width with palms facing away. Pull your chest toward the bar by driving elbows down, then lower to a dead hang.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-barbell-row',
    name: 'Bent Over Row (Barbell)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Hamstrings'],
    equipment: 'Barbell',
    instructions:
      'Hinge at the hips with a flat back at ~45°. Row the barbell toward your lower ribs, pause briefly at the top, and lower with control.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lat-pulldown',
    name: 'Lat Pulldown (Cable)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Lock thighs under the pad, grip the bar slightly wider than shoulders, and pull down to your upper chest while keeping your chest lifted.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-seated-cable-row',
    name: 'Seated Cable Row',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Shoulders'],
    equipment: 'Cable',
    instructions:
      'Sit tall with knees slightly bent. Pull the handle to your mid-torso while squeezing your shoulder blades together, avoiding excessive torso swing.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-dumbbell-row',
    name: 'Single-Arm Row (Dumbbell)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Brace one hand and knee on a flat bench. Pull the dumbbell toward your hip in a slight arc, focusing on driving the elbow back.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-deadlift-barbell',
    name: 'Deadlift (Barbell)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Full Body'],
    equipment: 'Barbell',
    instructions:
      'Stand with midfoot under the bar, hinge and grip just outside your knees. Brace your core, take slack out of the bar, and drive the floor away to stand tall.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // SHOULDERS
  {
    id: 'seed-overhead-press-barbell',
    name: 'Overhead Press (Barbell)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Brace glutes and abs with the bar resting on your front delts. Press straight overhead, clearing your chin and locking out over midfoot.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-seated-dumbbell-shoulder-press',
    name: 'Seated Shoulder Press (Dumbbell)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps'],
    equipment: 'Dumbbell',
    instructions:
      'Sit upright against a high-incline bench. Press dumbbells from ear level overhead in a smooth path without arching your lower back.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lateral-raise-dumbbell',
    name: 'Lateral Raise (Dumbbell)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    instructions:
      'With a slight bend in your elbows, raise dumbbells out to the sides until arms are parallel with the floor, then lower slowly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-face-pull',
    name: 'Face Pull (Cable)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Cable',
    instructions:
      'Set rope at upper-chest to forehead height. Pull handles toward your face while flaring elbows high and externally rotating your shoulders.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // QUADRICEPS
  {
    id: 'seed-back-squat-barbell',
    name: 'Squat (Barbell)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Brace your trunk with the bar secure across your upper back. Sit down between your hips until thighs are at least parallel, then drive up evenly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-leg-press',
    name: 'Leg Press (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Place feet shoulder-width on the sled, unlock safeties, lower the platform under control without lifting your lower back off the pad, and press back up.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-bulgarian-split-squat',
    name: 'Bulgarian Split Squat (Dumbbell)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    equipment: 'Dumbbell',
    instructions:
      'Elevate rear foot on a bench behind you. Lower your back knee straight toward the floor while keeping the front shin stable, then drive through the front foot.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-leg-extension',
    name: 'Leg Extension (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Align knee joint with the machine pivot and pad just above ankles. Extend knees fully, squeeze quads for a beat, and lower slowly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // HAMSTRINGS
  {
    id: 'seed-romanian-deadlift-barbell',
    name: 'Romanian Deadlift (Barbell)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Back'],
    equipment: 'Barbell',
    instructions:
      'Keep a soft bend in the knees and push your hips straight back as the bar glides close to your legs until you feel a deep hamstring stretch, then thrust hips forward.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lying-leg-curl',
    name: 'Seated / Lying Leg Curl (Machine)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Keep hips pinned to the pad and curl the weight through a full range of motion, pausing at peak contraction before controlling the eccentric.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // GLUTES
  {
    id: 'seed-hip-thrust-barbell',
    name: 'Hip Thrust (Barbell)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings', 'Quadriceps'],
    equipment: 'Barbell',
    instructions:
      'Rest upper back on a bench with a padded bar over your hips. Drive through heels until thighs and torso form a straight line, tucking chin and squeezing glutes.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-kettlebell-swing',
    name: 'Kettlebell Swing',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings', 'Core', 'Full Body'],
    equipment: 'Kettlebell',
    instructions:
      'Hike the kettlebell back between your thighs and snap your hips explosively forward to float the bell to chest height with straight arms.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // CALVES
  {
    id: 'seed-standing-calf-raise',
    name: 'Standing Calf Raise (Machine)',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Lower heels into a full stretch at the bottom for 1–2 seconds, then press up onto the balls of your feet and squeeze at the top.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // BICEPS
  {
    id: 'seed-ez-bar-curl',
    name: 'Bicep Curl (EZ Bar)',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'EZ Bar',
    instructions:
      'Keep elbows tucked near your sides and curl the EZ bar smoothly toward shoulder height without swinging your torso.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-hammer-curl-dumbbell',
    name: 'Hammer Curl (Dumbbell)',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    instructions:
      'Hold dumbbells with a neutral (palms-in) grip and curl toward your shoulders while keeping wrists straight and upper arms still.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-incline-dumbbell-curl',
    name: 'Incline Curl (Dumbbell)',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    instructions:
      'Recline on a 45° incline bench so arms hang behind your torso. Curl dumbbells up with palms facing forward to emphasize the long head of the biceps.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // TRICEPS
  {
    id: 'seed-tricep-pushdown-cable',
    name: 'Tricep Pushdown (Cable)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Pin elbows at your sides and press the rope or bar down until arms are completely straight, flexing triceps hard at the bottom.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-skullcrusher-ez-bar',
    name: 'Skullcrusher (EZ Bar)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'EZ Bar',
    instructions:
      'Lie flat holding the EZ bar above your upper chest. Hinge at the elbows to lower the bar just behind your forehead, then extend smoothly back up.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-overhead-cable-tricep-extension',
    name: 'Overhead Tricep Extension (Cable)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Face away from a low or mid pulley holding a rope overhead. Keep elbows pointed forward and extend forearms until fully locked out.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // CORE & FULL BODY
  {
    id: 'seed-hanging-leg-raise',
    name: 'Hanging Leg Raise',
    primaryMuscle: 'Core',
    secondaryMuscles: [],
    equipment: 'Bodyweight',
    instructions:
      'Hang from a pull-up bar with minimal swing. Curl your pelvis upward and raise knees or straight legs toward your chest under control.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cable-crunch',
    name: 'Cable Crunch',
    primaryMuscle: 'Core',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Kneel below a high rope attachment, hold handles beside your temples, and flex your spine downward toward your thighs rather than hinging at the hips.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
];
