import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

// Étalonnage chaud (oranges / bleus) et vignettage doux.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uWarm: { value: 0.68 },
    uVignette: { value: 0.36 },
    uSat: { value: 1.18 },
    uContrast: { value: 1.1 },
  },
  vertexShader: `varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm; uniform float uVignette; uniform float uSat; uniform float uContrast;
    varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 warm = vec3(1.1, 1.0, 0.86);
      vec3 cool = vec3(0.88, 0.96, 1.12);
      vec3 tint = mix(cool, warm, clamp(uWarm, 0.0, 1.0));
      c.rgb *= tint;
      // Contraste et saturation façon jeu de ville ouvert des années 2000 remasterisé.
      c.rgb = (c.rgb - 0.5) * uContrast + 0.5;
      float l = dot(c.rgb, vec3(0.299, 0.587, 0.114));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.16);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= 1.0 - uVignette * smoothstep(0.36, 0.88, d);
      gl_FragColor = c;
    }`,
};

// Basse : aucun post-traitement. Moyenne : bloom. Haute : bloom + étalonnage.
export function createPostFX({ renderer, scene, camera, quality }) {
  const level = (quality && quality.level) || 'medium';
  if (level === 'low') {
    return {
      enabled: false,
      render() {
        renderer.render(scene, camera);
      },
      setSize() {},
      dispose() {},
    };
  }
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // Bloom discret : seuls les blancs déjà très lumineux rayonnent un peu.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), level === 'high' ? 0.16 : 0.11, 0.6, 1.02);
  composer.addPass(bloom);
  composer.addPass(new ShaderPass(GradeShader));
  composer.addPass(new OutputPass());
  return {
    enabled: true,
    render() {
      composer.render();
    },
    setSize(w, h) {
      composer.setSize(w, h);
      bloom.setSize(w, h);
    },
    dispose() {
      if (composer.dispose) composer.dispose();
    },
  };
}