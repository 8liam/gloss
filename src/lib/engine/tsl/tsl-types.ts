import type { Node } from 'three/webgpu';

/**
 * three's addon typings return untyped `Node` for nodes that output vec4
 * colour (SkyMesh colorNode, radialBlur, lensflare, chromaticAberration,
 * smaa, fxaa). This is the one place that asserts their output type.
 */
export function asVec4(node: Node): Node<'vec4'> {
  return node as Node<'vec4'>;
}
