import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { VehiclePart } from '../structure/inspection.structure';

@Component({
  selector: 'app-vehicle',
  templateUrl: './vehicle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VehicleComponent implements AfterViewInit, OnDestroy {
  readonly selectedPart = input.required<VehiclePart>();
  readonly partSelected = output<VehiclePart>();
  readonly available = signal(false);
  @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLDivElement>;

  private renderer?: THREE.WebGLRenderer;
  private camera?: THREE.PerspectiveCamera;
  private controls?: OrbitControls;
  private observer?: ResizeObserver;
  private readonly scene = new THREE.Scene();
  private readonly markers = new Map<
    VehiclePart,
    THREE.Mesh<THREE.SphereGeometry, THREE.MeshStandardMaterial>
  >();
  private pointerStart = new THREE.Vector2();

  constructor() {
    effect(() => {
      const part = this.selectedPart();
      this.markers.forEach((marker, key) => {
        marker.material.color.set(key === part ? '#f3aa4a' : '#126b60');
        marker.scale.setScalar(key === part ? 1.35 : 1);
      });
      this.render();
    });
  }

  ngAfterViewInit(): void {
    if (typeof WebGL2RenderingContext === 'undefined') return;
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      return;
    }
    const host = this.viewport.nativeElement;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.domElement.className = 'block h-full w-full cursor-grab active:cursor-grabbing';
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50);
    this.camera.position.set(5.65, 3.8, 5.55);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.7, 0);
    this.controls.enablePan = false;
    this.controls.enableZoom = false;
    this.controls.maxPolarAngle = Math.PI / 2.15;
    this.controls.minPolarAngle = 0.16;
    this.controls.addEventListener('change', this.render);
    this.controls.update();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7d8b8c, 2.5));
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(3, 5, 4);
    this.scene.add(key);
    const fill = new THREE.DirectionalLight(0xc9dce6, 1.8);
    fill.position.set(-4, 3, -3);
    this.scene.add(fill);
    this.createVehicle();
    this.scene.add(new THREE.GridHelper(12, 24, 0xc3ceca, 0xdde4df));

    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.available.set(true);
    this.resize();
  }

  resetView(): void {
    this.camera?.position.set(5.65, 3.8, 5.55);
    this.controls?.update();
    this.render();
  }

  private createVehicle(): void {
    const car = new THREE.Group();
    this.scene.add(car);
    const body = new THREE.MeshStandardMaterial({
      color: '#91aaa9',
      metalness: 0.25,
      roughness: 0.32,
    });
    const glass = new THREE.MeshStandardMaterial({
      color: '#233d48',
      metalness: 0.2,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const rubber = new THREE.MeshStandardMaterial({ color: '#263035', roughness: 0.85 });
    const alloy = new THREE.MeshStandardMaterial({
      color: '#c4ccce',
      metalness: 0.6,
      roughness: 0.35,
    });
    const lights = new THREE.MeshStandardMaterial({
      color: '#f3f6e8',
      emissive: '#e5eee0',
      emissiveIntensity: 0.4,
    });
    const tail = new THREE.MeshStandardMaterial({
      color: '#a43832',
      emissive: '#671b1b',
      emissiveIntensity: 0.4,
    });

    const profile = (
      points: number[][],
      width: number,
      material: THREE.Material,
      bevel: number,
    ) => {
      const shape = new THREE.Shape();
      points.forEach(([x, y], index) => (index ? shape.lineTo(x, y) : shape.moveTo(x, y)));
      shape.closePath();
      const mesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, {
          depth: width,
          bevelEnabled: true,
          bevelSize: bevel,
          bevelThickness: bevel,
          bevelSegments: 3,
          steps: 1,
        }),
        material,
      );
      mesh.position.z = -width / 2;
      car.add(mesh);
      return mesh;
    };

    profile(
      [
        [-2.2, 0.47],
        [-2.26, 0.85],
        [-2.02, 1.06],
        [-1.23, 1.11],
        [1.32, 1.08],
        [2.12, 0.91],
        [2.24, 0.69],
        [2.03, 0.47],
      ],
      1.62,
      body,
      0.12,
    );
    profile(
      [
        [-1.42, 1.05],
        [-0.88, 1.65],
        [-0.46, 1.81],
        [0.54, 1.81],
        [1.28, 1.07],
      ],
      1.28,
      body,
      0.055,
    );
    profile(
      [
        [-1.24, 1.12],
        [-0.84, 1.58],
        [-0.48, 1.7],
        [-0.08, 1.7],
        [-0.08, 1.12],
      ],
      1.39,
      glass,
      0.015,
    );
    profile(
      [
        [0.05, 1.12],
        [0.05, 1.7],
        [0.49, 1.7],
        [1.08, 1.12],
      ],
      1.39,
      glass,
      0.015,
    );
    // Glazing follows the sloped cabin profile.
    for (const [upperX, lowerX] of [
      [0.55, 1.28],
      [-0.72, -1.42],
    ]) {
      const windscreen = new THREE.BufferGeometry();
      windscreen.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [upperX, 1.76, -0.57, upperX, 1.76, 0.57, lowerX, 1.12, 0.57, lowerX, 1.12, -0.57],
          3,
        ),
      );
      windscreen.setIndex([0, 1, 2, 0, 2, 3]);
      windscreen.computeVertexNormals();
      car.add(new THREE.Mesh(windscreen, glass));
    }

    const box = (
      size: [number, number, number],
      position: [number, number, number],
      material: THREE.Material,
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material);
      mesh.position.set(...position);
      car.add(mesh);
    };
    for (const x of [-1.42, 1.42]) {
      for (const z of [-0.86, 0.86]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.28, 40), rubber);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(x, 0.44, z);
        car.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 24), alloy);
        hub.rotation.x = Math.PI / 2;
        hub.position.set(x, 0.44, z + Math.sign(z) * 0.15);
        car.add(hub);
      }
    }
    for (const z of [-0.55, 0.55]) {
      box([0.12, 0.15, 0.41], [2.2, 0.87, z], lights);
      box([0.12, 0.15, 0.41], [-2.23, 0.88, z], tail);
      box([0.24, 0.07, 0.06], [0.14, 1.01, Math.sign(z) * 0.93], alloy);
      box([0.26, 0.17, 0.22], [0.94, 1.22, Math.sign(z) * 0.83], body);
    }
    box([0.13, 0.22, 0.76], [2.23, 0.55, 0], rubber);

    const points: [VehiclePart, [number, number, number]][] = [
      ['Front bumper', [2.3, 0.92, 0.16]],
      ['Left door', [0.1, 1.01, 1.02]],
      ['Rear bumper', [-2.3, 0.94, 0.16]],
    ];
    for (const [part, position] of points) {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(0.115, 24, 16),
        new THREE.MeshStandardMaterial({
          color: part === this.selectedPart() ? '#f3aa4a' : '#126b60',
          emissive: '#23413b',
          emissiveIntensity: 0.2,
        }),
      );
      marker.position.set(...position);
      marker.scale.setScalar(part === this.selectedPart() ? 1.35 : 1);
      this.markers.set(part, marker);
      this.scene.add(marker);
    }
  }

  private resize(): void {
    if (!this.renderer || !this.camera) return;
    const { clientWidth, clientHeight } = this.viewport.nativeElement;
    if (!clientWidth || !clientHeight) return;
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.camera.aspect = clientWidth / clientHeight;
    this.camera.zoom = Math.min(1.25, this.camera.aspect / 1.35);
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private render = (): void => {
    if (this.renderer && this.camera) this.renderer.render(this.scene, this.camera);
  };

  private onPointerDown = (event: PointerEvent): void => {
    this.pointerStart.set(event.clientX, event.clientY);
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (
      !this.camera ||
      !this.renderer ||
      this.pointerStart.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 6
    )
      return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const pointer = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      (-(event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(pointer, this.camera);
    const hit = raycaster.intersectObjects([...this.markers.values()])[0];
    if (hit) {
      for (const [part, marker] of this.markers) {
        if (hit.object === marker) this.partSelected.emit(part);
      }
    }
  };

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.controls?.removeEventListener('change', this.render);
    this.controls?.dispose();
    this.renderer?.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer?.domElement.removeEventListener('pointerup', this.onPointerUp);
    const materials = new Set<THREE.Material>();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material])
          materials.add(material);
      }
    });
    materials.forEach((material) => material.dispose());
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
  }
}
