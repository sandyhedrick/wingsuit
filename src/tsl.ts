// Shader helpers with loose types: Three's own shader types reject many valid expressions.
import * as TSL from 'three/tsl';
export const { texture3D, uniformArray, int, cross, log2, normalGeometry, uv, cos, Discard, uniform, vec3, vec2, float, texture, textureLoad, ivec2, mix, clamp, smoothstep, max, floor, fract, atan, asin, sign, sqrt, abs, normalize, Fn, If, Loop, Break, attribute, positionGeometry, varying, vec4, min, pow, dot, reflect, sin, dFdx, dFdy, length, screenUV, screenCoordinate, exp, agxToneMapping } = TSL as any;
