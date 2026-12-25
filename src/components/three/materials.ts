import { MeshStandardMaterial, ShaderMaterial, type Texture } from 'three'
import type { Graffiti } from './graffiti'
import { PAINTED_FRAGMENT, UV_VERTEX } from './glsl'

/** Cromo pulido con una franja de luz diagonal que sigue al dedo (`sheen`, en metros). */
export function chromeMaterial(sheen: { value: number }, roughness = 0.13, color = '#dcdde2') {
  const material = new MeshStandardMaterial({ color, metalness: 1, roughness, envMapIntensity: 1.25 })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSheen = sheen
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorldXY = (modelMatrix * vec4(position, 1.0)).xy;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWorldXY;\nuniform float uSheen;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float sheenBand = (vWorldXY.x + (vWorldXY.y - 0.98) * 0.42 - uSheen) * 5.5;
        totalEmissiveRadiance += vec3(0.86, 0.92, 1.0) * 0.75 * exp(-sheenBand * sheenBand);`,
      )
  }
  return material
}

export interface Paint {
  graffiti: Graffiti
  /** Avance del spray, de 0 a 1. */
  progress: { value: number }
}

/** Muestra una textura horneada tal cual. `light` la atenúa (encendido del neón) y `paint` le pone grafiti. */
export function bakedMaterial(map: Texture, light: { value: number }, paint?: Paint) {
  if (paint) {
    return new ShaderMaterial({
      uniforms: { map: { value: map }, uInk: { value: paint.graffiti.ink }, uWhen: { value: paint.graffiti.when }, uPaint: paint.progress, uLight: light },
      vertexShader: UV_VERTEX,
      fragmentShader: PAINTED_FRAGMENT,
    })
  }
  return new ShaderMaterial({
    uniforms: { map: { value: map }, uLight: light },
    vertexShader: UV_VERTEX,
    fragmentShader: 'uniform sampler2D map; uniform float uLight; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * uLight, 1.0); }',
  })
}
