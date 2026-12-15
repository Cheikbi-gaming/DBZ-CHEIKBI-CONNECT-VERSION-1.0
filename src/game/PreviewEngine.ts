import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getCharacterById } from './characters';
import { FighterModel } from './FighterModel';

function isSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class PreviewEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private fighter: FighterModel | null = null;
  private pedestal: THREE.Mesh;
  private ring: THREE.Mesh;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;
  private isSoftwareGl: boolean;

  constructor(
    container: HTMLElement,
    charId: string,
    formIndex: number,
    customAuraHex?: string,
    customCostumeId?: string
  ) {
    this.container = container;
    this.isSoftwareGl = isSoftwareWebGL();
    this.scene = new THREE.Scene();

    const w = container.clientWidth || 520;
    const h = container.clientHeight || 420;
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
    this.camera.position.set(0.4, 2.0, 4.4);
    this.camera.lookAt(0, 1.25, 0);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight('#93C5FD', '#1E293B', 0.9));

    const key = new THREE.DirectionalLight('#FFF7ED', 1.8);
    key.position.set(4, 6, 5);
    this.scene.add(key);

    const rim = new THREE.DirectionalLight('#38BDF8', 1.2);
    rim.position.set(-4, 3, -4);
    this.scene.add(rim);

    this.pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.75, 0.18, 40),
      new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.35, metalness: 0.75 })
    );
    this.pedestal.position.y = -0.1;
    this.scene.add(this.pedestal);

    this.ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.46, 0.025, 8, 48),
      new THREE.MeshBasicMaterial({ color: '#F59E0B' })
    );
    this.ring.rotation.x = Math.PI / 2;
    this.ring.position.y = 0.01;
    this.scene.add(this.ring);

    this.setCharacter(charId, formIndex, customAuraHex, customCostumeId);
    window.addEventListener('resize', this.handleResize);

    this.clock.start();
    this.tick();
  }

  public setCharacter(
    charId: string,
    formIndex: number,
    customAuraHex?: string,
    customCostumeId?: string
  ) {
    if (this.fighter) {
      this.scene.remove(this.fighter.root);
      this.fighter.dispose();
      this.fighter = null;
    }
    const cfg = getCharacterById(charId);
    const safeFormIdx = Math.min(formIndex, cfg.forms.length - 1);
    this.fighter = new FighterModel(cfg, safeFormIdx, customAuraHex, customCostumeId);
    this.scene.add(this.fighter.root);
    (this.ring.material as THREE.MeshBasicMaterial).color.set(
      customAuraHex ?? cfg.forms[safeFormIdx].auraColor
    );
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || 520;
    const h = this.container.clientHeight || 420;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (this.fighter) {
      this.fighter.root.rotation.y = Math.sin(this.elapsed * 0.55) * 0.45;
      this.fighter.updatePose('idle', this.elapsed, dt, 0, 1.25, false);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    if (this.fighter) this.fighter.dispose();
    this.pedestal.geometry.dispose();
    (this.pedestal.material as THREE.Material).dispose();
    this.ring.geometry.dispose();
    (this.ring.material as THREE.Material).dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}
