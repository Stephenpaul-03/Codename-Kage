// Original procedural mesh for Kage. Coordinates are length, height, and width.
type Vec3 = readonly [number, number, number];
type Vertex = { position: Vec3; normal: Vec3 };

export const motorcycleVertexStride = 9;
const tau = Math.PI * 2;
const up: Vec3 = [0, 1, 0];

function subtract(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function unit(v: Vec3): Vec3 {
  const length = Math.hypot(...v);
  return [v[0] / length, v[1] / length, v[2] / length];
}

export function buildMotorcycleMesh() {
  const vertices: number[] = [];
  const triangle = (colour: Vec3, ...points: [Vertex, Vertex, Vertex]) => {
    for (const point of points) vertices.push(...point.position, ...point.normal, ...colour);
  };
  const quad = (colour: Vec3, a: Vertex, b: Vertex, c: Vertex, d: Vertex) => {
    triangle(colour, a, b, c);
    triangle(colour, a, c, d);
  };

  function tube(start: Vec3, end: Vec3, radius: number, colour: Vec3, sides = 12, endRadius = radius) {
    const axis = unit(subtract(end, start));
    const u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : up));
    const v = cross(axis, u);
    const normal = (angle: number): Vec3 => [
      u[0] * Math.cos(angle) + v[0] * Math.sin(angle),
      u[1] * Math.cos(angle) + v[1] * Math.sin(angle),
      u[2] * Math.cos(angle) + v[2] * Math.sin(angle),
    ];
    const rim = (centre: Vec3, size: number, n: Vec3): Vec3 => [
      centre[0] + size * n[0], centre[1] + size * n[1], centre[2] + size * n[2],
    ];
    const inverse: Vec3 = [-axis[0], -axis[1], -axis[2]];
    for (let i = 0; i < sides; i++) {
      const a = normal(i * tau / sides);
      const b = normal((i + 1) * tau / sides);
      const p = rim(start, radius, a);
      const q = rim(start, radius, b);
      const r = rim(end, endRadius, b);
      const s = rim(end, endRadius, a);
      quad(colour, { position: p, normal: a }, { position: q, normal: b }, { position: r, normal: b }, { position: s, normal: a });
      triangle(colour, { position: start, normal: inverse }, { position: p, normal: inverse }, { position: q, normal: inverse });
      triangle(colour, { position: end, normal: axis }, { position: r, normal: axis }, { position: s, normal: axis });
    }
  }

  function ellipsoid(centre: Vec3, radii: Vec3, colour: Vec3, rows = 12, around = 24) {
    function point(row: number, column: number): Vertex {
      const latitude = (row / rows - 0.5) * Math.PI;
      const angle = column * tau / around;
      const x = Math.cos(latitude) * Math.cos(angle);
      const y = Math.sin(latitude);
      const z = Math.cos(latitude) * Math.sin(angle);
      return {
        position: [centre[0] + radii[0] * x, centre[1] + radii[1] * y, centre[2] + radii[2] * z],
        normal: unit([x / radii[0], y / radii[1], z / radii[2]]),
      };
    }
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < around; col++) {
        quad(colour, point(row, col), point(row + 1, col), point(row + 1, col + 1), point(row, col + 1));
      }
    }
  }

  function ring(x: number, y: number, z: number, radius: number, thickness: number, depth: number, colour: Vec3) {
    function point(around: number, across: number): Vertex {
      const a = around * tau / 40;
      const b = across * tau / 12;
      const r = radius + thickness * Math.cos(b);
      return {
        position: [x + r * Math.cos(a), y + r * Math.sin(a), z + depth * Math.sin(b)],
        normal: unit([Math.cos(a) * Math.cos(b) / thickness, Math.sin(a) * Math.cos(b) / thickness, Math.sin(b) / depth]),
      };
    }
    for (let row = 0; row < 40; row++) {
      for (let col = 0; col < 12; col++) {
        quad(colour, point(row, col), point(row + 1, col), point(row + 1, col + 1), point(row, col + 1));
      }
    }
  }

  const rubber: Vec3 = [0.11, 0.12, 0.14];
  const graphite: Vec3 = [0.19, 0.21, 0.23];
  const alloy: Vec3 = [0.58, 0.62, 0.64];
  const steel: Vec3 = [0.34, 0.38, 0.4];
  const bronze: Vec3 = [0.72, 0.47, 0.24];
  const paint: Vec3 = [0.78, 0.41, 0.12];
  const leather: Vec3 = [0.26, 0.19, 0.14];

  for (const wheelX of [-1.28, 1.36]) {
    const depth = wheelX < 0 ? 0.151 : 0.126;
    ring(wheelX, 0, 0, 0.53, 0.105, depth, rubber);
    for (const side of [-1, 1]) {
      ring(wheelX, 0, side * 0.095, 0.427, 0.038, 0.032, alloy);
      tube([wheelX, 0, side * 0.09], [wheelX, 0, side * 0.105], 0.225, steel, 30);
      for (let i = 0; i < 10; i++) {
        const a = i * tau / 10;
        tube([wheelX, 0, side * 0.06], [wheelX + 0.423 * Math.cos(a), 0.423 * Math.sin(a), side * 0.088], 0.018, alloy, 6);
      }
    }
    tube([wheelX, 0, -0.155], [wheelX, 0, 0.155], 0.12, graphite, 20);
  }

  for (const z of [-0.22, 0.22]) {
    // Front suspension and rear swingarm.
    tube([1.36, 0, z], [1.13, 0.58, z], 0.069, graphite);
    tube([1.2, 0.42, z], [0.83, 1.32, z], 0.051, bronze);
    tube([-1.28, 0, z], [-0.25, 0.12, z], 0.061, graphite);
    tube([-1.16, 0.1, z], [-0.72, 0.74, z], 0.044, alloy);
    tube([-1.16, 0.17, z], [-0.83, 0.63, z], 0.068, steel);
    tube([-1.26, 0.69, z], [0.68, 0.89, z], 0.066, graphite);
    tube([0.65, 0.86, z], [0.32, 0.16, z], 0.059, graphite);
    tube([0.31, 0.16, z], [-0.39, 0.12, z], 0.051, graphite);
    tube([-0.39, 0.12, z], [-0.68, 0.76, z], 0.05, graphite);
  }

  // Engine, cooling fins, polished cases, and exhaust.
  ellipsoid([-0.15, 0.31, 0], [0.49, 0.31, 0.31], graphite);
  for (let fin = 0; fin < 6; fin++) {
    ellipsoid([0.16 - fin * 0.014, 0.32 + fin * 0.062, 0], [0.25, 0.037, 0.303], steel, 8, 18);
  }
  for (const side of [-1, 1]) {
    tube([-0.22, 0.27, side * 0.24], [-0.22, 0.27, side * 0.335], 0.19, alloy, 24);
    tube([-0.22, 0.27, side * 0.335], [-0.22, 0.27, side * 0.35], 0.104, steel, 20);
    tube([-0.55, 0.2, side * 0.22], [-0.56, 0.2, side * 0.44], 0.043, graphite);
  }
  tube([0.36, 0.52, 0.22], [0.58, 0.28, 0.27], 0.051, alloy);
  tube([0.58, 0.28, 0.27], [0.32, -0.09, 0.33], 0.055, alloy);
  tube([0.32, -0.09, 0.33], [-0.63, 0.05, 0.36], 0.059, alloy);
  tube([-0.56, 0.04, 0.36], [-1.55, 0.26, 0.36], 0.104, steel, 18, 0.081);
  tube([-1.53, 0.255, 0.36], [-1.59, 0.269, 0.36], 0.077, graphite);

  // Tank, saddle, mudguards and lamps.
  ellipsoid([0.14, 0.86, 0], [0.65, 0.285, 0.336], paint);
  ring(0.24, 1.095, 0, 0.088, 0.014, 0.019, alloy);
  ellipsoid([-0.87, 0.785, 0], [0.56, 0.103, 0.259], leather);
  ellipsoid([-1.26, 0.65, 0], [0.35, 0.048, 0.183], graphite);
  ellipsoid([1.31, 0.655, 0], [0.43, 0.066, 0.151], graphite);
  ellipsoid([-1.44, 0.708, 0], [0.105, 0.054, 0.115], [0.69, 0.16, 0.12]);
  tube([0.89, 1.04, 0], [1.125, 1.04, 0], 0.162, graphite, 24);
  tube([1.125, 1.04, 0], [1.142, 1.04, 0], 0.137, [0.91, 0.88, 0.74], 24);
  tube([0.82, 1.23, -0.3], [0.82, 1.23, 0.3], 0.042, steel);
  for (const side of [-1, 1]) {
    tube([0.8, 1.21, side * 0.25], [0.7, 1.38, side * 0.49], 0.034, alloy);
    tube([0.7, 1.38, side * 0.46], [0.66, 1.38, side * 0.61], 0.054, rubber);
    tube([0.7, 1.38, side * 0.43], [0.66, 1.57, side * 0.55], 0.018, steel);
    ellipsoid([0.65, 1.59, side * 0.59], [0.045, 0.061, 0.135], graphite);
  }

  ellipsoid([0, -0.669, 0], [1.74, 0.011, 0.42], [0.037, 0.041, 0.046], 4, 32);
  return new Float32Array(vertices);
}
