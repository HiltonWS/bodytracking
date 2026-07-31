export type MovementCategory = "calisthenics" | "yoga" | "martial_arts";

export type MovementId =
  | "push_up"
  | "jumping_jack"
  | "crunch"
  | "squat"
  | "lunge"
  | "plank"
  | "tree_pose"
  | "warrior_ii"
  | "downward_dog"
  | "jab"
  | "front_kick"
  | "roundhouse_kick";

export interface MovementDefinition {
  id: MovementId;
  label: string;
  category: MovementCategory;
  repBased: boolean;
}

export const MOVEMENTS: MovementDefinition[] = [
  { id: "push_up", label: "Push-Up", category: "calisthenics", repBased: true },
  { id: "jumping_jack", label: "Jumping Jack", category: "calisthenics", repBased: true },
  { id: "crunch", label: "Crunch", category: "calisthenics", repBased: true },
  { id: "squat", label: "Squat", category: "calisthenics", repBased: true },
  { id: "lunge", label: "Lunge", category: "calisthenics", repBased: true },
  { id: "plank", label: "Plank", category: "yoga", repBased: false },
  { id: "tree_pose", label: "Tree Pose", category: "yoga", repBased: false },
  { id: "warrior_ii", label: "Warrior II", category: "yoga", repBased: false },
  { id: "downward_dog", label: "Downward Dog", category: "yoga", repBased: false },
  { id: "jab", label: "Jab", category: "martial_arts", repBased: true },
  { id: "front_kick", label: "Front Kick", category: "martial_arts", repBased: true },
  { id: "roundhouse_kick", label: "Roundhouse Kick", category: "martial_arts", repBased: true }
];

export interface FeedbackCue {
  message: string;
  severity: "info" | "warning";
}

export interface EvaluationFrame {
  movementId: MovementId;
  confidence: number;
  repDelta: number;
  totalReps: number;
  formScore: number;
  cues: FeedbackCue[];
  timestamp: number;
}

export interface SessionEvent {
  sessionId: string;
  userId?: string;
  frame: EvaluationFrame;
}
