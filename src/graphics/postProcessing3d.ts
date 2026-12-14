import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { SSAOPass } from "three/addons/postprocessing/SSAOPass.js";
import { BokehPass } from "three/addons/postprocessing/BokehPass.js";
import { FXAAPass } from "three/addons/postprocessing/FXAAPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ColorGradePreset, GraphicsQuality, PostProcessingConfig } from "../types/game";
import { SparkColorVignetteShader } from "./threeMaterials";

export interface PostPipeline3D {
  composer: EffectComposer;
  renderPass: RenderPass;
  ssaoPass: SSAOPass | null;
  bloomPass: UnrealBloomPass;
  bokehPass: BokehPass | null;
  gradePass: ShaderPass;
  fxaaPass: FXAAPass;
  dispose: () => void;
  resize: (width: number, height: number) => void;
  configure: (pp: PostProcessingConfig | undefined, quality: GraphicsQuality) => boolean;
}

const PRESET_TO_INDEX: Record<ColorGradePreset, number> = {
  cinematic: 0,
  vivid: 1,
  moody: 2,
  retro: 3,
};

export function createEnvironmentIBL(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  isSoftwareGl: boolean,
): () => void {
  if (isSoftwareGl) return () => {};
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const room = new RoomEnvironment();
    const rt = pmrem.fromScene(room, 0.04);
    scene.environment = rt.texture;
    scene.environmentIntensity = 0.42;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      rt.dispose();
    };
  } catch {
    return () => {};
  }
}

export function createPostPipeline3D(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isSoftwareGl: boolean,
): PostPipeline3D | null {
  if (isSoftwareGl) return null;

  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  let ssaoPass: SSAOPass | null = null;
  try {
    ssaoPass = new SSAOPass(scene, camera, width, height);
    ssaoPass.kernelRadius = 0.65;
    ssaoPass.minDistance = 0.002;
    ssaoPass.maxDistance = 0.14;
    ssaoPass.enabled = false;
    composer.addPass(ssaoPass);
  } catch {
    ssaoPass = null;
  }

  const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.34, 0.4, 1.02);
  composer.addPass(bloomPass);

  let bokehPass: BokehPass | null = null;
  try {
    bokehPass = new BokehPass(scene, camera, {
      focus: 18,
      aspect: width / Math.max(1, height),
      aperture: 0.00018,
      maxblur: 0.006,
    });
    bokehPass.enabled = false;
    composer.addPass(bokehPass);
  } catch {
    bokehPass = null;
  }

  const gradePass = new ShaderPass(SparkColorVignetteShader);
  composer.addPass(gradePass);

  const fxaaPass = new FXAAPass();
  composer.addPass(fxaaPass);

  composer.addPass(new OutputPass());

  return {
    composer,
    renderPass,
    ssaoPass,
    bloomPass,
    bokehPass,
    gradePass,
    fxaaPass,
    resize: (w: number, h: number) => {
      const safeW = Math.max(2, w);
      const safeH = Math.max(2, h);
      composer.setSize(safeW, safeH);
      bloomPass.resolution.set(safeW, safeH);
      ssaoPass?.setSize(safeW, safeH);
      if (fxaaPass.material?.uniforms?.resolution) {
        const pr = renderer.getPixelRatio();
        fxaaPass.material.uniforms.resolution.value.set(1 / (safeW * pr), 1 / (safeH * pr));
      }
    },
    configure: (pp: PostProcessingConfig | undefined, quality: GraphicsQuality): boolean => {
      if (quality === "low") return false;
      const anyActive = Boolean(
        pp?.bloom || pp?.colorGrading || pp?.vignette || pp?.ao || pp?.ssao || pp?.dof || pp?.fxaa,
      );
      if (!anyActive) return false;

      if (ssaoPass) {
        ssaoPass.enabled = Boolean(pp?.ssao) && (quality === "high" || quality === "ultra");
      }
      bloomPass.enabled = Boolean(pp?.bloom);
      bloomPass.strength = pp?.bloomStrength ?? 0.35;
      if (bokehPass) {
        bokehPass.enabled = Boolean(pp?.dof) && quality === "ultra";
      }
      gradePass.uniforms["uGrading"].value = pp?.colorGrading ? 1.0 : 0.0;
      gradePass.uniforms["uVignette"].value = pp?.vignette ? 1.0 : 0.0;
      gradePass.uniforms["uAoBoost"].value = pp?.ao ? 1.0 : 0.0;
      if (gradePass.uniforms["uLutPreset"]) {
        gradePass.uniforms["uLutPreset"].value = PRESET_TO_INDEX[pp?.colorGradePreset ?? "cinematic"] ?? 0;
      }
      fxaaPass.enabled = pp?.fxaa !== false;
      return true;
    },
    dispose: () => {
      try {
        (ssaoPass as unknown as { dipose?: () => void; dispose?: () => void } | null)?.dispose?.();
        (ssaoPass as unknown as { dipose?: () => void } | null)?.dipose?.();
      } catch {
        // ignore
      }
      bloomPass.dispose();
      composer.dispose();
    },
  };
}
