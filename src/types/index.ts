export type ModuleId =
  | 'dashboard'
  | 'vision'
  | 'habits'
  | 'study'
  | 'career'
  | 'projects'
  | 'fitness'
  | 'finance'
  | 'travel'
  | 'journal'
  | 'analytics'
  | 'calendar'
  | 'settings';

export type ThemeId = 'ivory' | 'parchment' | 'espresso';

export interface UserProfile {
  name: string;
  tagline: string;
  brandName: string;
  targetYear: number;
  currency: 'INR';
  greetingStyle: 'time' | 'classic';
  savingsGoal: number;
  weeklyStudyGoalHours: number;
  weeklyWorkoutGoal: number;
  dailyQuoteIndex?: number;
}

export interface DashboardWidgetConfig {
  hero: boolean;
  priorities: boolean;
  kpiStrip: boolean;
  weeklyChart: boolean;
  milestones: boolean;
  quote: boolean;
  habitSnapshot: boolean;
  savingsSnapshot: boolean;
}

export interface NotificationSettings {
  focusSound: boolean;
  habitCelebration: boolean;
  showLiveSeconds: boolean;
  paperTexture: boolean;
  reducedMotion: boolean;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
}

export interface AppSettings {
  profile: UserProfile;
  theme: ThemeId;
  widgets: DashboardWidgetConfig;
  notifications: NotificationSettings;
  supabase: SupabaseConfig;
}

export interface PriorityTask {
  id: string;
  title: string;
  category: string;
  completed: boolean;
  date: string; // YYYY-MM-DD
  priority: 'high' | 'medium' | 'low';
  notes?: string;
}

export interface VisionMilestone {
  id: string;
  title: string;
  completed: boolean;
  targetDate?: string;
}

export type VisionStatus = 'Aspiring' | 'In Progress' | 'Achieved';

export interface VisionCard {
  id: string;
  number: string;
  category: string;
  title: string;
  subtitle: string;
  image: string;
  status: VisionStatus;
  targetDate: string;
  progress: number;
  notes: string;
  aspirations: string[];
  milestones: VisionMilestone[];
}

export type HabitCategory =
  | 'Mindset'
  | 'Engineering'
  | 'Career'
  | 'Communication'
  | 'Health'
  | 'Creative'
  | 'Discipline';

export interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  targetFrequency: string;
  reminderTime?: string;
  notes?: string;
  createdAt: string;
  /** Map of YYYY-MM-DD -> boolean */
  completions: Record<string, boolean>;
  /** Map of YYYY-MM-DD -> optional daily note */
  dailyNotes: Record<string, string>;
}

export type StudySubject =
  | 'Java'
  | 'DSA'
  | 'Spring Boot'
  | 'SQL'
  | 'System Design'
  | 'Python'
  | 'AI Security'
  | 'Game Development'
  | 'Blender'
  | 'Unreal Engine'
  | 'English Communication';

export interface StudySession {
  id: string;
  subject: StudySubject;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  durationMinutes: number;
  mode: 'Pomodoro' | 'Deep Work' | 'Manual';
  distractions: number;
  notes?: string;
}

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface SkillResource {
  id: string;
  title: string;
  url: string;
}

export interface SkillTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface TechnicalSkill {
  id: string;
  name: string;
  group: string;
  level: SkillLevel;
  progress: number;
  lastStudied?: string;
  notes: string;
  resources: SkillResource[];
  practiceTasks: SkillTask[];
  milestones: VisionMilestone[];
}

export type DsaDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface DsaProblem {
  id: string;
  title: string;
  topic: string;
  difficulty: DsaDifficulty;
  url: string;
  solved: boolean;
  dateSolved?: string;
  revisionDate?: string;
  mistakeNotes: string;
}

export type JobStatus =
  | 'Wishlist'
  | 'Applied'
  | 'Screening'
  | 'Interview'
  | 'Offer'
  | 'Rejected';

export interface InterviewRound {
  id: string;
  name: string;
  date: string;
  outcome: 'Pending' | 'Passed' | 'Rejected';
  notes?: string;
}

export interface JobApplication {
  id: string;
  company: string;
  position: string;
  location: string;
  country: string;
  isInternational: boolean;
  salaryRange: string;
  appliedDate: string;
  status: JobStatus;
  followUpDate?: string;
  notes: string;
  rounds: InterviewRound[];
}

export interface InternationalMarket {
  id: string;
  country: string;
  targetRoles: string;
  visaPath: string;
  languageGoal: string;
  notes: string;
  checklist: SkillTask[];
}

export type TaskStatus = 'Backlog' | 'In Progress' | 'Review' | 'Done';

export interface ProjectTask {
  id: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: 'high' | 'medium' | 'low';
  dueDate?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  techStack: string[];
  priority: 'high' | 'medium' | 'low';
  deadline: string;
  status: 'Active' | 'Planning' | 'Paused' | 'Completed';
  githubUrl?: string;
  screenshots: string[];
  notes: string;
  manualProgress?: number;
  useManualProgress?: boolean;
  tasks: ProjectTask[];
  milestones: VisionMilestone[];
}

export interface ExerciseCatalogItem {
  id: string;
  name: string;
  muscleGroup: string;
  equipment: string;
  notes?: string;
}

export interface WorkoutSetLog {
  id: string;
  exerciseName: string;
  sets: number;
  reps: string;
  weightKg: number;
}

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  isRestDay: boolean;
  durationMinutes: number;
  notes?: string;
  exercises: WorkoutSetLog[];
}

export interface BodyMeasurement {
  id: string;
  date: string;
  weightKg?: number;
  chestCm?: number;
  waistCm?: number;
  armsCm?: number;
  shouldersCm?: number;
  thighsCm?: number;
  bodyFatPct?: number;
  notes?: string;
}

export interface FitnessPR {
  id: string;
  exercise: string;
  record: string;
  date: string;
  notes?: string;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  label: string;
  dataUrl: string;
  notes?: string;
}

export type TransactionType = 'income' | 'expense' | 'savings';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note: string;
}

export interface BudgetCategory {
  id: string;
  category: string;
  monthlyLimit: number;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  notes?: string;
}

export interface WishlistItem {
  id: string;
  name: string;
  category: string;
  estimatedPrice: number;
  priority: 'high' | 'medium' | 'low';
  status: 'Dreaming' | 'Saving' | 'Purchased';
  notes?: string;
}

export interface TravelDestination {
  id: string;
  name: string;
  region: string;
  country: string;
  image: string;
  estimatedBudget: number;
  priority: 'high' | 'medium' | 'low';
  status: 'Planned' | 'Visited';
  targetYear: string;
  notes: string;
  memories: string;
  checklist: SkillTask[];
}

export interface AdventureItem {
  id: string;
  title: string;
  location: string;
  status: 'Planned' | 'Completed';
  targetYear: string;
  notes?: string;
}

export type JournalMood =
  | 'Calm'
  | 'Focused'
  | 'Grateful'
  | 'Energized'
  | 'Reflective'
  | 'Tired'
  | 'Challenged';

export interface JournalEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: JournalMood;
  title: string;
  diary: string;
  gratitude: string[];
  achievements: string[];
  challenges: string;
  reflection: string;
}

export interface FutureLetter {
  id: string;
  title: string;
  writtenDate: string;
  openDate: string;
  body: string;
}

export interface PrivateNote {
  id: string;
  title: string;
  category: string;
  updatedAt: string;
  body: string;
}

export type CalendarEventCategory =
  | 'Focus'
  | 'Work'
  | 'Milestone'
  | 'Workout'
  | 'Personal'
  | 'Reminder'
  | 'Travel';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: CalendarEventCategory;
  priority: 'high' | 'medium' | 'low';
  reminder?: boolean;
  description?: string;
}

export interface AppState {
  version: number;
  lastSavedAt: string;
  settings: AppSettings;
  priorities: PriorityTask[];
  visionCards: VisionCard[];
  habits: Habit[];
  studySessions: StudySession[];
  skills: TechnicalSkill[];
  dsaProblems: DsaProblem[];
  jobApplications: JobApplication[];
  internationalMarkets: InternationalMarket[];
  projects: ProjectItem[];
  exerciseDatabase: ExerciseCatalogItem[];
  workouts: WorkoutLog[];
  measurements: BodyMeasurement[];
  fitnessPRs: FitnessPR[];
  fitnessMilestones: VisionMilestone[];
  progressPhotos: ProgressPhoto[];
  transactions: Transaction[];
  budgets: BudgetCategory[];
  savingsGoals: SavingsGoal[];
  wishlist: WishlistItem[];
  destinations: TravelDestination[];
  adventures: AdventureItem[];
  journalEntries: JournalEntry[];
  futureLetters: FutureLetter[];
  privateNotes: PrivateNote[];
  calendarEvents: CalendarEvent[];
}
