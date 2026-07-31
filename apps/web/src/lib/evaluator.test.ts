import { describe, expect, it } from "vitest";
import { createMovementState, evaluateMovement, type PosePoint } from "./evaluator";

function point(name: string, x: number, y: number, score = 0.99): PosePoint {
  return { name, x, y, score };
}

describe("evaluator", () => {
  it("counts one push-up from down to up phase", () => {
    const state = createMovementState();

    const downPose: PosePoint[] = [
      point("left_shoulder", 0, 0),
      point("left_elbow", 1, 0),
      point("left_wrist", 1, 1),
      point("right_shoulder", 2, 0),
      point("right_elbow", 3, 0),
      point("right_wrist", 3, 1),
      point("left_hip", 0, 1),
      point("right_hip", 2, 1),
      point("left_ankle", 0, 2),
      point("right_ankle", 2, 2)
    ];

    const upPose: PosePoint[] = [
      point("left_shoulder", 0, 0),
      point("left_elbow", 1, 0),
      point("left_wrist", 2, 0),
      point("right_shoulder", 2, 0),
      point("right_elbow", 3, 0),
      point("right_wrist", 4, 0),
      point("left_hip", 0, 1),
      point("right_hip", 2, 1),
      point("left_ankle", 0, 2),
      point("right_ankle", 2, 2)
    ];

    const frame1 = evaluateMovement("push_up", downPose, state, 1);
    const frame2 = evaluateMovement("push_up", upPose, state, 2);

    expect(frame1.repDelta).toBe(0);
    expect(frame2.repDelta).toBe(1);
    expect(frame2.totalReps).toBe(1);
  });

  it("counts one jumping jack from open to closed", () => {
    const state = createMovementState();

    const openPose: PosePoint[] = [
      point("nose", 0, 0),
      point("left_shoulder", -0.5, 1),
      point("right_shoulder", 0.5, 1),
      point("left_wrist", -1.2, -0.4),
      point("right_wrist", 1.2, -0.4),
      point("left_ankle", -1.8, 3),
      point("right_ankle", 1.8, 3)
    ];

    const closedPose: PosePoint[] = [
      point("nose", 0, 0),
      point("left_shoulder", -0.5, 1),
      point("right_shoulder", 0.5, 1),
      point("left_wrist", -0.5, 1.6),
      point("right_wrist", 0.5, 1.6),
      point("left_ankle", -0.3, 3),
      point("right_ankle", 0.3, 3)
    ];

    evaluateMovement("jumping_jack", openPose, state, 1);
    const closedFrame = evaluateMovement("jumping_jack", closedPose, state, 2);

    expect(closedFrame.repDelta).toBe(1);
    expect(closedFrame.totalReps).toBe(1);
  });

  it("adds low confidence warning cue", () => {
    const state = createMovementState();
    const lowConfidencePose: PosePoint[] = [
      point("left_shoulder", 0, 0, 0.1),
      point("right_shoulder", 1, 0, 0.1),
      point("left_hip", 0, 1, 0.1),
      point("right_hip", 1, 1, 0.1),
      point("left_ankle", 0, 2, 0.1),
      point("right_ankle", 1, 2, 0.1)
    ];

    const frame = evaluateMovement("plank", lowConfidencePose, state, 1);

    expect(frame.formScore).toBeLessThanOrEqual(55);
    expect(frame.cues.some((item) => item.message.includes("confidence is low"))).toBe(true);
  });
});
