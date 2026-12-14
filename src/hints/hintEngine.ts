import { SparkProject } from "../types/game";

export type HintId =
  | "missing_player"
  | "missing_goal"
  | "missing_light_3d"
  | "object_no_behavior"
  | "no_rules"
  | "idle_60s";

export type HintActionType =
  | "add_player"
  | "add_goal"
  | "add_light"
  | "open_inspector"
  | "open_rules"
  | "press_play";

export interface ActiveHint {
  id: HintId;
  title: string;
  body: string;
  actionLabel?: string;
  actionType?: HintActionType;
}

export interface HintEvaluationInput {
  project: SparkProject;
  selectedObjectId: string | null;
  isPlaying: boolean;
  idleSeconds: number;
  dismissedIds: string[];
}

export function evaluateSceneHints({
  project,
  selectedObjectId,
  isPlaying,
  idleSeconds,
  dismissedIds,
}: HintEvaluationInput): ActiveHint | null {
  if (isPlaying) return null;

  const scene = project.scenes.find((s) => s.id === project.activeSceneId) ?? project.scenes[0];
  if (!scene) return null;

  const dismissed = new Set(dismissedIds);

  // 1. Missing Player
  const hasPlayer = scene.objects.some((o) => o.behavior === "player" || o.kind === "player");
  if (!hasPlayer && !dismissed.has("missing_player")) {
    return {
      id: "missing_player",
      title: "Your scene needs a Player",
      body: "Add a Hero Player (or set an object's Behavior to Player) so you can move around when you press Play.",
      actionLabel: "Add Hero Player",
      actionType: "add_player",
    };
  }

  // 2. 3D scene has no light
  if (project.dimension === "3d") {
    const hasLight = scene.objects.some((o) => o.kind === "light");
    if (!hasLight && !dismissed.has("missing_light_3d") && (scene.ambientIntensity ?? 0.6) < 0.35 && (scene.sunIntensity ?? 1.0) < 0.2) {
      return {
        id: "missing_light_3d",
        title: "3D scene looks very dark",
        body: "There is no light source or bright sun in this 3D scene. Add a Point Light or raise Sun brightness in World & FX.",
        actionLabel: "Add Point Light",
        actionType: "add_light",
      };
    }
    if (!hasLight && !dismissed.has("missing_light_3d") && scene.objects.length >= 2) {
      return {
        id: "missing_light_3d",
        title: "Tip: Add dynamic 3D lighting",
        body: "No Point or Spot Light is placed yet. Adding a light makes gems, trees, and characters pop with warm highlights.",
        actionLabel: "Add Point Light",
        actionType: "add_light",
      };
    }
  }

  // 3. Missing Goal & no win rule
  const hasGoal = scene.objects.some((o) => o.behavior === "goal" || o.kind === "goal");
  const hasWinRule = scene.rules.some((r) => r.then === "win_game" || r.then === "next_scene");
  if (!hasGoal && !hasWinRule && !dismissed.has("missing_goal")) {
    return {
      id: "missing_goal",
      title: "How do players win?",
      body: "Place a Goal Flag in your scene or add a When/Then win rule so players have something to reach!",
      actionLabel: "Add Goal Flag",
      actionType: "add_goal",
    };
  }

  // 4. Selected object has behavior "none" (excluding decorative terrain/water/light)
  const selected = selectedObjectId ? scene.objects.find((o) => o.id === selectedObjectId) : null;
  if (
    selected &&
    selected.behavior === "none" &&
    selected.kind !== "terrain" &&
    selected.kind !== "water" &&
    selected.kind !== "light" &&
    !dismissed.has("object_no_behavior")
  ) {
    return {
      id: "object_no_behavior",
      title: `"${selected.name}" has no behavior yet`,
      body: "In the right-hand Inspector panel, try picking a One-Click Behavior like Collectible, Moving Platform, or Enemy Patrol.",
      actionLabel: "Open Inspector",
      actionType: "open_inspector",
    };
  }

  // 5. Scene has no When / Then rules
  if (scene.rules.length === 0 && !dismissed.has("no_rules")) {
    return {
      id: "no_rules",
      title: "Add your first When / Then rule",
      body: "Rules bring your game to life—for example, 'When player presses Space -> Jump' or 'When player touches Coin -> Add 1 score'.",
      actionLabel: "Open Rules Tab",
      actionType: "open_rules",
    };
  }

  // 6. Idle for 60s+
  if (idleSeconds >= 60 && !dismissed.has("idle_60s")) {
    return {
      id: "idle_60s",
      title: "Need a quick idea?",
      body: "Try pressing Play to test what you have so far, or drop a Gold Coin or Patrol Slime from the Asset Browser below!",
      actionLabel: "Press Play",
      actionType: "press_play",
    };
  }

  return null;
}
