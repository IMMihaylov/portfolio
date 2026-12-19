import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  input,
  signal,
} from '@angular/core';
import * as THREE from 'three';

@Component({
  selector: 'app-scan-scene',
  templateUrl: './scan-scene.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScanSceneComponent implements AfterViewInit, OnDestroy {
  readonly image = input.required<string>();
  readonly scanning = input(false);
  readonly progress = input(0);
  readonly available = signal(false);
  @ViewChild('viewport', { static: true }) private viewport!: ElementRef<HTMLDivElement>;

  private renderer?: THREE.WebGLRenderer;
  private observer?: ResizeObserver;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-3, 3, 2, -2, 0.1, 50);
  private readonly documentGroup = new THREE.Group();
  private readonly surface = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  private readonly backing = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x9caeaa, roughness: 0.6 }),
  );
  private readonly beam = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.035),
    new THREE.MeshBasicMaterial({ color: 0x67f2ce, transparent: true, opacity: 0.95 }),
  );
  private readonly glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 0.16),
    new THREE.MeshBasicMaterial({
      color: 0x28c29b,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  );
  private animation?: number;
  private imageVersion = 0;
  private documentHeight = 2.4;
  private reducedMotion = false;

  constructor() {
    effect(() => {
      const image = this.image();
      if (this.renderer) this.loadImage(image);
    });
    effect(() => {
      const scanning = this.scanning();
      const progress = this.progress();
      if (this.renderer) this.updateAnimation(scanning, progress);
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
    this.renderer.domElement.className = 'block h-full w-full';
    host.appendChild(this.renderer.domElement);
    this.camera.position.set(0, 0, 8);
    this.scene.add(new THREE.AmbientLight(0xffffff, 2));
    const light = new THREE.DirectionalLight(0xe9fff7, 2);
    light.position.set(-2, 3, 4);
    this.scene.add(light);

    this.documentGroup.rotation.set(-0.15, -0.22, -0.035);
    this.surface.position.z = 0.031;
    this.beam.position.z = 0.055;
    this.glow.position.z = 0.05;
    this.beam.visible = false;
    this.glow.visible = false;
    this.documentGroup.add(this.backing, this.surface, this.glow, this.beam);
    this.scene.add(this.documentGroup);

    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(host);
    this.resize();
    this.loadImage(this.image());
    this.updateAnimation(this.scanning(), this.progress());
  }

  private loadImage(image: string): void {
    const version = ++this.imageVersion;
    this.available.set(false);
    new THREE.TextureLoader().load(
      image,
      (texture) => {
        if (version !== this.imageVersion || !this.renderer) {
          texture.dispose();
          return;
        }
        texture.colorSpace = THREE.SRGBColorSpace;
        const aspect = texture.image.width / texture.image.height;
        const width = Math.min(4.5, 2.55 * aspect);
        this.documentHeight = width / aspect;
        this.surface.scale.set(width, this.documentHeight, 1);
        this.backing.scale.set(width + 0.06, this.documentHeight + 0.06, 1);
        this.beam.scale.x = width;
        this.glow.scale.x = width;
        this.surface.material.map?.dispose();
        this.surface.material.map = texture;
        this.surface.material.needsUpdate = true;
        this.available.set(true);
        this.resize();
      },
      undefined,
      () => {
        if (version === this.imageVersion) this.available.set(false);
      },
    );
  }

  private resize(): void {
    if (!this.renderer) return;
    const { clientWidth, clientHeight } = this.viewport.nativeElement;
    if (!clientWidth || !clientHeight) return;
    const aspect = clientWidth / clientHeight;
    const halfHeight = Math.max(1.7, 2.65 / aspect);
    this.camera.left = -halfHeight * aspect;
    this.camera.right = halfHeight * aspect;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(clientWidth, clientHeight, false);
    this.render();
  }

  private updateAnimation(scanning: boolean, progress: number): void {
    if (this.animation !== undefined) cancelAnimationFrame(this.animation);
    this.animation = undefined;
    this.beam.visible = scanning;
    this.glow.visible = scanning;
    if (!scanning || this.reducedMotion) {
      this.documentGroup.rotation.set(-0.15, -0.22, -0.035);
      this.placeBeam(progress / 100);
      this.render();
      return;
    }
    const animate = (time: number) => {
      const travel = (Math.sin(time / 420) + 1) / 2;
      this.placeBeam(travel);
      this.documentGroup.rotation.y = -0.19 + Math.sin(time / 800) * 0.08;
      this.render();
      this.animation = requestAnimationFrame(animate);
    };
    this.animation = requestAnimationFrame(animate);
  }

  private placeBeam(progress: number): void {
    const y = this.documentHeight * (0.5 - progress);
    this.beam.position.y = y;
    this.glow.position.y = y;
  }

  private render(): void {
    this.renderer?.render(this.scene, this.camera);
  }

  ngOnDestroy(): void {
    this.imageVersion++;
    if (this.animation !== undefined) cancelAnimationFrame(this.animation);
    this.observer?.disconnect();
    this.surface.material.map?.dispose();
    for (const mesh of [this.surface, this.backing, this.beam, this.glow]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.renderer?.dispose();
    this.renderer?.domElement.remove();
    this.renderer = undefined;
  }
}
