import React, { useState, useEffect } from 'react';
import { 
  Dumbbell, 
  Calendar, 
  History as HistoryIcon, 
  LayoutDashboard, 
  Plus, 
  LogOut, 
  ChevronRight,
  TrendingUp,
  Clock,
  CheckCircle2,
  Trash2,
  ListPlus
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  deleteDoc, 
  doc, 
  orderBy, 
  Timestamp,
  serverTimestamp,
  getDocFromServer
} from 'firebase/firestore';
import { db, loginWithGoogle, logout, handleFirestoreError, OperationType } from './lib/firebase';
import { AuthProvider, useAuth } from './lib/useAuth';
import { cn, formatDate } from './lib/utils';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';

// --- Types ---
interface Exercise {
  name: string;
  targetSets: number;
  targetReps: string;
}

interface Routine {
  id: string;
  name: string;
  description: string;
  exercises: Exercise[];
  userId: string;
  createdAt: any;
}

interface LogSet {
  weight: number;
  reps: number;
}

interface LogExercise {
  exerciseName: string;
  sets: LogSet[];
}

interface WorkoutLog {
  id: string;
  userId: string;
  routineId?: string;
  routineName?: string;
  date: any;
  duration?: number;
  exercises: LogExercise[];
}

// --- Components ---

function Button({ 
  children, 
  className, 
  variant = 'primary', 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const variants = {
    primary: 'bg-brand-accent text-brand-bg hover:bg-brand-accent/90',
    secondary: 'bg-brand-surface text-brand-text hover:bg-brand-surface/80 border border-brand-border',
    danger: 'bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20',
    ghost: 'bg-transparent hover:bg-brand-surface text-brand-muted hover:text-brand-text'
  };
  
  return (
    <button 
      className={cn(
        'px-4 py-2 rounded-lg font-semibold transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer text-sm',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input 
      className={cn(
        'w-full px-4 py-2 bg-brand-bg/50 border border-brand-border rounded-lg text-brand-text placeholder:text-brand-muted focus:outline-none focus:ring-2 focus:ring-brand-accent/20 focus:border-brand-accent transition-all',
        className
      )}
      {...props}
    />
  );
}

function Card({ children, className, hoverable, ...props }: { children: React.ReactNode; className?: string; hoverable?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        'bg-linear-to-br from-brand-surface to-brand-bg border border-white/5 rounded-2xl p-6 shadow-xl', 
        hoverable && 'hover:border-brand-accent/30 transition-all cursor-pointer',
        className
      )} 
      {...props}
    >
      {children}
    </div>
  );
}

// --- Views ---

function DashboardView({ logs }: { logs: WorkoutLog[] }) {
  const chartData = logs.slice().reverse().map(log => ({
    date: formatDate(log.date?.toDate() || new Date()),
    count: log.exercises.length
  }));

  const totalWorkouts = logs.length;
  const lastWorkout = logs[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Evening Performance</h1>
          <p className="text-brand-muted mt-1">You are consistently hitting your weekly volume goals.</p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-xs text-brand-muted uppercase tracking-widest font-bold">Account Level</p>
          <p className="text-brand-accent font-bold">Elite Athlete</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div>
            <p className="text-[10px] text-brand-muted font-bold uppercase tracking-[0.2em] mb-2">Total Workouts</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-bold">{totalWorkouts}</p>
              <Dumbbell className="w-5 h-5 text-brand-accent/50" />
            </div>
            <p className="text-[10px] text-green-400 mt-2 font-medium">↑ 12% from last week</p>
          </div>
        </Card>
        <Card>
          <div>
            <p className="text-[10px] text-brand-muted font-bold uppercase tracking-[0.2em] mb-2">Avg. Intensity</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-bold">84%</p>
              <TrendingUp className="w-5 h-5 text-brand-accent/50" />
            </div>
            <p className="text-[10px] text-brand-accent mt-2 font-medium">Steady growth</p>
          </div>
        </Card>
        <Card>
          <div>
            <p className="text-[10px] text-brand-muted font-bold uppercase tracking-[0.2em] mb-2">Last Session</p>
            <div className="flex items-center justify-between">
              <p className="text-xl font-bold">
                {lastWorkout ? formatDate(lastWorkout.date?.toDate()) : 'None yet'}
              </p>
              <Calendar className="w-5 h-5 text-brand-accent/50" />
            </div>
            <p className="text-[10px] text-brand-muted mt-2 font-medium">4 days until next rest</p>
          </div>
        </Card>
      </div>

      <Card className="h-80 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4">
           <span className="text-[10px] bg-brand-accent/10 text-brand-accent px-2 py-1 rounded font-bold uppercase tracking-widest">Live Flow</span>
        </div>
        <p className="text-xs text-brand-muted font-bold uppercase tracking-widest mb-8">Performance Volume</p>
        <ResponsiveContainer width="100%" height="80%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
            <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
            <Tooltip 
              contentStyle={{ backgroundColor: '#1e293b', borderRadius: '12px', border: '1px solid #334155', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }}
              itemStyle={{ color: '#38bdf8' }}
            />
            <Line 
              type="monotone" 
              dataKey="count" 
              stroke="#38bdf8" 
              strokeWidth={3} 
              dot={{ r: 4, fill: '#38bdf8', strokeWidth: 0 }}
              activeDot={{ r: 6, fill: '#fff' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

function RoutinesView({ routines, onLogWorkout }: { routines: Routine[], onLogWorkout: (r: Routine) => void }) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newExercises, setNewExercises] = useState<Exercise[]>([{ name: '', targetSets: 3, targetReps: '10-12' }]);
  const { user } = useAuth();

  const handleAddRoutine = async () => {
    if (!user || !newName) return;
    try {
      await addDoc(collection(db, 'routines'), {
        userId: user.uid,
        name: newName,
        description: newDesc,
        exercises: newExercises.filter(ex => ex.name),
        createdAt: serverTimestamp()
      });
      setIsAdding(false);
      resetForm();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'routines');
    }
  };

  const resetForm = () => {
    setNewName('');
    setNewDesc('');
    setNewExercises([{ name: '', targetSets: 3, targetReps: '10-12' }]);
  };

  const removeRoutine = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'routines', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `routines/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Routines</h1>
          <p className="text-brand-muted mt-1">Master your performance blueprint.</p>
        </div>
        <Button onClick={() => setIsAdding(!isAdding)}>
          <Plus className="w-4 h-4" />
          {isAdding ? 'Cancel' : 'New Blueprint'}
        </Button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
          >
            <Card className="border-brand-accent/20 bg-brand-surface/80 backdrop-blur-xl">
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input placeholder="Routine Name" value={newName} onChange={e => setNewName(e.target.value)} />
                  <Input placeholder="Strategy Goal" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                </div>
                
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-brand-muted">Loadout Configuration</p>
                  {newExercises.map((ex, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <Input 
                        placeholder="Exercise" 
                        value={ex.name} 
                        onChange={e => {
                          const updated = [...newExercises];
                          updated[idx].name = e.target.value;
                          setNewExercises(updated);
                        }} 
                      />
                      <Input 
                        type="number" 
                        className="w-20 shrink-0" 
                        placeholder="Sets" 
                        value={ex.targetSets} 
                        onChange={e => {
                          const updated = [...newExercises];
                          updated[idx].targetSets = Number(e.target.value);
                          setNewExercises(updated);
                        }} 
                      />
                      <Input 
                        className="w-32 shrink-0" 
                        placeholder="Reps" 
                        value={ex.targetReps} 
                        onChange={e => {
                          const updated = [...newExercises];
                          updated[idx].targetReps = e.target.value;
                          setNewExercises(updated);
                        }} 
                      />
                    </div>
                  ))}
                  <Button variant="ghost" className="text-[10px] py-1 px-2" onClick={() => setNewExercises([...newExercises, { name: '', targetSets: 3, targetReps: '10-12' }])}>
                    <Plus className="w-3 h-3" /> Add Exercise
                  </Button>
                </div>

                <div className="pt-4 flex justify-end gap-2 border-t border-brand-border/50">
                   <Button variant="secondary" onClick={() => setIsAdding(false)}>Cancel</Button>
                   <Button onClick={handleAddRoutine}>Initialize Protocol</Button>
                </div>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {routines.map(routine => (
          <Card key={routine.id} className="group flex flex-col hover:border-brand-accent/50 transition-colors">
            <div className="flex flex-col h-full">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-accent animate-pulse" />
                  <h3 className="text-lg font-bold text-white">{routine.name}</h3>
                </div>
                <button 
                  onClick={() => removeRoutine(routine.id)}
                  className="opacity-0 group-hover:opacity-100 p-2 text-brand-muted hover:text-red-400 transition-all"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-brand-muted mb-6 flex-grow leading-relaxed uppercase tracking-wider">{routine.description || 'General Conditioning'}</p>
              
              <div className="space-y-4">
                <div className="space-y-1.5">
                  {routine.exercises.slice(0, 4).map((ex, idx) => (
                    <div key={idx} className="flex items-center justify-between text-[11px] text-brand-text bg-white/5 px-3 py-2 rounded-lg border border-white/5">
                      <span className="font-medium">{ex.name}</span>
                      <span className="text-brand-accent font-bold">{ex.targetSets} × {ex.targetReps}</span>
                    </div>
                  ))}
                </div>
                <Button className="w-full mt-4" onClick={() => onLogWorkout(routine)}>
                  Execute
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function LogWorkoutView({ routine, onComplete, onCancel }: { routine: Routine, onComplete: () => void, onCancel: () => void }) {
  const [exercises, setExercises] = useState<LogExercise[]>(
    routine.exercises.map(ex => ({
      exerciseName: ex.name,
      sets: Array.from({ length: ex.targetSets || 1 }).map(() => ({ weight: 0, reps: 0 }))
    }))
  );
  const { user } = useAuth();

  const handleSave = async () => {
    if (!user) return;
    try {
      await addDoc(collection(db, 'workout_logs'), {
        userId: user.uid,
        routineId: routine.id,
        routineName: routine.name,
        date: serverTimestamp(),
        exercises: exercises.filter(ex => ex.sets.some(s => s.reps > 0))
      });
      onComplete();
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, 'workout_logs');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Active Session</h1>
          <p className="text-brand-muted mt-1">Executing: {routine.name}</p>
        </div>
        <Button variant="secondary" onClick={onCancel}>Abort</Button>
      </div>

      <div className="space-y-6">
        {exercises.map((ex, exIdx) => (
          <Card key={exIdx} className="border-brand-border/40">
            <h3 className="font-bold text-brand-accent mb-6 uppercase tracking-widest text-sm">{ex.exerciseName}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-4 text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] px-2 mb-2">
                <span>Set</span>
                <span>Load</span>
                <span>Reps</span>
                <span className="text-center">State</span>
              </div>
              {ex.sets.map((set, setIdx) => (
                <div key={setIdx} className="grid grid-cols-4 gap-4 items-center bg-white/5 p-2 rounded-xl border border-white/5">
                  <div className="w-8 h-8 rounded-lg bg-brand-surface border border-white/10 flex items-center justify-center text-xs font-bold text-zinc-300 ml-2">
                    {setIdx + 1}
                  </div>
                  <Input 
                    type="number" 
                    placeholder="0" 
                    className="h-10 text-center"
                    value={set.weight || ''} 
                    onChange={e => {
                      const updated = [...exercises];
                      updated[exIdx].sets[setIdx].weight = Number(e.target.value);
                      setExercises(updated);
                    }}
                  />
                  <Input 
                    type="number" 
                    placeholder="0"
                    className="h-10 text-center"
                    value={set.reps || ''} 
                    onChange={e => {
                      const updated = [...exercises];
                      updated[exIdx].sets[setIdx].reps = Number(e.target.value);
                      setExercises(updated);
                    }}
                  />
                  <div className="flex justify-center">
                    <button 
                      onClick={() => {
                        const updated = [...exercises];
                        // Toggle logic could go here, but focusing on UI
                        setExercises(updated);
                      }}
                      className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center transition-all border",
                        set.reps > 0 ? "bg-green-500/10 text-green-400 border-green-500/30" : "bg-brand-surface text-brand-muted border-white/5"
                      )}
                    >
                      {set.reps > 0 ? <CheckCircle2 className="w-5 h-5" /> : <div className="w-2 h-2 rounded-full bg-brand-muted/30" />}
                    </button>
                  </div>
                </div>
              ))}
              <Button variant="ghost" className="text-[10px] w-full mt-2 uppercase tracking-widest" onClick={() => {
                const updated = [...exercises];
                updated[exIdx].sets.push({ weight: 0, reps: 0 });
                setExercises(updated);
              }}>
                <Plus className="w-3 h-3" /> Add Set Record
              </Button>
            </div>
          </Card>
        ))}
      </div>

      <Button className="w-full py-5 text-lg font-bold uppercase tracking-widest shadow-2xl shadow-brand-accent/20" onClick={handleSave}>
        Finalize Data Log
      </Button>
    </div>
  );
}

function HistoryView({ logs }: { logs: WorkoutLog[] }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white uppercase">Archive</h1>
        <p className="text-brand-muted mt-1">Review your telemetry.</p>
      </div>

      <div className="space-y-4">
        {logs.map(log => (
          <Card key={log.id} className="border-brand-border/30 hover:bg-white/[0.02] transition-colors">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-2 h-2 rounded-full bg-brand-accent shadow-[0_0_8px_rgba(56,189,248,0.5)]" />
                  <h3 className="font-bold text-white uppercase tracking-tight text-lg">{log.routineName || 'Custom Protocol'}</h3>
                  <span className="text-[10px] text-brand-muted font-black border border-brand-border px-2 py-0.5 rounded uppercase">{formatDate(log.date?.toDate())}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {log.exercises.map((ex, i) => (
                    <span key={i} className="text-[9px] font-bold bg-brand-bg text-brand-muted px-2 py-1 rounded-lg border border-white/5 uppercase tracking-widest">
                      {ex.exerciseName}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-8 bg-brand-bg/50 p-4 rounded-2xl border border-white/5">
                <div className="text-center">
                  <p className="text-[9px] text-brand-muted font-black uppercase tracking-[0.2em] mb-1">Payload</p>
                  <p className="font-black text-brand-accent text-xl">{log.exercises.length}</p>
                </div>
                <div className="text-center border-l border-white/5 pl-8">
                  <p className="text-[9px] text-brand-muted font-black uppercase tracking-[0.2em] mb-1">Total Mass</p>
                  <p className="font-black text-white text-xl">
                    {log.exercises.reduce((acc, ex) => acc + ex.sets.reduce((sAcc, s) => sAcc + (s.weight * s.reps), 0), 0)}
                    <span className="text-[10px] ml-1 text-brand-muted uppercase">Lbs</span>
                  </p>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// --- Main App ---

function MainApp() {
  const { user } = useAuth();
  const [view, setView] = useState<'dash' | 'routines' | 'history' | 'logging'>('dash');
  const [activeRoutine, setActiveRoutine] = useState<Routine | null>(null);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);

  useEffect(() => {
    // Connection test
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.error("Please check your Firebase configuration.");
        }
      }
    };
    testConnection();

    if (!user) return;

    const qRoutines = query(collection(db, 'routines'), where('userId', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubRoutines = onSnapshot(qRoutines, (snap) => {
      setRoutines(snap.docs.map(d => ({ id: d.id, ...d.data() } as Routine)));
    });

    const qLogs = query(collection(db, 'workout_logs'), where('userId', '==', user.uid), orderBy('date', 'desc'));
    const unsubLogs = onSnapshot(qLogs, (snap) => {
      setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() } as WorkoutLog)));
    });

    return () => {
      unsubRoutines();
      unsubLogs();
    };
  }, [user]);

  const handleStartWorkout = (r: Routine) => {
    setActiveRoutine(r);
    setView('logging');
  };

  const menuItems = [
    { id: 'dash', icon: LayoutDashboard, label: 'Dashboard' },
    { id: 'routines', icon: Dumbbell, label: 'Routines' },
    { id: 'history', icon: HistoryIcon, label: 'History' },
  ];

  if (!user) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-6 relative overflow-hidden">
        {/* Decorative elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-brand-accent/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-brand-accent/10 rounded-full blur-[120px]" />
        
        <div className="max-w-md w-full text-center space-y-12 relative z-10">
          <div className="p-1 rounded-3xl bg-linear-to-b from-brand-accent to-brand-accent/20 w-24 h-24 mx-auto rotate-12">
            <div className="bg-brand-bg rounded-[calc(1.5rem-1px)] w-full h-full flex items-center justify-center">
              <Dumbbell className="text-brand-accent w-10 h-10" />
            </div>
          </div>
          <div>
            <h1 className="text-6xl font-black tracking-tighter text-white">AURA</h1>
            <p className="text-brand-muted mt-6 text-lg font-medium leading-relaxed">Optimization starts with precision. Track your evolution with the elite fitness interface.</p>
          </div>
          <Button className="w-full py-4 text-lg rounded-2xl shadow-2xl shadow-brand-accent/20" onClick={loginWithGoogle}>
            Enter the Grid
          </Button>
          <p className="text-[10px] text-brand-muted font-bold uppercase tracking-[0.3em]">Authorized Access Only</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-bg flex flex-col md:flex-row text-brand-text">
      {/* Sidebar - Desktop */}
      <aside className="hidden md:flex flex-col w-64 border-r border-white/5 bg-brand-surface p-8 justify-between shrink-0">
        <div className="space-y-12">
          <div className="flex items-center gap-3 px-2">
            <div className="bg-brand-accent p-1.5 rounded-lg">
              <Dumbbell className="text-brand-bg w-5 h-5" />
            </div>
            <span className="font-extrabold tracking-tighter text-2xl text-brand-accent">AURA</span>
          </div>
          
          <nav className="space-y-2">
            {menuItems.map(item => (
              <button
                key={item.id}
                onClick={() => setView(item.id as any)}
                className={cn(
                  "w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all font-bold text-sm uppercase tracking-widest",
                  view === item.id 
                    ? "bg-white/5 text-brand-accent border border-white/5" 
                    : "text-brand-muted hover:text-brand-text hover:bg-white/5"
                )}
              >
                <item.icon className={cn("w-5 h-5", view === item.id ? "text-brand-accent" : "text-brand-muted")} />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-3 px-2 py-4 border-t border-white/5 pt-8">
            <img src={user.photoURL || ''} alt="" className="w-10 h-10 rounded-xl ring-2 ring-brand-accent/20" />
            <div className="truncate">
              <p className="text-sm font-bold truncate text-white uppercase tracking-tight">{user.displayName}</p>
              <p className="text-[10px] text-brand-muted truncate font-medium">{user.email}</p>
            </div>
          </div>
          <Button variant="ghost" className="w-full justify-start px-4 text-xs font-bold uppercase tracking-widest" onClick={logout}>
            <LogOut className="w-4 h-4" />
            Terminate
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-grow overflow-y-auto h-screen relative bg-brand-bg">
        {/* Subtle background glow */}
        <div className="fixed top-0 right-0 w-[50%] h-[50%] bg-brand-accent/5 rounded-full blur-[150px] -z-10" />
        
        <div className="max-w-6xl mx-auto p-6 md:p-12 pb-32 md:pb-12">
          <AnimatePresence mode="wait">
            <motion.div
              key={view + (activeRoutine?.id || '')}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
            >
              {view === 'dash' && <DashboardView logs={logs} />}
              {view === 'routines' && <RoutinesView routines={routines} onLogWorkout={handleStartWorkout} />}
              {view === 'history' && <HistoryView logs={logs} />}
              {view === 'logging' && activeRoutine && (
                <LogWorkoutView 
                  routine={activeRoutine} 
                  onComplete={() => { setView('history'); setActiveRoutine(null); }} 
                  onCancel={() => { setView('routines'); setActiveRoutine(null); }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Nav */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-brand-surface/80 backdrop-blur-xl border-t border-white/5 p-4 flex justify-around items-center z-50">
        {menuItems.map(item => (
          <button
            key={item.id}
            onClick={() => setView(item.id as any)}
            className={cn(
              "flex flex-col items-center gap-1.5 transition-all p-2 rounded-xl",
              view === item.id ? "bg-brand-accent/10 text-brand-accent" : "text-brand-muted"
            )}
          >
            <item.icon className="w-6 h-6" />
            <span className="text-[9px] font-black uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
