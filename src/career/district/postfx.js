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
    uWarm: { value: 0.55 },
    uVignette: { value: 0.32 },
  },
  vertexShader: `varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uWarm; uniform float uVignette; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 warm = vec3(1.08, 1.0, 0.88);
      vec3 cool = vec3(0.9, 0.97, 1.1);
      vec3 tint = mix(cool, warm, clamp(uWarm, 0.0, 1.0));
      c.rgb *= tint;
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), 0.14);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= 1.0 - uVignette * smoothstep(0.38, 0.86, d);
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
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), level === 'high' ? 0.34 : 0.24, 0.7, 0.86);
  composer.addPass(bloom);
  if (level === 'high') composer.addPass(new ShaderPass(GradeShader));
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