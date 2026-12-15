import * as THREE from 'three';
import { getStageById, getTerrainHeight } from './stages';
import { StageId } from './types';

export interface DestructibleProp {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  radius: number;
  destroyed: boolean;
}

export interface BuiltStage {
  group: THREE.Group;
  skyMaterial: THREE.ShaderMaterial;
  sunLight: THREE.DirectionalLight;
  destructibles: DestructibleProp[];
  dispose: () => void;
}

export function buildStageScene(
  stageId: StageId,
  scene: THREE.Scene,
  maxAnisotropy: number,
  shadowsEnabled = true
): BuiltStage {
  const stage = getStageById(stageId);
  const group = new THREE.Group();
  const destructibles: DestructibleProp[] = [];

  scene.fog = new THREE.FogExp2(stage.fogColor, stage.fogDensity);
  scene.background = new THREE.Color(stage.skyHorizon);

  const isSpace =
    stageId === 'top_arena' ||
    stageId === 'beerus_planet' ||
    stageId === 'planet_vegeta' ||
    stageId === 'space_orbit' ||
    stageId === 'zeno_palace' ||
    stageId === 'king_kai_planet' ||
    stageId === 'tsufuru_planet';

  // Sky Dome Shader
  const skyGeo = new THREE.SphereGeometry(760, 32, 20);
  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTopColor: { value: new THREE.Color(stage.skyTop) },
      uHorizonColor: { value: new THREE.Color(stage.skyHorizon) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.55, -0.6).normalize() },
      uSunColor: { value: new THREE.Color(stage.sunColor) },
      uIsSpace: { value: isSpace ? 1.0 : 0.0 },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform float uIsSpace;
      varying vec3 vWorldPosition;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldPosition);
        float h = clamp(dir.y * 0.9 + 0.15, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.72));

        float sunAmt = max(dot(dir, uSunDir), 0.0);
        col += uSunColor * pow(sunAmt, 42.0) * 0.7;
        col += uSunColor * pow(sunAmt, 6.0) * 0.16;

        if (uIsSpace > 0.5) {
          float star = step(0.9965, hash(floor(dir * 260.0)));
          col += vec3(0.9, 0.94, 1.0) * star;
          float aurora = sin(dir.x * 6.0 + dir.z * 4.0) * 0.5 + 0.5;
          col += vec3(0.28, 0.12, 0.48) * aurora * smoothstep(0.0, 0.5, dir.y) * 0.3;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(skyGeo, skyMaterial));

  const hemi = new THREE.HemisphereLight(stage.hemiSky, stage.hemiGround, 0.88);
  group.add(hemi);

  const sunLight = new THREE.DirectionalLight(stage.sunColor, stage.sunIntensity);
  sunLight.position.set(85, 115, -75);
  sunLight.castShadow = shadowsEnabled;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 360;
  const d = 95;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  group.add(sunLight);

  const rimLight = new THREE.DirectionalLight(stage.skyTop, 0.55);
  rimLight.position.set(-70, 45, 80);
  group.add(rimLight);

  const groundTex = createTerrainTexture(stage.groundPrimary, stage.groundSecondary, stageId);
  groundTex.anisotropy = maxAnisotropy;

  const isFloatingPlatform =
    stageId === 'top_arena' ||
    stageId === 'kami_lookout' ||
    stageId === 'space_orbit' ||
    stageId === 'zeno_palace';

  if (isFloatingPlatform) {
    const arenaGeo = new THREE.CylinderGeometry(135, 115, 14, 64);
    const arena = new THREE.Mesh(
      arenaGeo,
      new THREE.MeshStandardMaterial({
        map: groundTex,
        roughness: stageId === 'zeno_palace' ? 0.35 : 0.72,
        metalness: stageId === 'zeno_palace' || stageId === 'space_orbit' ? 0.32 : 0.12,
      })
    );
    arena.position.y = -7;
    arena.receiveShadow = true;
    group.add(arena);

    if (stageId === 'top_arena') {
      const centralPillar = new THREE.Mesh(
        new THREE.CylinderGeometry(8, 10, 42, 16),
        new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.55, metalness: 0.35 })
      );
      centralPillar.position.set(0, 21, -78);
      group.add(centralPillar);
    }

    const centralDais = new THREE.Mesh(
      new THREE.CylinderGeometry(24, 26, 1.8, 48),
      new THREE.MeshStandardMaterial({
        color: stageId === 'zeno_palace' ? '#F59E0B' : '#475569',
        roughness: 0.55,
        metalness: 0.28,
      })
    );
    centralDais.position.y = 0.7;
    centralDais.receiveShadow = true;
    group.add(centralDais);
  } else if (stageId === 'snake_way') {
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(56, 5, 420),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.65, metalness: 0.1 })
    );
    bridge.position.y = -1.3;
    bridge.receiveShadow = true;
    group.add(bridge);
  } else {
    const terrainSize = 760;
    const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, 96, 96);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, getTerrainHeight(stageId, x, z));
    }
    terrainGeo.computeVertexNormals();
    const terrainMesh = new THREE.Mesh(
      terrainGeo,
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.85, metalness: 0.05 })
    );
    terrainMesh.receiveShadow = true;
    group.add(terrainMesh);
  }

  // Stage-specific iconic landmarks
  if (stageId === 'world_tournament') {
    const ring = new THREE.Mesh(
      new THREE.BoxGeometry(84, 3.6, 84),
      new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.55, metalness: 0.05 })
    );
    ring.position.y = 0;
    ring.receiveShadow = true;
    group.add(ring);

    const archMat = new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.4, metalness: 0.3 });
    const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 22, 12), archMat);
    leftPost.position.set(-16, 11, -44);
    const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 22, 12), archMat);
    rightPost.position.set(16, 11, -44);
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(38, 3.2, 3.2), archMat);
    topBeam.position.set(0, 22, -44);
    group.add(leftPost, rightPost, topBeam);
  } else if (stageId === 'cell_games') {
    const ring = new THREE.Mesh(
      new THREE.BoxGeometry(84, 3.6, 84),
      new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.48, metalness: 0.15 })
    );
    ring.receiveShadow = true;
    group.add(ring);
    const cornerMat = new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.4, metalness: 0.25 });
    for (const sx of [-40, 40]) {
      for (const sz of [-40, 40]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 11, 10), cornerMat);
        post.position.set(sx, 5.5, sz);
        group.add(post);
      }
    }
  } else if (stageId === 'kame_house') {
    const houseBody = new THREE.Mesh(
      new THREE.BoxGeometry(14, 9, 12),
      new THREE.MeshStandardMaterial({ color: '#F472B6', roughness: 0.65 })
    );
    houseBody.position.set(0, 4.5, -36);
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(11, 6, 4),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, 12, -36);
    group.add(houseBody, roof);
  } else if (stageId === 'kami_lookout') {
    const temple = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 18, 12, 24),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.45 })
    );
    temple.position.set(0, 6, -68);
    const spire = new THREE.Mesh(
      new THREE.ConeGeometry(14, 14, 24),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.35, metalness: 0.45 })
    );
    spire.position.set(0, 18, -68);
    group.add(temple, spire);
  } else if (stageId === 'king_kai_planet') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(8, 16, 12),
      new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.5 })
    );
    dome.position.set(0, 3, -38);
    const house = new THREE.Mesh(
      new THREE.BoxGeometry(10, 6, 8),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.55 })
    );
    house.position.set(0, 3, -30);
    group.add(dome, house);
  } else if (stageId === 'capsule_corp') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(28, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.28, metalness: 0.45 })
    );
    dome.position.set(0, 0, -68);
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(28.5, 28.5, 3, 28),
      new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.3, metalness: 0.6 })
    );
    band.position.set(0, 4, -68);
    group.add(dome, band);
  } else if (stageId === 'hyperbolic') {
    const palace = new THREE.Mesh(
      new THREE.BoxGeometry(26, 16, 18),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.5 })
    );
    palace.position.set(0, 8, -76);
    const clockFace = new THREE.Mesh(
      new THREE.CylinderGeometry(4.5, 4.5, 1, 24),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.3, metalness: 0.6 })
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 12, -66.8);
    group.add(palace, clockFace);
  } else if (stageId === 'beerus_planet') {
    const temple = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 12, 32, 16),
      new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.65 })
    );
    temple.position.set(0, 16, -68);
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(22, 18, 12),
      new THREE.MeshStandardMaterial({ color: '#16A34A', roughness: 0.75 })
    );
    canopy.scale.set(1.3, 0.65, 1.3);
    canopy.position.set(0, 34, -68);
    group.add(temple, canopy);
  } else if (stageId === 'space_orbit') {
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(180, 28, 20),
      new THREE.MeshStandardMaterial({ color: '#0284C7', emissive: '#0369A1', emissiveIntensity: 0.35, roughness: 0.5 })
    );
    earth.position.set(0, -215, -140);
    group.add(earth);
  } else if (stageId === 'zeno_palace') {
    const ringHalo = new THREE.Mesh(
      new THREE.TorusGeometry(48, 1.4, 10, 48),
      new THREE.MeshBasicMaterial({ color: '#38BDF8' })
    );
    ringHalo.position.set(0, 38, -80);
    group.add(ringHalo);
  }

  // Water / Lava / Cloud sea plane
  if (stage.waterColor) {
    const isLava = stageId === 'namek_dying' || stageId === 'arctic_volcano';
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({
        color: stage.waterColor,
        emissive: isLava ? '#EA580C' : '#000000',
        emissiveIntensity: isLava ? 0.45 : 0,
        roughness: isLava ? 0.45 : 0.14,
        metalness: isLava ? 0.2 : 0.55,
      })
    );
    water.position.y = stageId === 'snake_way' || stageId === 'kami_lookout' ? -14 : -1.2;
    water.receiveShadow = true;
    group.add(water);
  }

  // Instanced background pillars / skyscrapers / glaciers / crystals / spires
  const pillarCount = 46;
  const isCity =
    stageId === 'destroyed_city' ||
    stageId === 'capsule_corp' ||
    stageId === 'west_city' ||
    stageId === 'tsufuru_planet';
  const isCrystal =
    stageId === 'ice_continent' ||
    stageId === 'arctic_volcano' ||
    stageId === 'hell_janemba' ||
    stageId === 'supreme_kai_world';

  const pillarGeo = isCity
    ? new THREE.BoxGeometry(8, 34, 8)
    : isCrystal
    ? new THREE.ConeGeometry(5.5, 32, 5)
    : stageId === 'top_arena' || stageId === 'zeno_palace'
    ? new THREE.BoxGeometry(5.5, 22, 5.5)
    : new THREE.CylinderGeometry(4.2, 7.2, 26, 7);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: stage.pillarColor,
    roughness: isCrystal ? 0.28 : 0.84,
    metalness: isCity || isCrystal || stageId === 'top_arena' ? 0.32 : 0.05,
  });
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, pillarCount);
  pillars.castShadow = shadowsEnabled;
  pillars.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const baseCol = new THREE.Color(stage.pillarColor);
  const tintCol = new THREE.Color();

  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2 + (i % 3) * 0.22;
    const dist = isFloatingPlatform
      ? 86 + (i % 3) * 18
      : stageId === 'snake_way'
      ? 48 + (i % 4) * 16
      : 62 + (i % 5) * 28 + Math.sin(i * 1.9) * 10;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    const scaleXZ = 0.75 + ((i * 37) % 100) / 100 * 1.1;
    const scaleY = 0.65 + ((i * 53) % 100) / 100 * 1.5;
    const groundY = Math.max(-4, getTerrainHeight(stageId, x, z));

    dummy.position.set(x, groundY + 22 * scaleY * 0.42, z);
    dummy.rotation.set(
      stageId === 'destroyed_city' ? (i % 2 === 0 ? 0.12 : -0.09) : 0.03,
      angle,
      stageId === 'destroyed_city' ? (i % 3 === 0 ? 0.11 : -0.08) : -0.03
    );
    dummy.scale.set(scaleXZ, scaleY, scaleXZ);
    dummy.updateMatrix();
    pillars.setMatrixAt(i, dummy.matrix);

    tintCol.copy(baseCol).offsetHSL(0, 0, ((i % 5) - 2) * 0.035);
    pillars.setColorAt(i, tintCol);
  }
  pillars.instanceMatrix.needsUpdate = true;
  if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;
  pillars.computeBoundingSphere();
  group.add(pillars);

  // Destructible Mid-Arena Boulders / Energy Crystals
  const rockGeo = new THREE.DodecahedronGeometry(2.6, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.4;
    const dist = stageId === 'snake_way' ? 14 + (i % 2) * 6 : 26 + (i % 3) * 14;
    const rx = Math.cos(a) * dist;
    const rz = Math.sin(a) * dist;
    const ry = Math.max(0, getTerrainHeight(stageId, rx, rz));
    const mat = new THREE.MeshStandardMaterial({
      color: stage.pillarColor,
      roughness: isCrystal ? 0.35 : 0.78,
      metalness: isCrystal ? 0.35 : 0.12,
    });
    const rock = new THREE.Mesh(rockGeo, mat);
    rock.position.set(rx, ry + 1.8, rz);
    rock.rotation.set(i * 0.6, i * 1.1, 0);
    rock.castShadow = shadowsEnabled;
    rock.receiveShadow = true;
    group.add(rock);
    destructibles.push({
      mesh: rock,
      pos: rock.position.clone(),
      radius: 2.8,
      destroyed: false,
    });
  }

  // Foliage / Trees for Earth, Namek, Kame House, Sacred World of the Kais, King Kai
  if (
    stageId === 'namek' ||
    stageId === 'earth' ||
    stageId === 'kame_house' ||
    stageId === 'supreme_kai_world' ||
    stageId === 'king_kai_planet'
  ) {
    const trunkGeo = new THREE.CylinderGeometry(0.45, 0.75, 8, 7);
    const crownGeo = new THREE.SphereGeometry(3.2, 10, 8);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: stageId === 'namek' ? '#E2E8F0' : '#78350F',
      roughness: 0.8,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color:
        stageId === 'namek'
          ? '#06B6D4'
          : stageId === 'supreme_kai_world'
          ? '#F472B6'
          : '#16A34A',
      roughness: 0.65,
    });
    const treeCount = 24;
    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    trunks.castShadow = shadowsEnabled;
    crowns.castShadow = shadowsEnabled;

    for (let i = 0; i < treeCount; i++) {
      const a = (i / treeCount) * Math.PI * 2 + 0.3;
      const r = 34 + (i % 4) * 11;
      const tx = Math.cos(a) * r;
      const tz = Math.sin(a) * r;
      const ty = Math.max(0, getTerrainHeight(stageId, tx, tz));
      const s = 0.85 + (i % 3) * 0.22;

      dummy.position.set(tx, ty + 3.8 * s, tz);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, ty + 8.2 * s, tz);
      dummy.scale.set(s * 1.15, s * 0.9, s * 1.15);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    trunks.instanceMatrix.needsUpdate = true;
    crowns.instanceMatrix.needsUpdate = true;
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
  }

  scene.add(group);

  return {
    group,
    skyMaterial,
    sunLight,
    destructibles,
    dispose: () => {
      groundTex.dispose();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      scene.remove(group);
    },
  };
}

function createTerrainTexture(primary: string, secondary: string, stageId: StageId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 512);

  if (
    stageId === 'top_arena' ||
    stageId === 'world_tournament' ||
    stageId === 'cell_games' ||
    stageId === 'hyperbolic' ||
    stageId === 'capsule_corp' ||
    stageId === 'kami_lookout' ||
    stageId === 'snake_way' ||
    stageId === 'west_city' ||
    stageId === 'zeno_palace' ||
    stageId === 'space_orbit'
  ) {
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 4;
    for (let x = 0; x <= 512; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 420; i++) {
      ctx.fillStyle = i % 2 === 0 ? secondary : 'rgba(255,255,255,0.06)';
      ctx.globalAlpha = 0.12 + (i % 5) * 0.04;
      const rx = (i * 97) % 512;
      const ry = (i * 173) % 512;
      const rad = 6 + (i % 18);
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
