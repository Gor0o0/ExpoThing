import type { ExpoWebGLRenderingContext } from 'expo-gl';
import type { mat4 } from 'gl-matrix';

// Cache only state owned by the main scene program, never the post passes.
// Both dynamic and static meshes use the same seven-float vertex layout.
// A bufferData update changes storage, not the captured attribute binding.
export function sceneBindings(
  gl: ExpoWebGLRenderingContext,
  attrs: readonly number[],
  model: WebGLUniformLocation,
  mode: WebGLUniformLocation,
  opacity: WebGLUniformLocation,
  identity: mat4,
) {
  let array: WebGLBuffer | undefined;
  let element: WebGLBuffer | undefined;
  let layout: WebGLBuffer | undefined;
  let modelIdentity = false;
  let lastMode: number | undefined;
  let lastOpacity: number | undefined;
  return {
    reset() {
      // The post program may change all attribute pointers/buffer bindings.
      // Also fail open at the first frame and after a framebuffer fallback.
      array = element = layout = undefined;
      lastMode = lastOpacity = undefined;
      modelIdentity = false;
    },
    array(buffer: WebGLBuffer) {
      if (array !== buffer) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        array = buffer;
      }
    },
    element(buffer: WebGLBuffer) {
      if (element !== buffer) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
        element = buffer;
      }
    },
    layout(buffer: WebGLBuffer) {
      if (layout !== buffer) {
        gl.vertexAttribPointer(attrs[0], 3, gl.FLOAT, false, 28, 0);
        gl.vertexAttribPointer(attrs[1], 3, gl.FLOAT, false, 28, 12);
        gl.vertexAttribPointer(attrs[2], 1, gl.FLOAT, false, 28, 24);
        layout = buffer;
      }
    },
    material(matrix: mat4, kind: number, alpha: number) {
      // The renderer's identity constant never mutates. Other matrices
      // can be modified in-place by the caller so always upload them.
      if (matrix !== identity || !modelIdentity) {
        gl.uniformMatrix4fv(model, false, matrix as Float32Array);
        modelIdentity = matrix === identity;
      }
      if (!Object.is(lastMode, kind)) {
        gl.uniform1i(mode, kind);
        lastMode = kind;
      }
      if (!Object.is(lastOpacity, alpha)) {
        gl.uniform1f(opacity, alpha);
        lastOpacity = alpha;
      }
    },
  };
}
