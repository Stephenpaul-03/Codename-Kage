import type { ExpoWebGLRenderingContext } from "expo-gl";
import { buildMotorcycleMesh, motorcycleVertexStride } from "./motorcycleMesh";

const vertexSource = `
  attribute vec3 position;
  attribute vec3 normal;
  attribute vec3 colour;
  uniform vec2 heading;
  uniform vec2 scale;
  varying vec3 paint;
  varying vec3 surfaceNormal;

  vec3 rotateBike(vec3 point) {
    float x = point.x * heading.x + point.z * heading.y;
    float z = -point.x * heading.y + point.z * heading.x;
    return vec3(x, point.y * 0.96 - z * 0.28, point.y * 0.28 + z * 0.96);
  }

  void main() {
    vec3 view = rotateBike(position - vec3(0.0, 0.42, 0.0));
    gl_Position = vec4(view.x * scale.x, view.y * scale.y, -view.z * 0.25, 1.0);
    paint = colour;
    surfaceNormal = rotateBike(normal);
  }
`;

const fragmentSource = `
  precision mediump float;
  varying vec3 paint;
  varying vec3 surfaceNormal;

  void main() {
    vec3 N = normalize(surfaceNormal);
    vec3 key = normalize(vec3(-0.35, 0.75, 0.55));
    vec3 fill = normalize(vec3(0.75, 0.3, -0.6));
    float light = 0.45 + 0.62 * max(dot(N, key), 0.0) + 0.24 * max(dot(N, fill), 0.0);
    float edge = 0.09 * pow(1.0 - abs(N.z), 3.0);
    gl_FragColor = vec4(paint * light + vec3(edge), 1.0);
  }
`;

let mesh: Float32Array | undefined;

export function createMotorcycleRenderer(gl: ExpoWebGLRenderingContext) {
  function compile(type: number, source: string) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("Couldn’t create motorcycle shader.");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const error = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error ?? "Couldn’t compile motorcycle shader.");
    }
    return shader;
  }

  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  if (!program) throw new Error("Couldn’t create motorcycle program.");
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const error = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(error ?? "Couldn’t link motorcycle shaders.");
  }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  if (!buffer) throw new Error("Couldn’t create motorcycle buffer.");
  const data = mesh ?? (mesh = buildMotorcycleMesh());
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  for (const [index, name] of ["position", "normal", "colour"].entries()) {
    const attribute = gl.getAttribLocation(program, name);
    gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, motorcycleVertexStride * 4, index * 12);
    gl.enableVertexAttribArray(attribute);
  }

  const heading = gl.getUniformLocation(program, "heading");
  const scale = gl.getUniformLocation(program, "scale");
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(24 / 255, 26 / 255, 29 / 255, 1);

  return (angle: number) => {
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl;
    if (width < 1 || height < 1) return;
    const aspect = width / height;
    const visibleHeight = Math.max(2.75, 4.55 / aspect);
    gl.viewport(0, 0, width, height);
    gl.uniform2f(heading, Math.cos(angle), Math.sin(angle));
    gl.uniform2f(scale, 2 / (visibleHeight * aspect), 2 / visibleHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / motorcycleVertexStride);
    gl.endFrameEXP();
  };
}
