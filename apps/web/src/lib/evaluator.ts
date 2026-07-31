import type { EvaluationFrame, FeedbackCue, MovementId } from "@bodytracking/shared";
import { average, angle, distance } from "./geometry";

export interface PosePoint {
  name: string;
  x: number;
  y: number;
  score?: number;
}

type PoseMap = Record<string, PosePoint | undefined>;

interface MovementState {
  phase: "start" | "down" | "up" | "open" | "closed" | "extended" | "guard";
  reps: number;
}

const MIN_SCORE = 0.2;

function getPoseMap(points: PosePoint[]): PoseMap {
  return points.reduce<PoseMap>((acc, point) => {
    acc[point.name] = point;
    return acc;
  }, {});
}

function pointConfidence(points: Array<PosePoint | undefined>): number {
  const scores = points.map((point) => point?.score ?? 0);
  return Math.min(...scores);
}

function confidenceGuard(points: Array<PosePoint | undefined>): boolean {
  return pointConfidence(points) >= MIN_SCORE;
}

function cue(message: string, severity: "info" | "warning" = "info"): FeedbackCue {
  return { message, severity };
}

export function createMovementState(): MovementState {
  return { phase: "start", reps: 0 };
}

export function evaluateMovement(
  movementId: MovementId,
  points: PosePoint[],
  state: MovementState,
  timestamp: number
): EvaluationFrame {
  const pose = getPoseMap(points);
  let repDelta = 0;
  let formScore = 65;
  let confidence = 0;
  const cues: FeedbackCue[] = [];

  const ls = pose.left_shoulder;
  const rs = pose.right_shoulder;
  const le = pose.left_elbow;
  const re = pose.right_elbow;
  const lw = pose.left_wrist;
  const rw = pose.right_wrist;
  const lh = pose.left_hip;
  const rh = pose.right_hip;
  const lk = pose.left_knee;
  const rk = pose.right_knee;
  const la = pose.left_ankle;
  const ra = pose.right_ankle;
  const nose = pose.nose;

  const shoulderWidth =
    ls && rs
      ? Math.max(distance(ls, rs), 1)
      : 80;

  if (movementId === "push_up" && ls && le && lw && rs && re && rw && lh && rh && la && ra) {
    const elbowAngle = average([angle(ls, le, lw), angle(rs, re, rw)]);
    const bodyLine = average([angle(ls, lh, la), angle(rs, rh, ra)]);
    confidence = pointConfidence([ls, le, lw, rs, re, rw, lh, rh, la, ra]);

    if (elbowAngle < 95) {
      state.phase = "down";
    }
    if (elbowAngle > 155 && state.phase === "down") {
      state.phase = "up";
      repDelta = 1;
      state.reps += 1;
    }

    if (bodyLine < 150) {
      cues.push(cue("Keep your body straight. Avoid dropping hips.", "warning"));
      formScore = 58;
    } else {
      formScore = 85;
    }
  } else if (movementId === "jumping_jack" && lw && rw && la && ra && ls && rs && nose) {
    const handsUp = lw.y < nose.y && rw.y < nose.y;
    const feetApart = distance(la, ra) > shoulderWidth * 2;
    confidence = pointConfidence([lw, rw, la, ra, ls, rs, nose]);

    if (handsUp && feetApart) {
      state.phase = "open";
    }
    if (!handsUp && !feetApart && state.phase === "open") {
      state.phase = "closed";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = handsUp && feetApart ? 88 : 72;
    if (!handsUp) {
      cues.push(cue("Raise both hands above your head.", "warning"));
    }
  } else if (movementId === "crunch" && ls && rs && lh && rh && lk && rk) {
    const torsoAngle = average([angle(ls, lh, lk), angle(rs, rh, rk)]);
    confidence = pointConfidence([ls, rs, lh, rh, lk, rk]);

    if (torsoAngle < 105) {
      state.phase = "down";
    }
    if (torsoAngle > 145 && state.phase === "down") {
      state.phase = "up";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = torsoAngle < 130 ? 82 : 68;
    if (torsoAngle > 150) {
      cues.push(cue("Curl the torso more to complete each crunch.", "warning"));
    }
  } else if (movementId === "squat" && lh && rh && lk && rk && la && ra) {
    const kneeAngle = average([angle(lh, lk, la), angle(rh, rk, ra)]);
    confidence = pointConfidence([lh, rh, lk, rk, la, ra]);

    if (kneeAngle < 105) {
      state.phase = "down";
    }
    if (kneeAngle > 155 && state.phase === "down") {
      state.phase = "up";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = kneeAngle < 120 ? 86 : 71;
  } else if (movementId === "lunge" && lh && rh && lk && rk && la && ra) {
    const left = angle(lh, lk, la);
    const right = angle(rh, rk, ra);
    confidence = pointConfidence([lh, rh, lk, rk, la, ra]);

    const downPosition = (left < 105 && right > 130) || (right < 105 && left > 130);
    if (downPosition) {
      state.phase = "down";
    }
    if (!downPosition && state.phase === "down") {
      state.phase = "up";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = downPosition ? 84 : 73;
  } else if (movementId === "jab" && ls && rs && lw && rw) {
    const leftReach = distance(ls, lw) / shoulderWidth;
    const rightReach = distance(rs, rw) / shoulderWidth;
    const reach = Math.max(leftReach, rightReach);
    confidence = pointConfidence([ls, rs, lw, rw]);

    if (reach > 2.1) {
      state.phase = "extended";
    }
    if (reach < 1.5 && state.phase === "extended") {
      state.phase = "guard";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = reach > 1.8 ? 87 : 69;
    if (reach < 1.5) {
      cues.push(cue("Snap the punch forward and return to guard.", "warning"));
    }
  } else if (movementId === "front_kick" && lh && rh && lk && rk && la && ra) {
    const leftKick = la.y < lk.y && angle(lh, lk, la) > 145;
    const rightKick = ra.y < rk.y && angle(rh, rk, ra) > 145;
    confidence = pointConfidence([lh, rh, lk, rk, la, ra]);

    if (leftKick || rightKick) {
      state.phase = "extended";
    }
    if (!(leftKick || rightKick) && state.phase === "extended") {
      state.phase = "guard";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = leftKick || rightKick ? 83 : 70;
  } else if (movementId === "roundhouse_kick" && lh && rh && lk && rk && la && ra) {
    const leftRound = Math.abs(la.x - lh.x) > shoulderWidth * 1.4 && angle(lh, lk, la) > 130;
    const rightRound = Math.abs(ra.x - rh.x) > shoulderWidth * 1.4 && angle(rh, rk, ra) > 130;
    confidence = pointConfidence([lh, rh, lk, rk, la, ra]);

    if (leftRound || rightRound) {
      state.phase = "extended";
    }
    if (!(leftRound || rightRound) && state.phase === "extended") {
      state.phase = "guard";
      repDelta = 1;
      state.reps += 1;
    }

    formScore = leftRound || rightRound ? 81 : 67;
  } else if (movementId === "plank" && ls && rs && lh && rh && la && ra) {
    const bodyLine = average([angle(ls, lh, la), angle(rs, rh, ra)]);
    confidence = pointConfidence([ls, rs, lh, rh, la, ra]);
    formScore = Math.min(100, Math.max(0, bodyLine - 70));
    if (bodyLine < 150) {
      cues.push(cue("Lift your hips slightly and tighten core.", "warning"));
    }
  } else if (movementId === "tree_pose" && lh && rh && lk && rk && la && ra) {
    const leftFootOnRightLeg = distance(la, rk) < shoulderWidth * 0.8;
    const rightFootOnLeftLeg = distance(ra, lk) < shoulderWidth * 0.8;
    confidence = pointConfidence([lh, rh, lk, rk, la, ra]);
    formScore = leftFootOnRightLeg || rightFootOnLeftLeg ? 86 : 61;
    if (!(leftFootOnRightLeg || rightFootOnLeftLeg)) {
      cues.push(cue("Place one foot against the opposite inner leg.", "warning"));
    }
  } else if (movementId === "warrior_ii" && ls && rs && lw && rw && lh && rh && lk && rk && la && ra) {
    const armsLevel = Math.abs(lw.y - ls.y) < shoulderWidth * 0.4 && Math.abs(rw.y - rs.y) < shoulderWidth * 0.4;
    const leftBend = angle(lh, lk, la) < 120 && angle(rh, rk, ra) > 145;
    const rightBend = angle(rh, rk, ra) < 120 && angle(lh, lk, la) > 145;
    confidence = pointConfidence([ls, rs, lw, rw, lh, rh, lk, rk, la, ra]);
    formScore = armsLevel && (leftBend || rightBend) ? 89 : 64;
    if (!armsLevel) {
      cues.push(cue("Extend both arms straight at shoulder level.", "warning"));
    }
  } else if (movementId === "downward_dog" && ls && rs && lh && rh && lk && rk && la && ra) {
    const leftHipAngle = angle(ls, lh, la);
    const rightHipAngle = angle(rs, rh, ra);
    const hipsHigh = lh.y < lk.y && rh.y < rk.y;
    confidence = pointConfidence([ls, rs, lh, rh, lk, rk, la, ra]);

    const inRange = average([leftHipAngle, rightHipAngle]) > 45 && average([leftHipAngle, rightHipAngle]) < 115;
    formScore = hipsHigh && inRange ? 87 : 63;
    if (!hipsHigh) {
      cues.push(cue("Push hips up to form an inverted V shape.", "warning"));
    }
  } else {
    confidence = 0;
    cues.push(cue("Move fully into frame so key joints are visible.", "warning"));
    formScore = 0;
  }

  if (!confidenceGuard([ls, rs, lh, rh])) {
    cues.push(cue("Camera confidence is low. Improve lighting or step back.", "warning"));
    formScore = Math.min(formScore, 55);
  }

  return {
    movementId,
    confidence,
    repDelta,
    totalReps: state.reps,
    formScore: Number(formScore.toFixed(1)),
    cues,
    timestamp
  };
}
