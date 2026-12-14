import * as THREE from "three";

interface BurstParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
}

export class PooledParticles3D {
  readonly mesh: THREE.InstancedMesh;
  readonly ambientMesh: THREE.InstancedMesh;
  private readonly capacity: number;
  private readonly ambientCount: number;
  private readonly pool: BurstParticle[];
  private readonly ambientSeeds: Float32Array;
  private readonly dummy = new THREE.Object3D();
  private readonly hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  private cursor = 0;

  constructor(capacity = 140, ambientCount = 48) {
    this.capacity = capacity;
    this.ambientCount = ambientCount;

    const geo = new THREE.OctahedronGeometry(0.16, 0);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.mesh = new THREE.InstancedMesh(geo, mat, capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    this.pool = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      size: 1,
      color: new THREE.Color("#ffffff"),
    }));
    for (let i = 0; i < capacity; i++) {
      this.mesh.setMatrixAt(i, this.hiddenMatrix);
      this.mesh.setColorAt(i, this.pool[i].color);
    }
    this.mesh.instanceMatrix.needsUpdate = true;

    const ambGeo = new THREE.OctahedronGeometry(0.08, 0);
    const ambMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
    });
    this.ambientMesh = new THREE.InstancedMesh(ambGeo, ambMat, ambientCount);
    this.ambientMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.ambientMesh.frustumCulled = false;
    this.ambientSeeds = new Float32Array(ambientCount * 4);
    const warm = new THREE.Color("#fef08a");
    const cool = new THREE.Color("#bae6fd");
    for (let i = 0; i < ambientCount; i++) {
      this.ambientSeeds[i * 4] = (Math.random() - 0.5) * 44;
      this.ambientSeeds[i * 4 + 1] = 0.6 + Math.random() * 5.5;
      this.ambientSeeds[i * 4 + 2] = (Math.random() - 0.5) * 44;
      this.ambientSeeds[i * 4 + 3] = Math.random() * Math.PI * 2;
      this.ambientMesh.setColorAt(i, i % 3 === 0 ? warm : cool);
    }
    if (this.ambientMesh.instanceColor) this.ambientMesh.instanceColor.needsUpdate = true;
  }

  spawnBurst(x: number, y: number, z: number, colorHex: string, count = 8, speed = 3.5, size = 0.9) {
    for (let i = 0; i < count; i++) {
      const slot = this.pool[this.cursor];
      this.cursor = (this.cursor + 1) % this.capacity;
      const a = Math.random() * Math.PI * 2;
      const up = 0.4 + Math.random() * 0.9;
      slot.active = true;
      slot.x = x;
      slot.y = y;
      slot.z = z;
      slot.vx = Math.cos(a) * speed * (0.4 + Math.random() * 0.6);
      slot.vy = up * speed;
      slot.vz = Math.sin(a) * speed * (0.4 + Math.random() * 0.6);
      slot.maxLife = 0.38 + Math.random() * 0.28;
      slot.life = slot.maxLife;
      slot.size = size;
      slot.color.set(colorHex);
      this.mesh.setColorAt(this.cursor === 0 ? this.capacity - 1 : this.cursor - 1, slot.color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  update(dt: number, elapsed: number, centerX = 0, centerZ = 0, showAmbient = true) {
    this.ambientMesh.visible = showAmbient;
    if (showAmbient) {
      for (let i = 0; i < this.ambientCount; i++) {
        const bx = this.ambientSeeds[i * 4];
        const by = this.ambientSeeds[i * 4 + 1];
        const bz = this.ambientSeeds[i * 4 + 2];
        const ph = this.ambientSeeds[i * 4 + 3];
        this.dummy.position.set(
          centerX + bx + Math.sin(elapsed * 0.6 + ph) * 0.9,
          by + Math.sin(elapsed * 1.4 + ph * 1.7) * 0.45,
          centerZ + bz + Math.cos(elapsed * 0.55 + ph) * 0.9,
        );
        const s = 0.65 + Math.sin(elapsed * 3.0 + ph) * 0.35;
        this.dummy.scale.setScalar(s);
        this.dummy.updateMatrix();
        this.ambientMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.ambientMesh.instanceMatrix.needsUpdate = true;
    }

    let anyChanged = false;
    for (let i = 0; i < this.capacity; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      anyChanged = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        this.mesh.setMatrixAt(i, this.hiddenMatrix);
        continue;
      }
      p.vy -= 7.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const ratio = p.life / p.maxLife;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(p.size * ratio);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  clear() {
    for (let i = 0; i < this.capacity; i++) {
      this.pool[i].active = false;
      this.mesh.setMatrixAt(i, this.hiddenMatrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.ambientMesh.geometry.dispose();
    (this.ambientMesh.material as THREE.Material).dispose();
  }
}
