import { useCallback, useEffect, useRef, useState } from "react";
import * as poseDetection from "@tensorflow-models/pose-detection";
import * as tf from "@tensorflow/tfjs-core";
import "@tensorflow/tfjs-backend-webgl";
import type { EvaluationFrame, MovementId } from "@bodytracking/shared";
import { createMovementState, evaluateMovement, type PosePoint } from "../lib/evaluator";
import { publishFrame } from "../lib/api";

interface PoseEngineState {
  frame: EvaluationFrame | null;
  isRunning: boolean;
  error: string | null;
}

const KEYPOINT_LINKS: Array<[string, string]> = [
  ["left_shoulder", "right_shoulder"],
  ["left_shoulder", "left_elbow"],
  ["left_elbow", "left_wrist"],
  ["right_shoulder", "right_elbow"],
  ["right_elbow", "right_wrist"],
  ["left_shoulder", "left_hip"],
  ["right_shoulder", "right_hip"],
  ["left_hip", "right_hip"],
  ["left_hip", "left_knee"],
  ["left_knee", "left_ankle"],
  ["right_hip", "right_knee"],
  ["right_knee", "right_ankle"]
];

function drawPose(canvas: HTMLCanvasElement, points: PosePoint[]): void {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }

  context.clearRect(0, 0, canvas.width, canvas.height);
  const byName = new Map(points.map((point) => [point.name, point]));

  context.lineWidth = 3;
  context.strokeStyle = "#32ff88";
  for (const [a, b] of KEYPOINT_LINKS) {
    const start = byName.get(a);
    const end = byName.get(b);
    if (!start || !end) {
      continue;
    }

    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }

  context.fillStyle = "#ffffff";
  for (const point of points) {
    if ((point.score ?? 0) < 0.2) {
      continue;
    }

    context.beginPath();
    context.arc(point.x, point.y, 4, 0, Math.PI * 2);
    context.fill();
  }
}

export function usePoseEngine(movementId: MovementId, sessionId: string) {
  const [state, setState] = useState<PoseEngineState>({
    frame: null,
    isRunning: false,
    error: null
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const detectorRef = useRef<poseDetection.PoseDetector | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const movementStateRef = useRef(createMovementState());
  const lastPublishRef = useRef<number>(0);

  useEffect(() => {
    movementStateRef.current = createMovementState();
  }, [movementId]);

  const stop = useCallback(() => {
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((track) => track.stop());
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setState((previous) => ({ ...previous, isRunning: false }));
  }, []);

  const start = useCallback(async () => {
    if (state.isRunning) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) {
      return;
    }

    try {
      setState((previous) => ({ ...previous, error: null }));
      await tf.setBackend("webgl");
      await tf.ready();

      if (!detectorRef.current) {
        detectorRef.current = await poseDetection.createDetector(
          poseDetection.SupportedModels.MoveNet,
          { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING }
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false
      });

      video.srcObject = stream;
      await video.play();

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      setState((previous) => ({ ...previous, isRunning: true }));

      const loop = async () => {
        if (!detectorRef.current || !videoRef.current || !canvasRef.current) {
          return;
        }

        const poses = await detectorRef.current.estimatePoses(videoRef.current, {
          flipHorizontal: true
        });

        const points = (poses[0]?.keypoints ?? [])
          .filter((point) => typeof point.name === "string")
          .map((point) => ({
            name: point.name as string,
            x: point.x,
            y: point.y,
            score: point.score
          }));

        drawPose(canvasRef.current, points);

        const now = Date.now();
        const frame = evaluateMovement(movementId, points, movementStateRef.current, now);
        setState((previous) => ({ ...previous, frame }));

        if (now - lastPublishRef.current > 700) {
          lastPublishRef.current = now;
          void publishFrame(sessionId, frame);
        }

        animationFrameRef.current = requestAnimationFrame(loop);
      };

      animationFrameRef.current = requestAnimationFrame(loop);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown camera error";
      setState({ frame: null, isRunning: false, error: message });
    }
  }, [movementId, sessionId, state.isRunning]);

  useEffect(() => {
    return () => stop();
  }, [stop]);

  return {
    videoRef,
    canvasRef,
    frame: state.frame,
    isRunning: state.isRunning,
    error: state.error,
    start,
    stop
  };
}
