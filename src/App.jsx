import React, { useEffect, useRef } from 'react';
import {
  Engine,
  Scene,
  Color4,
  HemisphericLight,
  Vector3,
  Color3,
  DirectionalLight,
  MeshBuilder,
  StandardMaterial,
  TransformNode,
  SpotLight,
  FollowCamera
} from '@babylonjs/core';
import './App.css';

function App() {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    // Initialize engine
    const engine = new Engine(canvasRef.current, true, { preserveDrawingBuffer: true, stencil: true });
    let scene = null;
    let inputMap = {};

    const createScene = () => {
      const newScene = new Scene(engine);
      newScene.clearColor = new Color4(0.08, 0.08, 0.12, 1);

      // Light setup
      const hemiLight = new HemisphericLight('hemiLight', new Vector3(0, 1, 0), newScene);
      hemiLight.intensity = 0.4;
      hemiLight.diffuse = new Color3(0.9, 0.9, 1.0);
      hemiLight.groundColor = new Color3(0.1, 0.1, 0.1);

      const dirLight = new DirectionalLight('dirLight', new Vector3(-1, -2, -1), newScene);
      dirLight.position = new Vector3(20, 40, 20);
      dirLight.intensity = 0.8;

      // Environment setup
      const ground = MeshBuilder.CreateGround('ground', { width: 400, height: 400 }, newScene);
      const groundMat = new StandardMaterial('groundMat', newScene);
      groundMat.diffuseColor = new Color3(0.12, 0.12, 0.12);
      groundMat.specularColor = new Color3(0.1, 0.1, 0.1);
      ground.material = groundMat;

      // Background Pillars
      const pillars = [];
      for (let i = 0; i < 150; i++) {
        const pillar = MeshBuilder.CreateCylinder(`pillar${i}`, { diameter: 1.5, height: 4 }, newScene);
        let x = (Math.random() - 0.5) * 380;
        let z = (Math.random() - 0.5) * 380;
        if (Math.abs(x) < 20 && Math.abs(z) < 20) {
          x += (x >= 0 ? 30 : -30);
        }
        pillar.position.x = x;
        pillar.position.z = z;
        pillar.position.y = 2;

        const pillarMat = new StandardMaterial(`pillarMat${i}`, newScene);
        const hue = Math.random();
        pillarMat.emissiveColor = new Color3(
          hue > 0.5 ? 0.6 : 0.1,
          hue > 0.8 ? 0.6 : 0.1,
          hue < 0.5 ? 0.6 : 0.1
        );
        pillarMat.diffuseColor = pillarMat.emissiveColor;
        pillar.material = pillarMat;
        pillars.push(pillar);
      }

      // Car configuration
      const carParent = new TransformNode('carRoot', newScene);

      const carBody = MeshBuilder.CreateBox('carBody', { width: 2, height: 1.0, depth: 4.5 }, newScene);
      carBody.position.y = 0.8;
      carBody.parent = carParent;

      const bodyMat = new StandardMaterial('bodyMat', newScene);
      bodyMat.diffuseColor = new Color3(0.9, 0.2, 0.2);
      bodyMat.specularPower = 32;
      carBody.material = bodyMat;

      const carCabin = MeshBuilder.CreateBox('carCabin', { width: 1.8, height: 0.8, depth: 2 }, newScene);
      carCabin.position.y = 1.7;
      carCabin.position.z = -0.5;
      carCabin.parent = carParent;

      const cabinMat = new StandardMaterial('cabinMat', newScene);
      cabinMat.diffuseColor = new Color3(0.1, 0.1, 0.15);
      carCabin.material = cabinMat;

      // Headlights
      const hlLeft = MeshBuilder.CreateBox('hlL', { width: 0.4, height: 0.3, depth: 0.1 }, newScene);
      hlLeft.position = new Vector3(-0.7, 0.9, 2.25);
      hlLeft.parent = carParent;

      const hlRight = MeshBuilder.CreateBox('hlR', { width: 0.4, height: 0.3, depth: 0.1 }, newScene);
      hlRight.position = new Vector3(0.7, 0.9, 2.25);
      hlRight.parent = carParent;

      const lightMat = new StandardMaterial('lightMat', newScene);
      lightMat.emissiveColor = new Color3(1, 1, 0.9);
      hlLeft.material = lightMat;
      hlRight.material = lightMat;

      const spotLightL = new SpotLight("spotL", new Vector3(-0.7, 0.9, 2.3), new Vector3(0, -0.1, 1), Math.PI / 3, 3, newScene);
      spotLightL.parent = carParent;
      spotLightL.intensity = 1.5;

      const spotLightR = new SpotLight("spotR", new Vector3(0.7, 0.9, 2.3), new Vector3(0, -0.1, 1), Math.PI / 3, 3, newScene);
      spotLightR.parent = carParent;
      spotLightR.intensity = 1.5;

      // Camera setup
      const camera = new FollowCamera('followCam', new Vector3(0, 10, -10), newScene);
      camera.lockedTarget = carParent;
      camera.radius = 15;
      camera.heightOffset = 6;
      camera.rotationOffset = 180;
      camera.cameraAcceleration = 0.05;
      camera.maxCameraSpeed = 20;

      // Physics and Camera state
      let speed = 0;
      let camRotationOffset = 180;
      let camHeightOffset = 6;
      let camRadius = 15;

      const CONFIG = {
        maxSpeed: 1.5,
        maxReverseSpeed: -0.6,
        acceleration: 0.02,
        braking: 0.05,
        friction: 0.015,
        turnSpeed: 0.03
      };

      const handleKeyDown = (e) => { inputMap[e.key.toLowerCase()] = true; };
      const handleKeyUp = (e) => { inputMap[e.key.toLowerCase()] = false; };
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);

      // Render Loop & Logic execution
      newScene.onBeforeRenderObservable.add(() => {
        if (inputMap['w']) {
          if (speed < 0) speed += CONFIG.braking;
          else speed = Math.min(speed + CONFIG.acceleration, CONFIG.maxSpeed);
        } else if (inputMap['s']) {
          if (speed > 0) speed -= CONFIG.braking;
          else speed = Math.max(speed - CONFIG.acceleration, CONFIG.maxReverseSpeed);
        } else {
          if (Math.abs(speed) <= CONFIG.friction) speed = 0;
          else if (speed > 0) speed -= CONFIG.friction;
          else if (speed < 0) speed += CONFIG.friction;
        }

        const oldRotY = carParent.rotation.y;

        if (Math.abs(speed) > 0.02) {
          const directionMultiplier = speed > 0 ? 1 : -1;
          if (inputMap['a']) carParent.rotation.y -= CONFIG.turnSpeed * directionMultiplier;
          if (inputMap['d']) carParent.rotation.y += CONFIG.turnSpeed * directionMultiplier;
        }

        const deltaX = Math.sin(carParent.rotation.y) * speed;
        const deltaZ = Math.cos(carParent.rotation.y) * speed;

        carParent.position.x += deltaX;
        carParent.position.z += deltaZ;

        // Collision detection (Distance method for robustness, using car radius ~ 2.2 and pillar radius ~ 0.75)
        let hitObstacle = false;
        let hitPillar = null;
        const hitDistance = 2.4;
        const hitDistanceSq = hitDistance * hitDistance;

        for (let i = 0; i < pillars.length; i++) {
          const dx = carParent.position.x - pillars[i].position.x;
          const dz = carParent.position.z - pillars[i].position.z;
          if ((dx * dx + dz * dz) < hitDistanceSq) {
            hitObstacle = true;
            hitPillar = pillars[i];
            break;
          }
        }

        if (hitObstacle && hitPillar) {
          // 1. Physically resolve penetration (Push the car exactly to the edge of the pillar)
          const dx = carParent.position.x - hitPillar.position.x;
          const dz = carParent.position.z - hitPillar.position.z;
          const distance = Math.sqrt(dx * dx + dz * dz);

          if (distance > 0.001) {
            const pushOutForce = (hitDistance - distance) + 0.02; // +0.02 to ensure it breaks free of threshold
            const nx = dx / distance;
            const nz = dz / distance;
            // Nudge the model exactly out of the volume along the contact normal
            carParent.position.x += nx * pushOutForce;
            carParent.position.z += nz * pushOutForce;
          }

          // 2. Resolve velocity (Inelastic collision)
          // The car isn't a billiard ball; wheels restrict sideways travel, 
          // so we kill the forward momentum and trigger a realistic slight bounce-back.
          if (Math.abs(speed) > 0.05) {
            speed = -speed * 0.4; // Lose 60% of kinetic energy, reverse direction smoothly
          } else {
            speed = 0; // Total stop if very slow
          }
        }

        // Tilt animation
        if (Math.abs(speed) > 0.02) {
          let targetRoll = 0;
          if (inputMap['a']) targetRoll = -0.05;
          if (inputMap['d']) targetRoll = 0.05;
          carBody.rotation.z += (targetRoll - carBody.rotation.z) * 0.1;
          carCabin.rotation.z += (targetRoll - carCabin.rotation.z) * 0.1;
        } else {
          carBody.rotation.z *= 0.9;
          carCabin.rotation.z *= 0.9;
        }

        // Camera manual control
        if (inputMap['arrowleft']) {
          camRotationOffset -= 3;
        } else if (inputMap['arrowright']) {
          camRotationOffset += 3;
        } else {
          // Snap back to exactly behind the car smoothly
          camRotationOffset += (180 - camRotationOffset) * 0.08;
        }

        if (inputMap['arrowup']) {
          camHeightOffset = Math.max(camHeightOffset - 0.2, 2);
          camRadius = Math.max(camRadius - 0.3, 8);
        } else if (inputMap['arrowdown']) {
          camHeightOffset = Math.min(camHeightOffset + 0.2, 16);
          camRadius = Math.min(camRadius + 0.3, 24);
        } else {
          // Snap back to default height and radius smoothly
          camHeightOffset += (6 - camHeightOffset) * 0.08;
          camRadius += (15 - camRadius) * 0.08;
        }

        camera.rotationOffset = camRotationOffset;
        camera.heightOffset = camHeightOffset;
        camera.radius = camRadius;
      });

      return {
        newScene, cleanupEvents: () => {
          window.removeEventListener('keydown', handleKeyDown);
          window.removeEventListener('keyup', handleKeyUp);
        }
      };
    };

    const setupResult = createScene();
    scene = setupResult.newScene;

    engine.runRenderLoop(() => {
      scene.render();
    });

    const resizeObserver = new ResizeObserver(() => {
      engine.resize();
    });
    resizeObserver.observe(canvasRef.current);

    return () => {
      setupResult.cleanupEvents();
      resizeObserver.disconnect();
      scene.dispose();
      engine.dispose();
    };
  }, []);

  return (
    <div className="app-container">
      <canvas ref={canvasRef} className="renderCanvas" />
      <div className="controls-info">
        <h1>Car Simulator</h1>
        <div className="control-row"><kbd>W</kbd> Accelerate</div>
        <div className="control-row"><kbd>S</kbd> Brake / Reverse</div>
        <div className="control-row"><kbd>A</kbd> Turn Left</div>
        <div className="control-row"><kbd>D</kbd> Turn Right</div>
        <div className="control-row" style={{ marginTop: '16px' }}>
          <kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Look Around
        </div>
      </div>
      <div className="hint">Click on the canvas to ensure keyboard focus</div>
    </div>
  );
}

export default App;
