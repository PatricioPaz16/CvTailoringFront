import { Injectable } from '@angular/core';
import gsap from 'gsap';
import * as THREE from 'three';

export interface AnimationScene {
  dispose(): void;
}

@Injectable({ providedIn: 'root' })
export class AnimationService {
  init(container: HTMLElement): AnimationScene {
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 100);
    camera.position.z = 4;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);

    const geometry = new THREE.IcosahedronGeometry(1.2, 1);
    const material = new THREE.MeshStandardMaterial({
      color: 0x6366f1,
      metalness: 0.35,
      roughness: 0.25,
      wireframe: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    const point = new THREE.PointLight(0x818cf8, 1.2);
    point.position.set(2, 3, 4);
    scene.add(ambient, point);

    gsap.to(mesh.rotation, {
      y: Math.PI * 2,
      duration: 18,
      repeat: -1,
      ease: 'none',
    });

    gsap.to(mesh.position, {
      y: 0.35,
      duration: 2.4,
      yoyo: true,
      repeat: -1,
      ease: 'sine.inOut',
    });

    let frameId = 0;
    const animate = (): void => {
      frameId = requestAnimationFrame(animate);
      mesh.rotation.x += 0.002;
      renderer.render(scene, camera);
    };
    animate();

    const onResize = (): void => {
      const nextWidth = container.clientWidth || window.innerWidth;
      const nextHeight = container.clientHeight || window.innerHeight;
      camera.aspect = nextWidth / nextHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(nextWidth, nextHeight);
    };

    window.addEventListener('resize', onResize);

    return {
      dispose: () => {
        cancelAnimationFrame(frameId);
        window.removeEventListener('resize', onResize);
        gsap.killTweensOf(mesh.rotation);
        gsap.killTweensOf(mesh.position);
        geometry.dispose();
        material.dispose();
        renderer.dispose();
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement);
        }
      },
    };
  }
}
