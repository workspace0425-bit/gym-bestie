import { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';
import { supabase } from './supabase';

// ─── Constants ────────────────────────────────────────────────────────────────

const ALL_DAYS   = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const DAY_ABBREV = { Monday:'MON', Tuesday:'TUE', Wednesday:'WED', Thursday:'THU', Friday:'FRI', Saturday:'SAT', Sunday:'SUN' };
const WEEK_ORDER = { Monday:0, Tuesday:1, Wednesday:2, Thursday:3, Friday:4, Saturday:5, Sunday:6 };
const JS_TO_WEEK = [6,0,1,2,3,4,5]; // JS getDay(): Sun=0 → maps to week-order 6

const GOALS = [
  { id: 'lose',   label: 'Lose Weight'   },
  { id: 'gain',   label: 'Gain Weight'   },
  { id: 'hotfit', label: 'Hot Girl Fit'  },
  { id: 'momfit', label: 'Mommy Fit'     },
  { id: 'basic',  label: 'Basic Fitness' },
];
const GOAL_LABEL = Object.fromEntries(GOALS.map(g => [g.id, g.label]));

const GOAL_NOTES = {
  lose:   'Finish with 10 min cardio',
  gain:   'Focus on progressive overload',
  hotfit: 'Add extra glute bridges set at the end',
  momfit: 'Focus on controlled movement and breathing',
  basic:  null,
};

// ─── Exercise Data ─────────────────────────────────────────────────────────────

const WARMUP_CHOICE    = { title: 'Warm Up — 10 Minutes',  text: 'Choose one: Treadmill walk at incline 3–5%, Stationary bike, or Cross trainer' };
const WARMUP_TREADMILL = { title: 'Warm Up — 10 Minutes',  text: 'Treadmill walk' };
const COOLDOWN         = { title: 'Cool Down — 5 Minutes', text: 'Slow treadmill walk. Stretch quads, hamstrings, glutes, chest, shoulders and back.' };

const FULL_BODY = [
  { name:'Dumbbell Squats', muscle:'Legs',
    sets:[{weight:'7.5 kg',reps:'10-12'},{weight:'7.5 kg',reps:'10-12'},{weight:'10 kg',reps:'10-12'}],
    rest:'60 seconds', desc:'Stand with feet shoulder-width apart, hold dumbbells by your sides, lower into a squat keeping chest up and knees tracking over toes.' },
  { name:'Seated Chest Press Machine', muscle:'Chest',
    sets:[{weight:'2.5 kg/side',reps:'10-12'},{weight:'5 kg/side',reps:'10-12'},{weight:'5 kg/side',reps:'10-12'}],
    rest:'60 seconds', desc:'Sit tall, grip handles at chest height, press forward until arms are extended, return slowly.' },
  { name:'Lat Pulldown', muscle:'Back',
    sets:[{weight:'Challenging weight',reps:'10-12'},{weight:'Challenging weight',reps:'10-12'},{weight:'Challenging weight',reps:'10-12'}],
    weightNote:'Choose a weight you can pull with good form while feeling challenged in the last 2–3 reps',
    rest:'60 seconds', desc:'Grip bar wider than shoulder width, pull down to upper chest, squeeze shoulder blades together at the bottom.' },
  { name:'Seated Dumbbell Shoulder Press', muscle:'Shoulders',
    sets:[{weight:'5 kg',reps:'10'},{weight:'5 kg',reps:'10'},{weight:'7.5 kg',reps:'8-10',note:'If 7.5 kg feels too heavy, stay at 5 kg'}],
    desc:'Sit upright, press dumbbells overhead until arms are fully extended, lower slowly back to ear height.' },
  { name:'Dumbbell Curls', muscle:'Biceps',
    sets:[{weight:'2.5–3 kg',reps:'12'},{weight:'5 kg',reps:'10-12'},{weight:'5 kg',reps:'10-12'}],
    desc:'Stand tall, curl dumbbells toward shoulders keeping elbows tucked, lower slowly.' },
  { name:'Cable Pushdown', muscle:'Triceps',
    sets:[{weight:'Empty / 1 plate',reps:'12'},{weight:'1 plate',reps:'12'},{weight:'1 plate',reps:'12'}],
    desc:'Stand at cable machine, grip bar at chest height, push down until arms are straight, return slowly.' },
  { name:'Bodyweight Glute Bridges', muscle:'Glutes',
    sets:[{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'}],
    desc:'Lie on your back, feet flat on floor, push hips toward ceiling squeezing glutes at the top, lower slowly.' },
  { name:'Plank', muscle:'Core',
    sets:[{weight:'Bodyweight',reps:'20-30 seconds'},{weight:'Bodyweight',reps:'20-30 seconds'},{weight:'Bodyweight',reps:'20-30 seconds'}],
    desc:'Hold a straight line from head to heels on forearms and toes, keep core tight and breathe steadily.' },
];

const PUSH = [
  { name:'Chest Press Machine', muscle:'Chest',
    sets:[{weight:'2.5 kg/side',reps:'12'},{weight:'5 kg/side',reps:'12'},{weight:'5 kg/side',reps:'10'}],
    desc:'Sit tall, grip handles at chest height, press forward until arms are extended, return slowly.' },
  { name:'Incline Chest Press Machine', muscle:'Upper Chest',
    sets:[{weight:'2.5–5 kg/side',reps:'10'},{weight:'2.5–5 kg/side',reps:'10'},{weight:'2.5–5 kg/side',reps:'10'}],
    desc:'Set the seat so handles are at upper chest level, press upward at an angle, lower with control.' },
  { name:'Seated Dumbbell Shoulder Press', muscle:'Shoulders',
    sets:[{weight:'5 kg',reps:'10'},{weight:'5 kg',reps:'10'},{weight:'7.5 kg',reps:'8-10',note:'If comfortable'}],
    desc:'Sit upright, press dumbbells overhead until arms fully extended, lower slowly back to ear height.' },
  { name:'Dumbbell Lateral Raises', muscle:'Side Shoulders',
    sets:[{weight:'2.5–3 kg',reps:'12'},{weight:'2.5–3 kg',reps:'12'},{weight:'2.5–3 kg',reps:'12'}],
    desc:'Stand tall, raise dumbbells out to the sides until shoulder height, lower slowly. No swinging.' },
  { name:'Tricep Pushdown', muscle:'Triceps',
    sets:[{weight:'Empty / 1 plate',reps:'12'},{weight:'Empty / 1 plate',reps:'12'},{weight:'Empty / 1 plate',reps:'12'}],
    desc:'Stand at cable machine, grip bar at chest height, push down until arms are straight, return slowly.' },
  { name:'Overhead Tricep Extension', muscle:'Triceps',
    sets:[{weight:'5 kg dumbbell',reps:'12'},{weight:'5 kg dumbbell',reps:'12'},{weight:'5 kg dumbbell',reps:'12'}],
    desc:'Hold one dumbbell overhead with both hands, lower behind head bending elbows, extend back up.' },
];

const PULL = [
  { name:'Lat Pulldown', muscle:'Back',
    sets:[{weight:'Challenging weight',reps:'10-12'},{weight:'Challenging weight',reps:'10-12'},{weight:'Challenging weight',reps:'10-12'}],
    weightNote:'Choose a weight where last 2–3 reps feel challenging but form stays good',
    desc:'Grip bar wider than shoulder width, pull down to upper chest, squeeze shoulder blades at the bottom.' },
  { name:'Seated Cable Row', muscle:'Back',
    sets:[{weight:'Light weight',reps:'10-12'},{weight:'Light weight',reps:'10-12'},{weight:'Light weight',reps:'10-12'}],
    weightNote:'Start light, focus on squeezing shoulder blades together',
    desc:'Sit upright, pull handle to lower chest, hold squeeze for 1 second, return slowly.' },
  { name:'One Arm Dumbbell Row', muscle:'Back',
    sets:[{weight:'7.5–10 kg',reps:'10'},{weight:'7.5–10 kg',reps:'10'},{weight:'7.5–10 kg',reps:'10'}],
    repNote:'Per arm', desc:'Place one hand and knee on bench for support, pull dumbbell up to hip, lower with control.' },
  { name:'Face Pulls', muscle:'Rear Delts',
    sets:[{weight:'Light weight',reps:'12-15'},{weight:'Light weight',reps:'12-15'},{weight:'Light weight',reps:'12-15'}],
    weightNote:'Light weight with controlled movement',
    desc:'Set cable at face height, pull toward face with elbows high and wide, squeeze rear delts at the end.' },
  { name:'Dumbbell Bicep Curls', muscle:'Biceps',
    sets:[{weight:'3 kg',reps:'12'},{weight:'5 kg',reps:'10'},{weight:'5 kg',reps:'10'}],
    desc:'Stand tall, curl dumbbells toward shoulders keeping elbows tucked, lower slowly.' },
  { name:'Hammer Curls', muscle:'Biceps',
    sets:[{weight:'5 kg',reps:'10-12'},{weight:'5 kg',reps:'10-12'},{weight:'5 kg',reps:'10-12'}],
    desc:'Hold dumbbells with palms facing each other, curl up keeping wrists neutral, lower slowly.' },
];

const LEGS = [
  { name:'Dumbbell Squats', muscle:'Quads & Glutes',
    sets:[{weight:'7.5 kg',reps:'12'},{weight:'7.5 kg',reps:'12'},{weight:'10 kg',reps:'10'}],
    desc:'Stand feet shoulder width apart, hold dumbbells by sides, lower into squat keeping chest up and knees over toes.' },
  { name:'Romanian Deadlifts', muscle:'Hamstrings & Glutes',
    sets:[{weight:'7.5–10 kg',reps:'10'},{weight:'7.5–10 kg',reps:'10'},{weight:'7.5–10 kg',reps:'10'}],
    desc:'Stand tall, hinge at hips pushing them back, lower dumbbells down legs feeling hamstring stretch, drive hips forward to stand.' },
  { name:'Walking Lunges', muscle:'Quads & Glutes',
    sets:[{weight:'BW or 5 kg',reps:'10'},{weight:'BW or 5 kg',reps:'10'},{weight:'BW or 5 kg',reps:'10'}],
    repNote:'Each leg', desc:'Step forward into a lunge lowering back knee toward floor, push off front foot to bring feet together, alternate legs.' },
  { name:'Glute Bridges', muscle:'Glutes',
    sets:[{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'}],
    desc:'Lie on back feet flat on floor, push hips toward ceiling squeezing glutes at top, lower slowly.' },
  { name:'Leg Curl Machine', muscle:'Hamstrings',
    sets:[{weight:'Light weight',reps:'12'},{weight:'Light weight',reps:'12'},{weight:'Light weight',reps:'12'}],
    desc:'Lie face down on machine, curl legs toward glutes squeezing hamstrings at top, lower with control.' },
  { name:'Standing Calf Raises', muscle:'Calves',
    sets:[{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'},{weight:'Bodyweight',reps:'15'}],
    desc:'Stand on edge of step or flat floor, raise heels as high as possible, lower slowly below starting position.' },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function adjustReps(repsStr, goal) {
  if (goal === 'basic' || goal === 'hotfit' || goal === 'momfit') return repsStr;
  const m = repsStr.match(/^(\d+)(?:-(\d+))?$/);
  if (!m) return repsStr;
  const lo = parseInt(m[1], 10);
  const hi = m[2] ? parseInt(m[2], 10) : null;
  if (goal === 'lose') return hi !== null ? `${lo + 3}-${hi + 4}` : String(lo + 3);
  if (goal === 'gain') return hi !== null
    ? `${Math.max(1, lo - 2)}-${Math.max(1, hi - 3)}`
    : String(Math.max(1, lo - 2));
  return repsStr;
}

function getWorkout(dayIndex, totalDays, goal) {
  const type = totalDays <= 4 ? 'fullbody' : ['push','pull','legs'][dayIndex % 3];
  const MAP = {
    fullbody: { exercises: FULL_BODY, warmup: WARMUP_CHOICE,    cooldown: COOLDOWN, label: 'Full Body' },
    push:     { exercises: PUSH,      warmup: WARMUP_TREADMILL, cooldown: null,     label: 'Push Day'  },
    pull:     { exercises: PULL,      warmup: WARMUP_TREADMILL, cooldown: null,     label: 'Pull Day'  },
    legs:     { exercises: LEGS,      warmup: WARMUP_TREADMILL, cooldown: null,     label: 'Legs Day'  },
  };
  const base = MAP[type];
  return {
    ...base,
    exercises: base.exercises.map(ex => ({ ...ex, sets: ex.sets.map(s => ({ ...s, reps: adjustReps(s.reps, goal) })) })),
    goalNote: GOAL_NOTES[goal] || null,
  };
}

function getDayStatus(day, completedDays) {
  if (completedDays[day]) return 'done';
  if (WEEK_ORDER[day] < JS_TO_WEEK[new Date().getDay()]) return 'missed';
  return 'upcoming';
}

function getStreak(selectedDays, completedDays) {
  const ordered  = ALL_DAYS.filter(d => selectedDays.includes(d));
  const todayOrd = JS_TO_WEEK[new Date().getDay()];
  const past     = ordered.filter(d => WEEK_ORDER[d] <= todayOrd);
  let streak = 0;
  for (let i = past.length - 1; i >= 0; i--) {
    if (completedDays[past[i]]) streak++;
    else break;
  }
  return streak;
}

// ─── Shared UI primitives ─────────────────────────────────────────────────────

function SectionDivider() {
  return (
    <div className="section-divider">
      <span className="divider-line" />
      <span className="divider-mark">◆</span>
      <span className="divider-line" />
    </div>
  );
}

function BottomNav({ screen, goTo }) {
  return (
    <nav className="bottom-nav">
      <button className={`nav-btn${screen === 5 ? ' nav-active' : ''}`} onClick={() => goTo(5)}>Home</button>
      <button className={`nav-btn${screen === 7 ? ' nav-active' : ''}`} onClick={() => goTo(7)}>My Plan</button>
      <button className={`nav-btn${screen === 8 ? ' nav-active' : ''}`} onClick={() => goTo(8)}>Progress</button>
    </nav>
  );
}

// ─── Vertical slider ──────────────────────────────────────────────────────────

function VerticalSlider({ value, onChange }) {
  const trackRef = useRef(null);

  const computeVal = useCallback((clientY) => {
    const { top, height } = trackRef.current.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, 1 - (clientY - top) / height)) * 6 + 1);
  }, []);

  const onPointerDown = useCallback((e) => {
    e.preventDefault();
    trackRef.current.setPointerCapture(e.pointerId);
    onChange(computeVal(e.clientY));
  }, [computeVal, onChange]);

  const onPointerMove = useCallback((e) => {
    if (!(e.buttons & 1)) return;
    onChange(computeVal(e.clientY));
  }, [computeVal, onChange]);

  const pct = ((value - 1) / 6) * 100;

  return (
    <div ref={trackRef} className="v-slider" onPointerDown={onPointerDown} onPointerMove={onPointerMove}>
      <div className="v-track"><div className="v-fill" style={{ height: `${pct}%` }} /></div>
      <div className="v-thumb" style={{ bottom: `calc(${pct}% - 15px)` }} />
    </div>
  );
}

// ─── Onboarding screens ───────────────────────────────────────────────────────

function WelcomeScreen({ onNext }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>Your</div><div>Gym</div><div>Bestie</div></div>
        <p className="subtitle">Let's get you glowing</p>
      </div>
      <div className="screen-content" />
      <div className="screen-foot center-foot">
        <button className="btn-cta" onClick={onNext}>Let's Go</button>
      </div>
    </div>
  );
}

function DetailsScreen({ data, onChange, onNext }) {
  const valid  = data.name && data.age && data.currentWeight && data.goalWeight;
  const fields = [
    { key:'name',          ph:'Your Name',             type:'text'   },
    { key:'age',           ph:'Your Age',              type:'number' },
    { key:'currentWeight', ph:'Current Weight in Kgs', type:'number' },
    { key:'goalWeight',    ph:'Goal Weight in Kgs',    type:'number' },
  ];
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>Your</div><div>Details</div></div>
        <p className="subtitle">Tell us a little about you</p>
      </div>
      <div className="screen-content">
        {fields.map(({ key, ph, type }) => (
          <div className="ribbon-field" key={key}>
            <input type={type} placeholder={ph} value={data[key]}
              min={type === 'number' ? '1' : undefined}
              onChange={e => onChange(key, e.target.value)} />
          </div>
        ))}
      </div>
      <div className="screen-foot">
        <button className="btn-next" disabled={!valid} onClick={onNext}>Next  →</button>
      </div>
    </div>
  );
}

function GoalScreen({ selected, onSelect, onNext }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>What's</div><div>Your</div><div>Vibe?</div></div>
        <p className="subtitle">Pick your fitness goal</p>
      </div>
      <div className="screen-content">
        {GOALS.map(g => (
          <button key={g.id} className={`goal-ribbon${selected === g.id ? ' selected' : ''}`} onClick={() => onSelect(g.id)}>
            {g.label}
          </button>
        ))}
      </div>
      <div className="screen-foot">
        <button className="btn-next" disabled={!selected} onClick={onNext}>Next  →</button>
      </div>
    </div>
  );
}

function DaysScreen({ days, setDays, onNext }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack title-sm"><div>How</div><div>Many</div><div>Days?</div></div>
        <p className="subtitle">Pick your weekly commitment</p>
      </div>
      <div className="screen-content slider-section">
        <div className="days-display">
          <div className="days-num">{days}</div>
          <div className="days-label">Days a Week</div>
        </div>
        <VerticalSlider value={days} onChange={setDays} />
      </div>
      <div className="screen-foot">
        <button className="btn-next" onClick={onNext}>Next  →</button>
      </div>
    </div>
  );
}

function AllSetScreen({ name, goal, days, onNext }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>You're</div><div>Ready!</div></div>
        <p className="bestie-line">Let's do it {name}</p>
      </div>
      <div className="screen-content">
        <div className="info-ribbon">Goal — {GOAL_LABEL[goal] || goal}</div>
        <div className="info-ribbon">{days} Days a Week</div>
      </div>
      <div className="screen-foot center-foot">
        <button className="btn-cta" onClick={onNext}>Start My Journey</button>
      </div>
    </div>
  );
}

// ─── Main app screens ─────────────────────────────────────────────────────────

function HomeScreen({ name, goal, days, onNext, onSettings }) {
  return (
    <div className="screen has-nav">
      <div className="screen-top">
        <div className="home-header">
          <div className="title-stack"><div>Hey</div><div>{name}!</div></div>
          <button className="settings-btn" onClick={onSettings}>Settings</button>
        </div>
        <p className="subtitle">Your journey starts today</p>
      </div>
      <div className="screen-content">
        <div className="info-ribbon">{GOAL_LABEL[goal] || goal}</div>
        <div className="info-ribbon">{days} Days a Week</div>
      </div>
      <div className="screen-foot center-foot">
        <button className="btn-cta" onClick={onNext}>View My Plan</button>
      </div>
    </div>
  );
}

function PickDaysScreen({ days, selectedDays, setSelectedDays, onNext }) {
  const [error, setError] = useState('');

  const toggle = (day) => {
    if (selectedDays.includes(day)) {
      setSelectedDays(p => p.filter(d => d !== day));
      setError('');
    } else if (selectedDays.length >= days) {
      setError(`You can only pick ${days} day${days !== 1 ? 's' : ''}!`);
    } else {
      setSelectedDays(p => [...p, day]);
      setError('');
    }
  };

  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>Pick</div><div>Your</div><div>Days</div></div>
        <p className="subtitle">Choose which days you train</p>
      </div>
      <div className="screen-content">
        {error && <div className="error-ribbon">{error}</div>}
        {ALL_DAYS.map(day => (
          <button key={day} className={`goal-ribbon${selectedDays.includes(day) ? ' selected' : ''}`} onClick={() => toggle(day)}>
            {day}
          </button>
        ))}
      </div>
      <div className="screen-foot center-foot">
        <button className="btn-cta" disabled={selectedDays.length !== days} onClick={onNext}>Build My Plan</button>
      </div>
    </div>
  );
}

// ─── Workout plan components ──────────────────────────────────────────────────

function ExerciseBlock({ exercise, exerciseIndex, isChecked, onToggle }) {
  return (
    <div className={`exercise-block${isChecked ? ' ex-done' : ''}`}>
      <div className="exercise-header">
        <button
          className={`ex-checkbox${isChecked ? ' checked' : ''}`}
          onClick={() => onToggle(exerciseIndex, exercise.name, exercise.muscle)}
        >
          {isChecked && <span className="ex-check">✓</span>}
        </button>
        <div className="ex-info">
          <div className="exercise-name">{exercise.name}</div>
          <div className="exercise-muscle">{exercise.muscle}</div>
        </div>
      </div>

      {!isChecked && (
        <div className="exercise-body">
          {exercise.weightNote && <div className="weight-note">{exercise.weightNote}</div>}
          <div className="exercise-sets">
            {exercise.sets.map((set, i) => (
              <div key={i}>
                <div className="set-row">
                  <span className="set-num">Set {i + 1}</span>
                  <span className="set-weight">{set.weight}</span>
                  <span className="set-x">×</span>
                  <span className="set-reps">{set.reps}</span>
                </div>
                {set.note && <div className="set-note">{set.note}</div>}
              </div>
            ))}
          </div>
          {exercise.repNote && <div className="rep-note">{exercise.repNote}</div>}
          {exercise.rest    && <div className="exercise-rest">Rest: {exercise.rest}</div>}
          <div className="exercise-desc">{exercise.desc}</div>
        </div>
      )}

      <div className="exercise-divider" />
    </div>
  );
}

function WorkoutDayView({ dayIndex, totalDays, goal, day, dayChecked, onToggle }) {
  const workout = getWorkout(dayIndex, totalDays, goal);
  return (
    <div>
      <div className="workout-type-label">{workout.label}</div>
      <div className="section-ribbon">
        <div className="section-ribbon-title">{workout.warmup.title}</div>
        <div className="section-ribbon-text">{workout.warmup.text}</div>
      </div>
      {workout.exercises.map((ex, i) => (
        <ExerciseBlock
          key={i}
          exercise={ex}
          exerciseIndex={i}
          isChecked={!!(dayChecked[i])}
          onToggle={(idx, name, muscle) => onToggle(day, idx, name, muscle)}
        />
      ))}
      {workout.cooldown && (
        <div className="section-ribbon">
          <div className="section-ribbon-title">{workout.cooldown.title}</div>
          <div className="section-ribbon-text">{workout.cooldown.text}</div>
        </div>
      )}
      {workout.goalNote && <div className="goal-note-ribbon">{workout.goalNote}</div>}
    </div>
  );
}

function WorkoutPlanScreen({ goal, days, selectedDays, checkedExercises, completedDays, name, onToggle, onFinish }) {
  const orderedDays = ALL_DAYS.filter(d => selectedDays.includes(d));
  const [activeDay, setActiveDay] = useState(orderedDays[0] || '');
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [activeDay]);

  const activeDayIndex = orderedDays.indexOf(activeDay);
  const workout   = getWorkout(activeDayIndex, days, goal);
  const dayChecked = checkedExercises[activeDay] || {};
  const doneCount  = workout.exercises.filter((_, i) => dayChecked[i]).length;
  const total      = workout.exercises.length;
  const allDone    = doneCount === total && total > 0;
  const fillPct    = total > 0 ? (doneCount / total) * 100 : 0;

  return (
    <div className="screen screen-plan">
      <div className="plan-header">
        <div className="title-stack title-sm"><div>Your</div><div>Plan</div></div>
        <p className="subtitle">Your personalized weekly schedule</p>
        <div className="day-tabs">
          {orderedDays.map(day => (
            <button
              key={day}
              className={`day-tab${activeDay === day ? ' active' : ''}${completedDays[day] ? ' done' : ''}`}
              onClick={() => setActiveDay(day)}
            >
              {DAY_ABBREV[day]}
            </button>
          ))}
        </div>
        <div className="day-progress">
          <div className="day-progress-bar">
            <div className="day-progress-fill" style={{ width: `${fillPct}%` }} />
          </div>
          <span className="day-progress-label">{doneCount}/{total} done</span>
        </div>
      </div>

      <div className="plan-scroll" ref={scrollRef}>
        <WorkoutDayView
          dayIndex={activeDayIndex}
          totalDays={days}
          goal={goal}
          day={activeDay}
          dayChecked={dayChecked}
          onToggle={onToggle}
        />

        {allDone && (
          <div className="day-complete-wrap">
            <div className="completion-msg">Day Complete! You crushed it {name}</div>
            <div className="center-foot" style={{ paddingTop: '20px' }}>
              <button className="btn-cta" onClick={() => onFinish(activeDay)}>Finish Workout</button>
            </div>
          </div>
        )}
        <div className="plan-nav-spacer" />
      </div>
    </div>
  );
}

// ─── Progress Dashboard ───────────────────────────────────────────────────────

function ProgressScreen({ name, selectedDays, completedDays, exerciseLog }) {
  const orderedDays = ALL_DAYS.filter(d => selectedDays.includes(d));
  const totalDone   = Object.values(completedDays).filter(Boolean).length;
  const streak      = getStreak(selectedDays, completedDays);
  const pct         = orderedDays.length > 0 ? Math.round((totalDone / orderedDays.length) * 100) : 0;

  return (
    <div className="screen has-nav">
      <div className="title-stack title-sm"><div>Your</div><div>Progress</div></div>
      <p className="subtitle">Look how far you've come</p>

      <p className="section-label">This Week</p>
      {orderedDays.length === 0 && (
        <div className="info-ribbon">No workout days selected yet</div>
      )}
      {orderedDays.map(day => {
        const status = getDayStatus(day, completedDays);
        return (
          <div key={day} className={`status-ribbon status-${status}`}>
            <span>{day}</span>
            <span className="status-badge">
              {status === 'done' ? 'Done' : status === 'missed' ? 'Missed' : 'Upcoming'}
            </span>
          </div>
        );
      })}

      <SectionDivider />

      <p className="section-label">Your Stats</p>
      <div className="stat-ribbon">{totalDone} {totalDone === 1 ? 'Workout' : 'Workouts'} Done</div>
      <div className="stat-ribbon">{streak} Day Streak</div>
      <div className="stat-ribbon">{pct}% This Week</div>

      <SectionDivider />

      <p className="section-label">Exercises Completed</p>
      {exerciseLog.length === 0 ? (
        <div className="info-ribbon">No exercises logged yet</div>
      ) : (
        [...exerciseLog].reverse().map((entry, i) => (
          <div key={i} className="history-ribbon">
            <div className="history-name">{entry.name}</div>
            <div className="history-meta">{entry.day} — {entry.date}</div>
          </div>
        ))
      )}
    </div>
  );
}

// ─── Auth screens ────────────────────────────────────────────────────────────

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
    </svg>
  );
}

function LoadingScreen() {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>Your</div><div>Gym</div><div>Bestie</div></div>
        <p className="subtitle">Your journey starts here</p>
      </div>
    </div>
  );
}

function LoginScreen({ onLogin }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <div className="title-stack"><div>Your</div><div>Gym</div><div>Bestie</div></div>
        <p className="subtitle">Your journey starts here</p>
      </div>
      <div className="screen-content" />
      <div className="screen-foot" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
        <button className="btn-google" onClick={onLogin}>
          <GoogleIcon />
          Continue with Google
        </button>
        <p className="login-note">We keep your data safe and private</p>
      </div>
    </div>
  );
}

function SettingsScreen({ form, goal, days, onSignOut, onBack }) {
  return (
    <div className="screen">
      <div className="screen-top">
        <button className="back-btn" onClick={onBack}>&#8592; Back</button>
        <div className="title-stack title-sm"><div>Settings</div></div>
        <p className="subtitle">Your profile</p>
      </div>
      <div className="screen-content">
        <div className="info-ribbon">Name — {form.name}</div>
        <div className="info-ribbon">Age — {form.age}</div>
        <div className="info-ribbon">Current — {form.currentWeight} KG</div>
        <div className="info-ribbon">Goal — {form.goalWeight} KG</div>
        <div className="info-ribbon">{GOAL_LABEL[goal] || goal}</div>
        <div className="info-ribbon">{days} Days a Week</div>
      </div>
      <div className="screen-foot center-foot">
        <button className="btn-cta" onClick={onSignOut}>Sign Out</button>
      </div>
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function App() {
  const [nav,              setNav]              = useState({ screen: 0, dir: 'forward' });
  const [form,             setForm]             = useState({ name: '', age: '', currentWeight: '', goalWeight: '' });
  const [goal,             setGoal]             = useState('');
  const [days,             setDays]             = useState(4);
  const [selectedDays,     setSelectedDays]     = useState([]);
  const [checkedExercises, setCheckedExercises] = useState({});
  const [completedDays,    setCompletedDays]    = useState({});
  const [exerciseLog,      setExerciseLog]      = useState([]);
  const [userId,           setUserId]           = useState(null);
  const [workoutLogIds,    setWorkoutLogIds]    = useState({});
  const [appState,         setAppState]         = useState('loading');
  const [authUser,         setAuthUser]         = useState(null);

  // ── Auth ──────────────────────────────────────────────────────────────────────

  const handleSession = async (session) => {
    setAuthUser(session.user);
    const { data } = await supabase
      .from('users')
      .select('*')
      .eq('auth_id', session.user.id)
      .single();
    if (data) {
      setUserId(data.id);
      setForm({
        name:          data.name,
        age:           String(data.age),
        currentWeight: String(data.current_weight),
        goalWeight:    String(data.goal_weight),
      });
      setGoal(data.fitness_goal);
      setDays(data.workout_days_per_week);
      setSelectedDays(data.selected_days || []);
      setNav({ screen: 5, dir: 'forward' });
    } else {
      setNav({ screen: 0, dir: 'forward' });
    }
    setAppState('main');
  };

  const handleGoogleLogin = () => {
    supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setForm({ name: '', age: '', currentWeight: '', goalWeight: '' });
    setGoal('');
    setDays(4);
    setSelectedDays([]);
    setCheckedExercises({});
    setCompletedDays({});
    setExerciseLog([]);
    setUserId(null);
    setAuthUser(null);
    setWorkoutLogIds({});
    setAppState('login');
  };

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if ((event === 'INITIAL_SESSION' || event === 'SIGNED_IN') && session) {
          handleSession(session);
        } else if (event === 'INITIAL_SESSION' && !session) {
          setAppState('login');
        } else if (event === 'SIGNED_OUT') {
          setAppState('login');
        }
      }
    );
    return () => subscription.unsubscribe();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ─────────────────────────────────────────────────────────────────────────────

  const goTo = (s) => setNav(n => ({ screen: s, dir: s >= n.screen ? 'forward' : 'backward' }));
  const next = () => setNav(n => ({ screen: n.screen + 1, dir: 'forward' }));
  const setField = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const getOrCreateWorkoutLog = async (day) => {
    if (workoutLogIds[day]) return workoutLogIds[day];
    const orderedDays = ALL_DAYS.filter(d => selectedDays.includes(d));
    const dayIndex    = orderedDays.indexOf(day);
    const workout     = getWorkout(dayIndex, days, goal);
    const { data }    = await supabase.from('workout_logs').insert({
      user_id:      userId,
      log_date:     new Date().toISOString().split('T')[0],
      day_name:     day,
      workout_type: workout.label,
      completed:    false,
    }).select().single();
    if (data) {
      setWorkoutLogIds(prev => ({ ...prev, [day]: data.id }));
      return data.id;
    }
    return null;
  };

  const saveProfileAndStart = async () => {
    const { data } = await supabase.from('users').insert({
      auth_id:               authUser?.id,
      name:                  form.name,
      age:                   parseInt(form.age, 10),
      current_weight:        parseFloat(form.currentWeight),
      goal_weight:           parseFloat(form.goalWeight),
      fitness_goal:          goal,
      workout_days_per_week: days,
      selected_days:         [],
    }).select().single();
    if (data) setUserId(data.id);
    next();
  };

  const saveSelectedDaysAndNext = async () => {
    if (userId) {
      await supabase.from('users').update({ selected_days: selectedDays }).eq('id', userId);
    }
    next();
  };

  const toggleExercise = async (day, idx, name, muscle) => {
    const wasChecked = !!((checkedExercises[day] || {})[idx]);
    setCheckedExercises(prev => ({ ...prev, [day]: { ...(prev[day] || {}), [idx]: !wasChecked } }));
    const key = `${day}-${idx}`;
    if (!wasChecked) {
      setExerciseLog(prev => [...prev, {
        name, day, key,
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      }]);
    } else {
      setExerciseLog(prev => prev.filter(e => e.key !== key));
    }
    if (userId) {
      const logId = await getOrCreateWorkoutLog(day);
      if (logId) {
        if (!wasChecked) {
          await supabase.from('exercise_logs').insert({
            user_id:       userId,
            workout_log_id: logId,
            exercise_name: name,
            muscle_target: muscle || '',
            checked:       true,
            log_date:      new Date().toISOString().split('T')[0],
          });
        } else {
          await supabase.from('exercise_logs').delete()
            .eq('user_id', userId)
            .eq('workout_log_id', logId)
            .eq('exercise_name', name);
        }
      }
    }
  };

  const finishWorkout = async (day) => {
    setCompletedDays(prev => ({ ...prev, [day]: true }));
    if (userId && workoutLogIds[day]) {
      await supabase.from('workout_logs').update({ completed: true }).eq('id', workoutLogIds[day]);
    }
    goTo(8);
  };

  const renderScreen = () => {
    switch (nav.screen) {
      case 0: return <WelcomeScreen onNext={next} />;
      case 1: return <DetailsScreen data={form} onChange={setField} onNext={next} />;
      case 2: return <GoalScreen    selected={goal} onSelect={setGoal} onNext={next} />;
      case 3: return <DaysScreen    days={days} setDays={setDays} onNext={next} />;
      case 4: return <AllSetScreen  name={form.name} goal={goal} days={days} onNext={saveProfileAndStart} />;
      case 5: return <HomeScreen    name={form.name} goal={goal} days={days} onNext={next} onSettings={() => goTo(9)} />;
      case 6: return <PickDaysScreen days={days} selectedDays={selectedDays} setSelectedDays={setSelectedDays} onNext={saveSelectedDaysAndNext} />;
      case 7: return (
        <WorkoutPlanScreen
          goal={goal} days={days} selectedDays={selectedDays}
          checkedExercises={checkedExercises} completedDays={completedDays}
          name={form.name} onToggle={toggleExercise} onFinish={finishWorkout}
        />
      );
      case 8: return (
        <ProgressScreen
          name={form.name} selectedDays={selectedDays}
          completedDays={completedDays} exerciseLog={exerciseLog}
        />
      );
      case 9: return (
        <SettingsScreen
          form={form} goal={goal} days={days}
          onSignOut={signOut} onBack={() => goTo(5)}
        />
      );
      default: return null;
    }
  };

  if (appState === 'loading') return (
    <div className="app-shell"><LoadingScreen /></div>
  );
  if (appState === 'login') return (
    <div className="app-shell"><LoginScreen onLogin={handleGoogleLogin} /></div>
  );

  return (
    <div className="app-shell">
      <div key={nav.screen} className={`slide ${nav.dir === 'forward' ? 'slide-fwd' : 'slide-bwd'}`}>
        {renderScreen()}
      </div>
      {[5, 7, 8].includes(nav.screen) && (
        <BottomNav screen={nav.screen} goTo={goTo} />
      )}
    </div>
  );
}
