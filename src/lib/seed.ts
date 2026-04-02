import { getDb, generateId } from './db';

export function seedIfEmpty() {
  const db = getDb();
  const count = db.prepare('SELECT COUNT(*) as c FROM exercises').get() as { c: number };
  if (count.c > 0) return;

  seedExercises(db);
  seedWorkoutsAndSets(db);
  seedCheckins(db);
  seedPRs(db);
}

function seedExercises(db: ReturnType<typeof getDb>) {
  const insert = db.prepare(`
    INSERT INTO exercises (id, name, category, equipment, muscle_primary, muscle_secondary, injury_flags, injury_safe_notes, instructions, is_pt_exercise)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const exercises: Array<[string, string, string, string, string, string | null, string, string | null, string, number]> = [
    // PUSH exercises
    ['ex-landmine-press', 'Landmine Press', 'push', 'landmine', 'Chest', 'Shoulders, Triceps', '[]', 'Excellent shoulder-friendly pressing option. Arc path reduces AC joint stress.', '1. Set up barbell in landmine attachment\n2. Stand facing the end of the bar\n3. Press the bar up and forward at an angle\n4. Control the descent\n5. Keep core braced throughout', 0],
    ['ex-cable-chest-press', 'Cable Chest Press', 'push', 'cable', 'Chest', 'Shoulders, Triceps', '[]', 'Constant tension, easy on joints. Set cables at chest height.', '1. Set cables at chest height\n2. Step forward for tension\n3. Press handles forward\n4. Squeeze chest at full extension\n5. Slowly return to start', 0],
    ['ex-machine-chest-press', 'Machine Chest Press', 'push', 'machine', 'Chest', 'Shoulders, Triceps', '[]', 'Fixed path reduces joint stress. Good for controlled pressing.', '1. Adjust seat height so handles are at chest level\n2. Grip handles firmly\n3. Press forward to full extension\n4. Control the return slowly', 0],
    ['ex-cable-lateral-raise', 'Cable Lateral Raise', 'push', 'cable', 'Shoulders', 'Traps', '["bilateral_ac"]', 'Keep weight LIGHT (5-15 lbs). Stop at shoulder height, no higher. Pain = stop.', '1. Stand beside cable machine, low pulley\n2. Grip handle with far hand\n3. Raise arm to side, stopping at shoulder height\n4. Keep slight bend in elbow\n5. Lower slowly', 0],
    ['ex-db-lateral-raise', 'DB Lateral Raise (Light)', 'push', 'dumbbell', 'Shoulders', 'Traps', '["bilateral_ac"]', 'Max 15 lbs. Raise to side only (scapular plane), NOT overhead. Stop immediately if AC joint pain.', '1. Hold light dumbbells at sides\n2. Raise arms to sides in scapular plane\n3. Stop at shoulder height\n4. Lower with control\n5. Keep thumbs slightly up', 0],
    ['ex-pushups', 'Push-ups (Modified)', 'push', 'bodyweight', 'Chest', 'Shoulders, Triceps, Core', '[]', 'Can modify with incline to reduce load. Hands slightly wider than shoulders.', '1. Start in plank position (or incline for less load)\n2. Lower chest toward ground\n3. Keep elbows at 45 degrees\n4. Push back up\n5. Maintain neutral spine throughout', 0],
    ['ex-dips', 'Dips (Bodyweight)', 'push', 'bodyweight', 'Chest', 'Shoulders, Triceps', '["bilateral_ac"]', 'Bodyweight ONLY — no added weight. Slight forward lean for chest emphasis. Stop if shoulder pain.', '1. Support body on parallel bars\n2. Lean slightly forward\n3. Lower body by bending elbows\n4. Descend until upper arms parallel to ground\n5. Press back up', 0],
    ['ex-overhead-press', 'Overhead Press', 'push', 'barbell', 'Shoulders', 'Triceps, Upper Chest', '["bilateral_ac","cervical_disc","cervical_arthritis"]', null, '1. Grip bar at shoulder width\n2. Press bar overhead\n3. Lock out at top\n4. Lower with control', 0],
    ['ex-bench-press', 'Bench Press', 'push', 'barbell', 'Chest', 'Shoulders, Triceps', '["bilateral_ac"]', null, '1. Lie on bench\n2. Grip bar wider than shoulders\n3. Lower to chest\n4. Press up to lockout', 0],
    ['ex-incline-press', 'Incline Dumbbell Press', 'push', 'dumbbell', 'Upper Chest', 'Shoulders, Triceps', '["bilateral_ac"]', null, '1. Set bench to 30-45 degrees\n2. Press dumbbells up from shoulders\n3. Lower with control', 0],
    ['ex-landmine-single', 'Single-Arm Landmine Press', 'push', 'landmine', 'Chest', 'Shoulders, Core', '[]', 'Great unilateral pressing option. Keep core tight.', '1. Stand in split stance facing landmine\n2. Hold end of bar at shoulder\n3. Press up and forward with one arm\n4. Lower with control\n5. Complete all reps then switch sides', 0],

    // PULL exercises
    ['ex-cable-row-seated', 'Seated Cable Row', 'pull', 'cable', 'Back', 'Biceps, Rear Delts', '[]', 'Excellent for back development. Keep spine neutral.', '1. Sit at cable row station\n2. Grip handle with both hands\n3. Pull handle to lower chest/upper abdomen\n4. Squeeze shoulder blades together\n5. Slowly extend arms back', 0],
    ['ex-cable-row-standing', 'Standing Cable Row', 'pull', 'cable', 'Back', 'Biceps, Rear Delts, Core', '[]', 'Adds core engagement. Keep hips square.', '1. Stand facing cable machine\n2. Set pulley at chest height\n3. Pull handle to chest\n4. Squeeze shoulder blades\n5. Return with control', 0],
    ['ex-cable-row-single', 'Single-Arm Cable Row', 'pull', 'cable', 'Back', 'Biceps, Core', '[]', 'Great for addressing imbalances. Anti-rotation benefit.', '1. Stand sideways to cable machine\n2. Pull handle to side of ribcage\n3. Resist rotation through core\n4. Squeeze shoulder blade back\n5. Slowly return', 0],
    ['ex-machine-row', 'Machine Row', 'pull', 'machine', 'Back', 'Biceps, Rear Delts', '[]', 'Fixed path is joint-friendly. Good for isolating back.', '1. Adjust chest pad and seat height\n2. Grip handles\n3. Pull back squeezing shoulder blades\n4. Return slowly to start', 0],
    ['ex-lat-pulldown', 'Lat Pulldown', 'pull', 'cable', 'Lats', 'Biceps, Rear Delts', '[]', 'Pull to upper chest, not behind neck. Lean back slightly.', '1. Grip bar wider than shoulders\n2. Lean back slightly\n3. Pull bar to upper chest\n4. Squeeze lats at bottom\n5. Slowly extend arms up', 0],
    ['ex-face-pulls', 'Face Pulls', 'pull', 'cable', 'Rear Delts', 'Rotator Cuff, Upper Back', '[]', 'Essential for scapular health. Light weight, high reps.', '1. Set cable at face height with rope attachment\n2. Pull rope toward face\n3. Separate hands at end, pulling apart\n4. Squeeze rear delts and upper back\n5. Return slowly', 0],
    ['ex-band-pull-aparts', 'Band Pull-Aparts', 'pull', 'band', 'Rear Delts', 'Rhomboids, Rotator Cuff', '[]', 'Daily movement for scapular health. Use light band.', '1. Hold band at arms length in front of chest\n2. Pull band apart by squeezing shoulder blades\n3. Hold briefly at full stretch\n4. Return slowly\n5. Keep arms at shoulder height', 0],
    ['ex-cable-pulldown', 'Cable Straight-Arm Pulldown', 'pull', 'cable', 'Lats', 'Teres Major, Core', '[]', 'Great lat isolation without bicep involvement.', '1. Stand facing cable with rope at top\n2. Keep arms straight with slight elbow bend\n3. Pull rope down in arc to thighs\n4. Squeeze lats at bottom\n5. Return slowly', 0],
    ['ex-db-row', 'Dumbbell Row (Supported)', 'pull', 'dumbbell', 'Back', 'Biceps, Rear Delts', '[]', 'Use bench for support to protect spine. Keep back flat.', '1. Place one hand and knee on bench\n2. Hold dumbbell in free hand\n3. Row dumbbell to hip\n4. Squeeze shoulder blade at top\n5. Lower with control', 0],
    ['ex-inverted-row', 'Inverted Rows', 'pull', 'bodyweight', 'Back', 'Biceps, Rear Delts, Core', '[]', 'Great bodyweight pulling option. Adjust angle for difficulty.', '1. Set bar at waist height on smith machine or rack\n2. Hang underneath with arms extended\n3. Pull chest to bar\n4. Squeeze shoulder blades together\n5. Lower with control', 0],
    ['ex-upright-row', 'Upright Row', 'pull', 'barbell', 'Shoulders', 'Traps', '["bilateral_ac","cervical_disc"]', null, '1. Grip barbell narrow\n2. Pull bar up along body\n3. Raise to chin level\n4. Lower with control', 0],
    ['ex-pullups', 'Pull-ups', 'pull', 'bodyweight', 'Lats', 'Biceps, Core', '[]', 'If tolerated. Use assisted machine if needed. Stop if neck or shoulder pain.', '1. Grip bar with palms forward\n2. Hang with arms fully extended\n3. Pull body up until chin over bar\n4. Lower with control', 0],

    // LEGS exercises
    ['ex-leg-press', 'Leg Press', 'legs', 'machine', 'Quads', 'Glutes, Hamstrings', '[]', 'Avoid locking out knees. Moderate depth only — no deep flexion.', '1. Sit in leg press machine\n2. Place feet shoulder-width on platform\n3. Lower platform with control (not past 90 degrees)\n4. Press back up without locking knees', 0],
    ['ex-leg-curl', 'Leg Curl', 'legs', 'machine', 'Hamstrings', null, '[]', 'Great isolation for hamstrings. No spinal loading.', '1. Lie face down on leg curl machine\n2. Hook ankles under pad\n3. Curl weight up by bending knees\n4. Squeeze hamstrings at top\n5. Lower slowly', 0],
    ['ex-leg-extension', 'Leg Extension', 'legs', 'machine', 'Quads', null, '["right_knee_meniscus"]', 'Use moderate weight only. Stop before full lockout if knee discomfort. Partial range OK.', '1. Sit in leg extension machine\n2. Hook ankles under pad\n3. Extend legs upward\n4. Do not slam into lockout\n5. Lower with control', 0],
    ['ex-rdl', 'Romanian Deadlift', 'legs', 'barbell', 'Hamstrings', 'Glutes, Lower Back', '[]', 'Keep bar close to body. Neutral spine throughout. Moderate weight.', '1. Hold barbell at hip level\n2. Push hips back with soft knees\n3. Lower bar along legs to mid-shin\n4. Maintain neutral spine\n5. Drive hips forward to stand', 0],
    ['ex-hip-thrust', 'Hip Thrust', 'legs', 'barbell', 'Glutes', 'Hamstrings', '[]', 'Excellent glute builder. No spinal compression.', '1. Sit with upper back against bench\n2. Roll barbell over hips\n3. Drive hips up to full extension\n4. Squeeze glutes at top\n5. Lower with control', 0],
    ['ex-cable-pull-through', 'Cable Pull-Through', 'legs', 'cable', 'Glutes', 'Hamstrings', '[]', 'Great hip hinge pattern with constant tension.', '1. Stand facing away from low cable\n2. Reach between legs to grab rope\n3. Hinge at hips with soft knees\n4. Drive hips forward to stand\n5. Squeeze glutes at top', 0],
    ['ex-step-ups', 'Step-ups (Low, Bodyweight)', 'legs', 'bodyweight', 'Quads', 'Glutes', '["right_ankle","right_knee_meniscus"]', 'Low step height (8-12 inches). Bodyweight only. Lead with left leg if right ankle/knee symptomatic.', '1. Stand facing low step\n2. Step up with one foot\n3. Drive through heel to stand\n4. Step down with control\n5. Complete all reps then switch', 0],
    ['ex-squat', 'Barbell Back Squat', 'legs', 'barbell', 'Quads', 'Glutes, Hamstrings', '["cervical_disc","right_knee_meniscus"]', null, '1. Bar on upper back\n2. Squat to depth\n3. Drive up through heels', 0],
    ['ex-goblet-squat', 'Goblet Squat', 'legs', 'dumbbell', 'Quads', 'Glutes, Core', '["right_knee_meniscus"]', 'Partial range only — no deeper than 90 degrees. Stop if knee pain.', '1. Hold dumbbell at chest\n2. Squat to parallel or slightly above\n3. Keep chest up and core tight\n4. Drive up through heels', 0],
    ['ex-calf-raise', 'Standing Calf Raise', 'legs', 'machine', 'Calves', null, '[]', 'Good for ankle rehab progression. Both legs preferred.', '1. Stand on calf raise machine\n2. Rise up on toes\n3. Hold briefly at top\n4. Lower slowly for full stretch', 0],
    ['ex-walking-lunge', 'Walking Lunges', 'legs', 'dumbbell', 'Quads', 'Glutes, Hamstrings', '["right_knee_meniscus","right_ankle"]', null, '1. Step forward into lunge\n2. Lower back knee toward ground\n3. Push off front foot to next step', 0],
    ['ex-db-rdl', 'Dumbbell RDL', 'legs', 'dumbbell', 'Hamstrings', 'Glutes, Lower Back', '[]', 'Lighter option than barbell RDL. Same form applies.', '1. Hold dumbbells at sides\n2. Push hips back with soft knees\n3. Lower dumbbells along legs\n4. Maintain neutral spine\n5. Return to standing', 0],

    // CORE exercises
    ['ex-dead-bugs', 'Dead Bugs', 'core', 'bodyweight', 'Core', 'Hip Flexors', '[]', 'Excellent for core stability without spinal loading.', '1. Lie on back, arms up, knees at 90 degrees\n2. Lower opposite arm and leg slowly\n3. Keep lower back pressed into floor\n4. Return to start\n5. Alternate sides', 0],
    ['ex-pallof-press', 'Pallof Press', 'core', 'cable', 'Core', 'Obliques', '[]', 'Anti-rotation exercise. Great for functional core strength.', '1. Stand sideways to cable machine at chest height\n2. Hold handle at chest\n3. Press handles straight out\n4. Resist rotation\n5. Hold 2-3 seconds, return', 0],
    ['ex-cable-woodchop', 'Cable Woodchops', 'core', 'cable', 'Obliques', 'Core', '[]', 'Controlled rotation. Keep arms extended.', '1. Set cable high (or low for reverse)\n2. Stand sideways to machine\n3. Pull cable diagonally across body\n4. Rotate through torso, not arms\n5. Return with control', 0],
    ['ex-plank', 'Plank', 'core', 'bodyweight', 'Core', 'Shoulders', '[]', 'Keep spine neutral. No sagging or piking.', '1. Forearm plank position\n2. Body in straight line\n3. Engage core and glutes\n4. Hold for prescribed time\n5. Breathe steadily', 0],
    ['ex-side-plank', 'Side Plank', 'core', 'bodyweight', 'Obliques', 'Core, Hip', '[]', 'Start with short holds if needed. Build up duration.', '1. Lie on side, forearm on ground\n2. Stack feet or stagger\n3. Lift hips to straight line\n4. Hold for prescribed time\n5. Switch sides', 0],
    ['ex-bird-dogs', 'Bird Dogs', 'core', 'bodyweight', 'Core', 'Lower Back, Glutes', '[]', 'Great spinal stabilization exercise.', '1. Start on hands and knees\n2. Extend opposite arm and leg\n3. Keep hips level\n4. Hold 2-3 seconds\n5. Return and switch sides', 0],
    ['ex-ab-wheel', 'Ab Wheel (Modified)', 'core', 'bodyweight', 'Core', 'Lats, Shoulders', '[]', 'Start from knees. Do not go to full extension if core strength lacking.', '1. Kneel on mat holding ab wheel\n2. Roll forward slowly\n3. Extend as far as you can with control\n4. Pull back to start using core\n5. Keep back flat — do not arch', 0],

    // CARDIO
    ['ex-incline-walk', 'Incline Treadmill Walk', 'cardio', 'machine', 'Legs', 'Cardiovascular', '[]', 'Low impact. Great for active recovery.', '1. Set treadmill to 3-4 mph\n2. Set incline to 8-12%\n3. Walk with natural gait\n4. Hold on minimally\n5. 20-30 minutes', 0],
    ['ex-bike', 'Stationary Bike', 'cardio', 'machine', 'Legs', 'Cardiovascular', '[]', 'No spinal loading. Good for knee rehab.', '1. Adjust seat height\n2. Pedal at steady pace\n3. Keep resistance moderate\n4. 20-30 minutes', 0],
    ['ex-rowing', 'Rowing Machine', 'cardio', 'machine', 'Full Body', 'Cardiovascular', '[]', 'Good form is essential — drive with legs, not back. Moderate intensity.', '1. Sit with feet strapped in\n2. Drive with legs first\n3. Pull handle to lower chest\n4. Extend arms, then bend knees\n5. Maintain steady rhythm', 0],

    // PT exercises
    ['ex-pt-wall-slides', 'Scapular Wall Slides', 'pt', 'bodyweight', 'Scapular Stabilizers', 'Serratus Anterior', '[]', 'Critical for scapular winging. Keep back flat against wall.', '1. Stand with back against wall\n2. Arms at 90/90 position against wall\n3. Slide arms up overhead while keeping contact\n4. Slide back down\n5. 3 sets of 10', 1],
    ['ex-pt-band-pull-apart', 'Band Pull-Aparts (PT)', 'pt', 'band', 'Rear Delts', 'Rhomboids, Rotator Cuff', '[]', 'Use thin band. Focus on squeezing shoulder blades.', '1. Hold band at arms length\n2. Pull apart to chest level\n3. Squeeze shoulder blades hard\n4. Hold 2 seconds\n5. 3 sets of 15', 1],
    ['ex-pt-prone-y', 'Prone Y Raise', 'pt', 'bodyweight', 'Lower Trapezius', 'Serratus Anterior', '[]', 'Key exercise for scapular stability. Thumbs up position.', '1. Lie face down on bench or floor\n2. Arms extended overhead in Y shape\n3. Thumbs pointing up\n4. Lift arms toward ceiling\n5. Hold 3 seconds, lower slowly', 1],
    ['ex-pt-prone-t', 'Prone T Raise', 'pt', 'bodyweight', 'Mid Trapezius', 'Rhomboids', '[]', 'Complements Y raises. Focus on scapular retraction.', '1. Lie face down\n2. Arms extended to sides (T shape)\n3. Thumbs up\n4. Lift arms toward ceiling\n5. Squeeze shoulder blades, hold 3 seconds', 1],
    ['ex-pt-prone-w', 'Prone W Raise', 'pt', 'bodyweight', 'Rotator Cuff', 'Lower Trapezius', '[]', 'External rotation emphasis. Light and controlled.', '1. Lie face down\n2. Elbows bent, arms form W shape\n3. Lift arms and externally rotate\n4. Squeeze shoulder blades down and back\n5. Hold 3 seconds', 1],
    ['ex-pt-dead-bug', 'Dead Bugs (PT)', 'pt', 'bodyweight', 'Core', 'Hip Flexors', '[]', 'Foundation core exercise. Keep lower back pressed into floor.', '1. Lie on back, arms up, knees at 90 degrees\n2. Slowly lower opposite arm and leg\n3. Keep lower back pressed to floor\n4. Return and alternate\n5. 3 sets of 10 each side', 1],
    ['ex-pt-pallof', 'Pallof Press (PT)', 'pt', 'band', 'Core', 'Obliques', '[]', 'Anti-rotation for core stability. Use light band.', '1. Anchor band at chest height\n2. Hold at chest\n3. Press straight out\n4. Resist rotation 3 seconds\n5. Return, 3 sets of 10 each side', 1],
    ['ex-pt-cervical-retraction', 'Cervical Retraction (Chin Tucks)', 'pt', 'bodyweight', 'Deep Neck Flexors', 'Cervical Stabilizers', '[]', 'Essential for cervical disc management. Gentle, no forcing.', '1. Sit or stand tall\n2. Gently tuck chin straight back (make double chin)\n3. Hold 5 seconds\n4. Release\n5. 3 sets of 10, throughout the day', 1],
    ['ex-pt-nerve-glide', 'Median Nerve Glides', 'pt', 'bodyweight', 'Nerve Mobility', null, '[]', 'GENTLE. Stop if symptoms increase. Should not reproduce radiculopathy.', '1. Start with arm at side\n2. Slowly extend arm to side, palm up\n3. Gently extend wrist\n4. Tilt head away from arm\n5. Hold 5 seconds, return. 2 sets of 5', 1],
    ['ex-pt-serratus-punch', 'Serratus Anterior Punches', 'pt', 'bodyweight', 'Serratus Anterior', null, '[]', 'Targets serratus anterior directly. Critical for scapular winging.', '1. Lie on back, arm extended toward ceiling\n2. Punch toward ceiling (protract shoulder blade)\n3. Hold 3 seconds\n4. Let shoulder blade retract\n5. 3 sets of 12', 1],
    ['ex-pt-hip-flexor-stretch', 'Hip Flexor Stretch', 'pt', 'bodyweight', 'Hip Flexors', 'Psoas', '[]', 'Important for pelvic alignment and spine health.', '1. Half-kneeling position\n2. Shift weight forward gently\n3. Keep torso upright\n4. Feel stretch in front of rear hip\n5. Hold 30 seconds each side', 1],
    ['ex-pt-ankle-circles', 'Ankle Mobility Circles', 'pt', 'bodyweight', 'Ankle', null, '[]', 'Post-fracture rehab maintenance. Both directions.', '1. Seated or standing (hold support)\n2. Lift one foot off ground\n3. Draw circles with toes\n4. 10 circles each direction\n5. Both ankles', 1],
    ['ex-pt-ankle-dorsiflexion', 'Wall Ankle Dorsiflexion', 'pt', 'bodyweight', 'Ankle', 'Calves', '[]', 'Improves dorsiflexion post-fracture. Key for squat mechanics.', '1. Face wall, foot 4 inches from wall\n2. Drive knee toward wall over toes\n3. Keep heel on ground\n4. Hold 5 seconds\n5. 3 sets of 10 each ankle', 1],
    ['ex-pt-lower-trap', 'Lower Trap Raise', 'pt', 'dumbbell', 'Lower Trapezius', 'Serratus Anterior', '[]', 'Use very light weight (2-5 lbs). Key for scapular depression.', '1. Lie face down on incline bench\n2. Hold light dumbbell\n3. Raise arm in Y direction overhead\n4. Focus on pulling shoulder blade down and back\n5. 3 sets of 10', 1],
    ['ex-pt-thoracic-rotation', 'Thoracic Spine Rotation', 'pt', 'bodyweight', 'Thoracic Spine', 'Core', '[]', 'Improves upper back mobility. Protects cervical spine.', '1. Side-lying with knees bent\n2. Arms extended in front\n3. Rotate top arm open to other side\n4. Follow hand with eyes\n5. Hold 5 seconds, 10 each side', 1],
  ];

  const tx = db.transaction(() => {
    for (const ex of exercises) {
      insert.run(...ex);
    }
  });
  tx();
}

function seedWorkoutsAndSets(db: ReturnType<typeof getDb>) {
  const insertWorkout = db.prepare(`INSERT INTO workouts (id, date, title, type, status, notes, duration_minutes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertWE = db.prepare(`INSERT INTO workout_exercises (id, workout_id, exercise_id, sets_planned, sets_completed, order_index) VALUES (?, ?, ?, ?, ?, ?)`);
  const insertSet = db.prepare(`INSERT INTO sets (id, workout_exercise_id, set_number, weight_lbs, reps, rpe, notes, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);

  // Generate 8 weeks of workouts (3-4 per week)
  const today = new Date();
  const workouts: Array<{
    id: string; date: string; title: string; type: string; exercises: Array<{
      exerciseId: string; setsPlanned: number; sets: Array<{ weight: number; reps: number; rpe: number }>;
    }>;
    duration: number; notes: string | null;
  }> = [];

  // Upper body template
  const upperExercises = [
    { exerciseId: 'ex-landmine-press', setsPlanned: 4, baseWeight: 70, baseReps: 10 },
    { exerciseId: 'ex-cable-row-seated', setsPlanned: 4, baseWeight: 120, baseReps: 10 },
    { exerciseId: 'ex-lat-pulldown', setsPlanned: 3, baseWeight: 100, baseReps: 12 },
    { exerciseId: 'ex-face-pulls', setsPlanned: 3, baseWeight: 30, baseReps: 15 },
    { exerciseId: 'ex-cable-lateral-raise', setsPlanned: 3, baseWeight: 10, baseReps: 15 },
  ];

  // Lower body template
  const lowerExercises = [
    { exerciseId: 'ex-rdl', setsPlanned: 4, baseWeight: 135, baseReps: 8 },
    { exerciseId: 'ex-leg-press', setsPlanned: 4, baseWeight: 270, baseReps: 10 },
    { exerciseId: 'ex-leg-curl', setsPlanned: 3, baseWeight: 80, baseReps: 12 },
    { exerciseId: 'ex-hip-thrust', setsPlanned: 3, baseWeight: 185, baseReps: 10 },
    { exerciseId: 'ex-calf-raise', setsPlanned: 3, baseWeight: 130, baseReps: 15 },
  ];

  // Full body template
  const fullBodyExercises = [
    { exerciseId: 'ex-cable-chest-press', setsPlanned: 3, baseWeight: 50, baseReps: 12 },
    { exerciseId: 'ex-db-row', setsPlanned: 3, baseWeight: 55, baseReps: 10 },
    { exerciseId: 'ex-leg-press', setsPlanned: 3, baseWeight: 250, baseReps: 12 },
    { exerciseId: 'ex-face-pulls', setsPlanned: 3, baseWeight: 25, baseReps: 15 },
    { exerciseId: 'ex-dead-bugs', setsPlanned: 3, baseWeight: 0, baseReps: 12 },
  ];

  const templates = [
    { title: 'Upper Body Push/Pull', type: 'upper', exercises: upperExercises },
    { title: 'Lower Body', type: 'lower', exercises: lowerExercises },
    { title: 'Upper Body Volume', type: 'upper', exercises: upperExercises },
    { title: 'Full Body', type: 'full', exercises: fullBodyExercises },
  ];

  for (let week = 7; week >= 0; week--) {
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - week * 7);

    // 3-4 workouts per week on Mon, Wed, Fri, Sat
    const workoutDays = [1, 3, 5]; // Mon, Wed, Fri
    if (week % 2 === 0) workoutDays.push(6); // Add Sat every other week

    for (let i = 0; i < workoutDays.length; i++) {
      const workoutDate = new Date(weekStart);
      const currentDay = weekStart.getDay();
      const targetDay = workoutDays[i];
      const diff = targetDay - currentDay;
      workoutDate.setDate(weekStart.getDate() + diff);

      // Skip future dates
      if (workoutDate > today) continue;
      // Skip today (leave for active use)
      if (workoutDate.toISOString().split('T')[0] === today.toISOString().split('T')[0]) continue;

      const template = templates[i % templates.length];
      const dateStr = workoutDate.toISOString().split('T')[0];
      const progressMultiplier = 1 + (7 - week) * 0.03; // slight progression over 8 weeks

      const workoutExercises = template.exercises.map(ex => {
        const sets = [];
        for (let s = 0; s < ex.setsPlanned; s++) {
          const weightVariation = Math.round((ex.baseWeight * progressMultiplier + (Math.random() * 10 - 5)) * 10) / 10;
          const repsVariation = ex.baseReps + Math.floor(Math.random() * 3) - 1;
          sets.push({ weight: Math.max(0, Math.round(weightVariation / 5) * 5), reps: Math.max(1, repsVariation), rpe: 6 + Math.floor(Math.random() * 3) });
        }
        return { exerciseId: ex.exerciseId, setsPlanned: ex.setsPlanned, sets };
      });

      workouts.push({
        id: generateId(),
        date: dateStr,
        title: template.title,
        type: template.type,
        exercises: workoutExercises,
        duration: 45 + Math.floor(Math.random() * 30),
        notes: week < 2 ? 'Feeling strong today' : null,
      });
    }
  }

  const tx = db.transaction(() => {
    for (const w of workouts) {
      const ts = new Date(w.date).getTime();
      insertWorkout.run(w.id, w.date, w.title, w.type, 'completed', w.notes, w.duration, ts);

      for (let i = 0; i < w.exercises.length; i++) {
        const weId = generateId();
        const ex = w.exercises[i];
        insertWE.run(weId, w.id, ex.exerciseId, ex.setsPlanned, ex.setsPlanned, i);

        for (let s = 0; s < ex.sets.length; s++) {
          const set = ex.sets[s];
          insertSet.run(generateId(), weId, s + 1, set.weight, set.reps, set.rpe, null, ts + (i * 300 + s * 90) * 1000);
        }
      }
    }
  });
  tx();
}

function seedCheckins(db: ReturnType<typeof getDb>) {
  const insert = db.prepare(`INSERT INTO checkins (id, date, neck_pain, energy, sleep_hours, notes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  const today = new Date();

  const tx = db.transaction(() => {
    for (let i = 13; i >= 1; i--) {
      const date = new Date(today);
      date.setDate(today.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const neckPain = Math.floor(Math.random() * 4) + 3; // 3-6
      const energy = Math.floor(Math.random() * 4) + 5; // 5-8
      const sleep = Math.round((6 + Math.random() * 2.5) * 10) / 10; // 6.0-8.5
      const notes = i === 1 ? 'Good sleep last night, neck feeling okay' : i === 3 ? 'Right arm tingling slightly' : null;
      insert.run(generateId(), dateStr, neckPain, energy, sleep, notes, date.getTime());
    }
  });
  tx();
}

function seedPRs(db: ReturnType<typeof getDb>) {
  const insert = db.prepare(`INSERT INTO personal_records (id, exercise_id, weight_lbs, reps, achieved_date, notes) VALUES (?, ?, ?, ?, ?, ?)`);
  const today = new Date();

  const prs = [
    { exerciseId: 'ex-landmine-press', weight: 90, reps: 8, daysAgo: 7, notes: 'Clean reps, no shoulder pain' },
    { exerciseId: 'ex-cable-row-seated', weight: 150, reps: 8, daysAgo: 14, notes: 'Strong pull' },
    { exerciseId: 'ex-rdl', weight: 185, reps: 6, daysAgo: 10, notes: 'Controlled, neutral spine' },
    { exerciseId: 'ex-leg-press', weight: 320, reps: 8, daysAgo: 5, notes: null },
    { exerciseId: 'ex-lat-pulldown', weight: 130, reps: 10, daysAgo: 21, notes: 'Full ROM' },
    { exerciseId: 'ex-hip-thrust', weight: 225, reps: 8, daysAgo: 12, notes: 'Glute lockout solid' },
    { exerciseId: 'ex-cable-chest-press', weight: 65, reps: 10, daysAgo: 3, notes: 'Per hand' },
    { exerciseId: 'ex-face-pulls', weight: 40, reps: 15, daysAgo: 7, notes: 'Light but strict form' },
    { exerciseId: 'ex-db-row', weight: 70, reps: 10, daysAgo: 18, notes: 'Left side matched right' },
    { exerciseId: 'ex-leg-curl', weight: 100, reps: 10, daysAgo: 9, notes: null },
    { exerciseId: 'ex-calf-raise', weight: 160, reps: 15, daysAgo: 4, notes: null },
  ];

  const tx = db.transaction(() => {
    for (const pr of prs) {
      const date = new Date(today);
      date.setDate(today.getDate() - pr.daysAgo);
      insert.run(generateId(), pr.exerciseId, pr.weight, pr.reps, date.toISOString().split('T')[0], pr.notes);
    }
  });
  tx();
}
