import type { ExerciseItem } from '../types/fitness';

const SEED_TIMESTAMP = 1704067200000; // 2024-01-01T00:00:00.000Z

export const SEED_EXERCISES: ExerciseItem[] = [
  // ============================================================================
  // CHEST
  // ============================================================================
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
    id: 'seed-incline-smith-press',
    name: 'Incline Press (Smith Machine)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Position a 30° incline bench so the bar touches just below the collarbone. Keep shoulder blades pinned and control a deep stretch on the upper pecs before driving straight up.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-flat-dumbbell-press',
    name: 'Flat Bench Press (Dumbbell)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders'],
    equipment: 'Dumbbell',
    instructions:
      'Keep elbows tucked ~45° to your torso, sink dumbbells into a deep chest stretch at the bottom, and press upward in a slight converging arc.',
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
    id: 'seed-single-arm-cable-press-around',
    name: 'Single-Arm Cable Press-Around',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps'],
    equipment: 'Cable',
    instructions:
      'Set a single pulley at chest height, brace your torso upright (seated or staggered), and sweep your working arm all the way across midline into peak horizontal adduction without twisting your ribcage.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-pec-deck-flye',
    name: 'Pec Deck Flye (Machine)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Machine',
    instructions:
      'Adjust seat so arms align with mid-chest. Keep chest proud and shoulder blades against the pad, driving your inner elbows together smoothly through full horizontal adduction.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-low-to-high-cable-flye',
    name: 'Low-to-High Cable Flye',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Cable',
    instructions:
      'Set pulleys at the lowest notch and sweep handles upward and inward at ~30–45° toward upper-chest height to align directly with clavicular pec fibers.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-converging-incline-press',
    name: 'Converging Incline Press (Machine)',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Shoulders', 'Triceps'],
    equipment: 'Machine',
    instructions:
      'Adjust seat so handles sit in line with the upper chest. Control the eccentric into a deep lengthened pec stretch, pause briefly, and press through the converging arc.',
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
  {
    id: 'seed-deficit-push-up',
    name: 'Deficit Push-Up',
    primaryMuscle: 'Chest',
    secondaryMuscles: ['Triceps', 'Shoulders', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Place hands on parallettes, handles, or weight plates so your chest drops below hand level for an extended stretch, keeping glutes and core braced throughout.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // BACK
  // ============================================================================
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
    id: 'seed-weighted-chin-up',
    name: 'Weighted Chin-Up',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Core'],
    equipment: 'Bodyweight',
    instructions:
      'Take a shoulder-width supinated (palms-in) grip. Initiate by depressing the shoulder blades and driving elbows down in front of your ribs to maximize lower-lat and bicep tension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-keenan-flaps',
    name: 'Keenan Flaps (Single-Arm Lat Adduction)',
    primaryMuscle: 'Back',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Kneel or sit sideways to a high pulley with a cuff or D-handle. Keep torso completely upright and drive your elbow straight down in the frontal plane toward your hip—isolating lat adduction with minimal bicep curl.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-iliac-lat-pulldown',
    name: 'Single-Arm Iliac Lat Pulldown (Cable)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Set the cable ~45°–60° high, brace your free hand on an upright bench or rack, and pull your elbow down and slightly forward toward your iliac crest (hip) in line with lower lat fibers.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-kelso-shrugs',
    name: 'Kelso Shrugs (Chest-Supported)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Machine',
    instructions:
      'Set up on a chest-supported T-bar or incline bench with straight arms. Allow shoulder blades to protract fully forward, then retract and squeeze them together forcefully without bending the elbows.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-chest-supported-tbar-row',
    name: 'Chest-Supported T-Bar Row (Machine)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Shoulders'],
    equipment: 'Machine',
    instructions:
      'Anchor your sternum firmly to the pad. Take a wide pronated grip with elbows flared ~45°, let your upper back stretch forward at the bottom, and drive elbows back for mid-trap and rhomboid thickness.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-neutral-lat-row',
    name: 'Single-Arm Neutral Lat Row (Cable)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Sit braced facing a mid-low pulley. Keep your elbow tucked tightly against your ribs and drive it back in the sagittal plane, stopping once your humerus aligns with your torso to keep tension locked on the lats.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-chest-supported-upper-back-row',
    name: 'Chest-Supported Upper-Back Row (Machine)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders', 'Biceps'],
    equipment: 'Machine',
    instructions:
      'Use wide handles with elbows flared 45°–60°. Allow full scapular protraction on the eccentric and pull through to full scapular retraction to hammer traps, rhomboids, and rear delts.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-neutral-grip-lat-pulldown',
    name: 'Neutral-Grip Lat Pulldown (Cable)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Use a shoulder-width neutral MAG or dual-handle attachment. Pull elbows straight down in front of your torso toward your hips while keeping your ribcage stacked over your pelvis.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-straight-arm-cable-pullover',
    name: 'Straight-Arm Cable Pullover',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Triceps', 'Core'],
    equipment: 'Cable',
    instructions:
      'Hinge slightly at the hips facing a high rope or straight bar. Maintain a soft, locked elbow bend and sweep your arms in an arc from overhead down to your thighs using pure shoulder extension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-meadows-row',
    name: 'Meadows Row (Landmine)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Biceps', 'Shoulders', 'Core'],
    equipment: 'Barbell',
    instructions:
      'Stand perpendicular to the end of a landmine barbell in a staggered stance, resting your free forearm on your front thigh. Grip the thick sleeve (straps recommended) and row explosively toward your hip with a deep stretch at the bottom.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-wide-grip-chest-supported-db-row',
    name: 'Chest-Supported Row (Dumbbell)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders', 'Biceps'],
    equipment: 'Dumbbell',
    instructions:
      'Lie chest-down on a 30° incline bench. Let dumbbells hang into full scapular protraction, then row them up with elbows flared ~45° to bias the upper back without lower-back fatigue.',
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
  {
    id: 'seed-back-extension-erector',
    name: '45° Back Extension (Spinal Erector Bias)',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Glutes', 'Hamstrings'],
    equipment: 'Bodyweight',
    instructions:
      'Set the hip pad low enough to allow full spinal flexion and extension. Segmentally curl down and extend back to neutral (holding a plate or barbell for progression) to build thick spinal erectors.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-barbell-shrug',
    name: 'Barbell Shrug',
    primaryMuscle: 'Back',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Barbell',
    instructions:
      'Hold a barbell slightly wider than hip-width with a slight ~10° forward lean. Elevate your shoulders up and slightly back toward your ears, pausing 1 second at the top.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // SHOULDERS
  // ============================================================================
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
    id: 'seed-seated-smith-overhead-press',
    name: 'Seated Overhead Press (Smith Machine)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Triceps'],
    equipment: 'Machine',
    instructions:
      'Set a bench to 75°–80° inside the Smith rack. Lower the bar cleanly to chin/upper-chest height with forearms vertical, then drive overhead with maximum stability.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cuffed-cable-lateral-raise',
    name: 'Cuffed Behind-the-Back Cable Lateral Raise',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Attach a wrist cuff to a cable set at hip/wrist height so peak tension occurs in the lengthened range. Run the cable behind your thighs and abduct smoothly in the scapular plane (~30° forward) without shrugging.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cross-body-cable-y-raise',
    name: 'Cross-Body Cable Y-Raise',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Cable',
    instructions:
      'Set dual pulleys at knee-to-hip height and grab opposite cables crossed in front of you. Sweep both arms up and out into a Y along the scapular plane while keeping traps relaxed.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-machine-lateral-raise',
    name: 'Lateral Raise (Machine)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Align shoulder joints with the machine pivot and drive outward through your elbows—not your hands—to isolate the lateral delts with rock-solid stability.',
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
    id: 'seed-reverse-pec-deck',
    name: 'Reverse Pec Deck (Rear Delt Flye)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Machine',
    instructions:
      'Sit facing the pad with handles slightly below shoulder height. Sweep arms back in a ~30° downward arc while keeping shoulder blades still so the posterior delts—not the traps—do the work.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-cable-rear-delt-flye',
    name: 'Single-Arm Cable Rear Delt Flye (Cross-Body)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Cable',
    instructions:
      'Set a pulley at upper-chest height without an attachment (grab the cable ball or cuff). Pull your arm back and slightly down at ~45° to the torso while minimizing scapular retraction.',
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
  {
    id: 'seed-cable-upright-row',
    name: 'Wide-Grip Upright Row (Cable)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Cable',
    instructions:
      'Use a wide rope or EZ attachment from a low pulley. Lead with elbows out to the sides up to shoulder height to load lateral delts and upper traps comfortably.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lu-raise',
    name: 'Lu Raise (Full-ROM Lateral Raise)',
    primaryMuscle: 'Shoulders',
    secondaryMuscles: ['Back'],
    equipment: 'Dumbbell',
    instructions:
      'Raise dumbbells out to the sides, externally rotating thumbs upward once you pass shoulder height, and continue smoothly overhead until plates/dumbbells meet above your head.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // QUADRICEPS
  // ============================================================================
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
    id: 'seed-pendulum-squat',
    name: 'Pendulum Squat (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Place feet low-to-mid on the sled with heels flat. Descend all the way into full knee flexion (hamstrings covering calves) with zero spinal fatigue, then drive smoothly out of the hole.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-hack-squat',
    name: 'Hack Squat (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Keep lower back and hips glued to the pad with feet lower on the platform for maximum knee travel. Control a deep eccentric, pause briefly at bottom depth, and drive up.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-smith-squat-heel-elevated',
    name: 'Smith Machine Squat (Heel-Elevated)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Elevate heels on wedges or small plates with feet slightly ahead of the bar. Keep torso upright as knees travel far forward into deep knee flexion for high-stability quad overload.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-front-squat-barbell',
    name: 'Front Squat (Barbell)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes', 'Core', 'Back'],
    equipment: 'Barbell',
    instructions:
      'Rest the barbell across the front delts with elbows driven high. Keep torso vertical and sink deep between your heels before driving straight upward.',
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
    id: 'seed-sissy-squat',
    name: 'Sissy Squat (Weighted / Bodyweight)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Core'],
    equipment: 'Bodyweight',
    instructions:
      'Hold a rack or rail for balance, rise onto the balls of your feet, and keep hips fully extended in a straight line with your torso as you bend your knees deeply—maximizing rectus femoris stretch.',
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
  {
    id: 'seed-single-leg-extension',
    name: 'Single-Leg Extension (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Recline the backrest slightly to lengthen the rectus femoris at the hip. Pull yourself firmly into the seat and extend one leg at a time with full eccentric control.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-hip-adduction-machine',
    name: 'Hip Adduction (Machine)',
    primaryMuscle: 'Quadriceps',
    secondaryMuscles: ['Glutes'],
    equipment: 'Machine',
    instructions:
      'Adjust the start range for a deep inner-thigh stretch. Control the eccentric all the way to the stops, pause briefly, then squeeze knees together smoothly to overload the adductor magnus.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // HAMSTRINGS
  // ============================================================================
  {
    id: 'seed-seated-leg-curl',
    name: 'Seated Leg Curl (Machine)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Lock the thigh pad down as tightly as possible and hinge slightly forward—hip flexion pre-stretches the hamstrings for superior hypertrophy. Drive heels under the seat and control a slow return.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lying-leg-curl',
    name: 'Lying Leg Curl (Machine)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Calves'],
    equipment: 'Machine',
    instructions:
      'Keep hips pressed firmly into the bench throughout without letting your glutes lift. Curl smoothly through full knee flexion and lower slowly to full extension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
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
    id: 'seed-stiff-legged-deadlift',
    name: 'Stiff-Legged Deadlift (Barbell)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Back'],
    equipment: 'Barbell',
    instructions:
      'Pull each rep from a dead stop on the floor with high hips and softly unlocked knees, loading the hamstrings at peak stretch while maintaining a braced neutral spine.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-supported-single-leg-rdl',
    name: 'Supported Single-Leg RDL (Dumbbell)',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes'],
    equipment: 'Dumbbell',
    instructions:
      'Hold a dumbbell in one hand while bracing your opposite hand on a rack or bench for stability. Hinge hips back squarely on the working leg until you hit a deep hamstring stretch, then drive hips through.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-nordic-hamstring-curl',
    name: 'Nordic Hamstring Curl',
    primaryMuscle: 'Hamstrings',
    secondaryMuscles: ['Glutes', 'Calves'],
    equipment: 'Bodyweight',
    instructions:
      'Anchor your ankles firmly under a pad or partner. Keep hips extended in a straight line with your torso and resist gravity as slowly as possible through the eccentric.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // GLUTES
  // ============================================================================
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
    id: 'seed-45-degree-glute-extension',
    name: '45° Back Extension (Glute Bias)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Bodyweight',
    instructions:
      'Set the pad below hip crease, flare toes ~30° outward, round your upper back slightly with chin tucked, and hinge strictly through the hips while squeezing glutes hard at the top.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-kas-glute-bridge',
    name: 'Kas Glute Bridge (Smith Machine)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Keep shins vertical under a padded Smith bar and lower only through the top half of hip extension with slow, controlled reps to keep constant tension isolated on the glutes.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cable-glute-kickback',
    name: 'Cable Glute Kickback (Ankle Cuff)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Hamstrings'],
    equipment: 'Cable',
    instructions:
      'Attach an ankle cuff to a low pulley, hinge slightly forward holding the cable column, and sweep your working leg back and slightly outward (~30°) in line with glute max fibers without arching your lower back.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-seated-hip-abduction',
    name: 'Seated Hip Abduction (Machine)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Hinge torso slightly forward gripping the front frame, pause briefly at full hip abduction, and control the return to load the glute medius and upper glutes.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-glute-biased-smith-split-squat',
    name: 'Glute-Biased Split Squat (Smith Machine)',
    primaryMuscle: 'Glutes',
    secondaryMuscles: ['Quadriceps', 'Hamstrings'],
    equipment: 'Machine',
    instructions:
      'Take a slightly longer stance with a forward torso lean and nearly vertical front shin. Sit hips back and down deeply to bias glute max stretch at the bottom, then drive through the front heel.',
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

  // ============================================================================
  // CALVES
  // ============================================================================
  {
    id: 'seed-standing-calf-raise',
    name: 'Standing Calf Raise (Machine)',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Keep knees straight, lower heels into a full 2-second stretch at the bottom to eliminate Achilles bounce, then press smoothly onto the balls of your feet.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-leg-press-calf-raise',
    name: 'Straight-Leg Calf Raise (Leg Press)',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Place balls of feet on the bottom edge of a leg press sled with knees locked softly straight. Pause 2 seconds in the deep bottom stretch on every rep to maximize gastrocnemius hypertrophy.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-smith-standing-calf-raise',
    name: 'Standing Calf Raise (Smith Machine)',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Stand with balls of feet on a stable block or stacked plates beneath the Smith bar. Lower into a full stretched pause at the bottom, then drive cleanly up without bouncing.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-seated-calf-raise',
    name: 'Seated Calf Raise (Machine)',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'With knees bent at 90° to isolate the soleus, sink heels into a deep bottom stretch for a full beat before driving upward smoothly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-tibialis-raise',
    name: 'Tibialis Raise',
    primaryMuscle: 'Calves',
    secondaryMuscles: [],
    equipment: 'Bodyweight',
    instructions:
      'Lean back against a wall with heels 1–2 feet forward (or load a tib bar) and pull your toes forcefully toward your shins with straight knees to strengthen the tibialis anterior.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // BICEPS
  // ============================================================================
  {
    id: 'seed-bayesian-cable-curl',
    name: 'Bayesian Cable Curl (Single-Arm)',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Step forward facing away from a low pulley so your working upper arm sits slightly behind your torso. Keep your elbow fixed in space and curl smoothly to overload the biceps at long muscle lengths.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-preacher-curl-machine',
    name: 'Preacher Curl (Machine / Pad)',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'Machine',
    instructions:
      'Lock triceps flat against the preacher pad with shoulders relaxed. Lower slowly to near-full extension where tension peaks, then curl cleanly without lifting elbows off the pad.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-cable-preacher-curl',
    name: 'Single-Arm Cable Preacher Curl',
    primaryMuscle: 'Biceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Place a steep incline bench in front of a low-to-mid cable and drape your working arm over the backrest. Curl with constant cable tension matching your bicep leverage from full extension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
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
    id: 'seed-cross-body-cable-hammer-curl',
    name: 'Cross-Body Cable Hammer Curl',
    primaryMuscle: 'Forearms',
    secondaryMuscles: ['Biceps'],
    equipment: 'Cable',
    instructions:
      'Use a neutral grip on a low pulley (rope end or handle) and curl slightly across the front of your torso to hit the brachioradialis and brachialis with smooth cable tension.',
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
  // ============================================================================
  // FOREARMS
  // ============================================================================
  {
    id: 'seed-reverse-ez-bar-curl',
    name: 'Reverse-Grip Curl (EZ Bar)',
    primaryMuscle: 'Forearms',
    secondaryMuscles: ['Biceps'],
    equipment: 'EZ Bar',
    instructions:
      'Grip the EZ bar with palms facing down (pronated) and wrists neutral. Curl smoothly to target the brachioradialis, brachialis, and forearm extensors.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-seated-wrist-curl',
    name: 'Seated Wrist Curl (Dumbbell)',
    primaryMuscle: 'Forearms',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    instructions:
      'Rest forearms flat on a bench or thighs with palms up. Let dumbbells roll gently into the fingertips at the bottom, then curl fingers and wrists up cleanly for forearm flexor hypertrophy.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-behind-back-cable-wrist-curl',
    name: 'Behind-the-Back Cable Wrist Curl',
    primaryMuscle: 'Forearms',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Stand facing away from a low pulley holding a straight bar behind your glutes. Let the bar roll down your fingers, then curl your wrists up smoothly under constant cable tension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-reverse-wrist-curl-dumbbell',
    name: 'Reverse Wrist Curl (Dumbbell)',
    primaryMuscle: 'Forearms',
    secondaryMuscles: [],
    equipment: 'Dumbbell',
    instructions:
      'Rest forearms on a bench with palms facing down. Extend your wrists upward under control to build thick forearm extensors and wrist stability.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-farmers-walk-heavy',
    name: "Farmer's Walk (Heavy Carry)",
    primaryMuscle: 'Forearms',
    secondaryMuscles: ['Back', 'Core'],
    equipment: 'Dumbbell',
    instructions:
      'Pick up heavy dumbbells or kettlebells at your sides, lock your shoulders down and back, brace your core, and walk briskly with tight crushing grip.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // NECK
  // ============================================================================
  {
    id: 'seed-neck-flexion-plate',
    name: 'Neck Flexion (Plate / Bench)',
    primaryMuscle: 'Neck',
    secondaryMuscles: [],
    equipment: 'Other',
    instructions:
      'Lie supine on a flat bench with your head hanging just past the edge. Hold a light cushioned plate on your forehead, lower under control, and curl your chin toward your chest smoothly.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-neck-extension-harness',
    name: 'Neck Extension (Harness / Plate)',
    primaryMuscle: 'Neck',
    secondaryMuscles: ['Back'],
    equipment: 'Other',
    instructions:
      'Using a head harness or cushioned plate while prone on a bench, lower your chin smoothly and extend the back of your head upward with strict, controlled tempo.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-lateral-neck-flexion',
    name: 'Lateral Neck Flexion (Side-Lying Plate)',
    primaryMuscle: 'Neck',
    secondaryMuscles: [],
    equipment: 'Other',
    instructions:
      'Lie on your side on a bench with your head supported off the edge and a light cushioned plate on the side of your head. Flex laterally ear-to-shoulder cleanly on both sides.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // TRICEPS
  // ============================================================================
  {
    id: 'seed-cuffed-cross-body-tricep-extension',
    name: 'Single-Arm Cross-Body Tricep Extension (Cuffed)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Attach a wrist cuff to a high pulley and stand slightly angled. Keep your upper arm fixed ~30° out from your torso in line with your natural elbow carry angle and extend cleanly down and across with zero shoulder drift.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-jm-press-smith',
    name: 'JM Press (Smith Machine)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest', 'Shoulders'],
    equipment: 'Machine',
    instructions:
      'Take a shoulder-width grip on a flat Smith bench. Lower the bar toward your chin/upper neck by flexing the elbows forward while keeping forearms angled back, then press straight up to lockout.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-katana-tricep-extension',
    name: 'Katana Overhead Tricep Extension (Dual Cable)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Face away from two low-to-mid cables crossed behind your shoulders. Keep elbows angled slightly outward along the scapular plane and extend both arms cleanly overhead for peak long-head stretch.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-single-arm-overhead-cable-extension',
    name: 'Single-Arm Overhead Tricep Extension (Cable)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Set a pulley at hip height facing away, lift one arm overhead with elbow pointing forward-up, and extend cleanly through full elbow flexion/extension for unilateral long-head bias.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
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
  {
    id: 'seed-close-grip-bench-press',
    name: 'Close-Grip Bench Press (Barbell)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest', 'Shoulders'],
    equipment: 'Barbell',
    instructions:
      'Grip the bar at shoulder width, keep elbows tucked close to your ribs on the descent to the lower chest, and drive strongly through lockout.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-tricep-dip-machine',
    name: 'Dip Machine (Tricep Bias)',
    primaryMuscle: 'Triceps',
    secondaryMuscles: ['Chest', 'Shoulders'],
    equipment: 'Machine',
    instructions:
      'Keep your torso upright against the backrest with elbows close to your sides. Control a deep stretch at the top and press handles smoothly down to full elbow extension.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },

  // ============================================================================
  // CORE & FULL BODY
  // ============================================================================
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
  {
    id: 'seed-ab-wheel-rollout',
    name: 'Ab Wheel Rollout',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Back', 'Shoulders'],
    equipment: 'Other',
    instructions:
      'Start kneeling with glutes squeezed and pelvis tucked (posterior tilt). Roll out as far as you can hold a braced spine without sagging the lower back, then pull back through your abs.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-decline-weighted-crunch',
    name: 'Decline Weighted Crunch',
    primaryMuscle: 'Core',
    secondaryMuscles: [],
    equipment: 'Bodyweight',
    instructions:
      'Lock ankles on a decline bench holding a plate or dumbbell at your chest. Focus on rounding your thoracic and lumbar spine smoothly rather than hinging up with a flat back.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-pallof-press',
    name: 'Pallof Press (Cable)',
    primaryMuscle: 'Core',
    secondaryMuscles: [],
    equipment: 'Cable',
    instructions:
      'Stand sideways to a chest-height cable, pull the handle to your sternum, and press straight forward while resisting any rotational pull from the stack.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-dragon-flag',
    name: 'Dragon Flag',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Full Body'],
    equipment: 'Bodyweight',
    instructions:
      'Grip the bench behind your head, lift your entire body onto your upper back, and lower your torso and legs together as one rigid lever under slow eccentric control.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-cable-woodchopper',
    name: 'Cable Woodchopper',
    primaryMuscle: 'Core',
    secondaryMuscles: ['Shoulders'],
    equipment: 'Cable',
    instructions:
      'Stand sideways to a high or mid pulley with arms extended. Rotate forcefully through your obliques and thoracic spine across your body while keeping hips anchored and lower back braced.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
  {
    id: 'seed-farmers-carry',
    name: "Farmer's Carry (Dumbbell)",
    primaryMuscle: 'Full Body',
    secondaryMuscles: ['Core', 'Back'],
    equipment: 'Dumbbell',
    instructions:
      'Pick up heavy dumbbells or handles, pack your shoulder blades slightly down and back, brace your trunk tightly, and walk briskly with short, controlled steps without leaning side to side.',
    isCustom: false,
    createdAt: SEED_TIMESTAMP,
  },
];
