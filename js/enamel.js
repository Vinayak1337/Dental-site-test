// Original indexed meshes. This file loads only when the visitor turns the
// tooth or selects Mesh. The first paint is a static render of this scene.
'use strict';
window.createEnamel = function createEnamel(canvas) {
  const { PI, sin, cos, pow, abs, sign } = Math;
  const tau = 2 * PI;

  // A paired outline, from the tip of the left root to the centre of the
  // crown. Each row is outer x,y; inner x,y; and depth at the cheek.
  const left = [
    [-0.615, -1.23, -0.615, -1.23, 0],
    [-0.703, -1.2, -0.53, -1.192, 0.135],
    [-0.756, -1.071, -0.467, -1.05, 0.263],
    [-0.78, -0.83, -0.403, -0.81, 0.385],
    [-0.79, -0.55, -0.342, -0.591, 0.462],
    [-0.848, -0.305, -0.262, -0.42, 0.537],
    [-0.913, -0.069, -0.19, -0.302, 0.633],
    [-0.982, 0.206, -0.146, -0.246, 0.733],
    [-0.987, 0.485, -0.113, -0.217, 0.79],
    [-0.932, 0.749, -0.08, -0.2, 0.81],
    [-0.821, 0.963, -0.057, -0.189, 0.818],
    [-0.632, 1.14, -0.039, -0.183, 0.821],
    [-0.41, 1.162, -0.023, -0.179, 0.81],
    [-0.18, 1.074, -0.011, -0.177, 0.775],
    [0, 1.03, 0, -0.176, 0.758],
  ];
  const outline = left.concat(
    left
      .slice(0, -1)
      .reverse()
      .map(([x, y, u, v, r]) => [-x, y * 0.963, -u, v * 0.965, r * 0.97])
  );

  // One spline evaluation per section rather than per vertex.
  const sections = new Map();
  function spline(t) {
    if (sections.has(t)) return sections.get(t);
    const k = Math.min(outline.length - 2, Math.floor(t));
    const f = t - k;
    const p = outline[k];
    const q = outline[k + 1];
    // Reflect the neighbouring ring at each pole.
    const before = outline[k - 1] || q;
    const after = outline[k + 2] || p;
    const section = p.map((a, i) => {
      const b = q[i];
      const d = k ? (b - before[i]) / 2 : b - a;
      const e = k + 2 < outline.length ? (after[i] - a) / 2 : b - a;
      return a + f * (d + f * (3 * (b - a) - 2 * d - e + f * (d + e - 2 * (b - a))));
    });
    sections.set(t, section);
    return section;
  }

  function molar(u, v) {
    const [px, py, qx, qy, depth] = spline(u * (outline.length - 1));
    const a = tau * v;
    const crown = Math.max(0, 1 - 4 * Math.abs(0.5 - u));
    const curve = (n) => sign(n) * pow(abs(n), 0.95 - 0.21 * crown);
    const f = (curve(cos(a)) + 1) * 0.5;
    const x = qx + f * (px - qx);
    const z = curve(sin(a)) * depth;
    const valley = Math.exp(-16 * z * z);
    const cusps = Math.exp(-22 * (abs(z) - 0.42) ** 2);
    const y = qy + f * (py - qy) + crown * f * f * (0.15 * cusps - 0.1 * valley);
    return [x, y, z];
  }

  function wire(u, v) {
    const a = tau * u;
    const b = tau * v;
    const r = 1.58 + 0.062 * cos(b);
    return [r * cos(a), 0.062 * sin(b) + 0.116, r * sin(a)];
  }

  const pearl = (x, y, z, r) => (u, v) => [
    x + r * sin(PI * u) * cos(tau * v),
    y + r * cos(PI * u),
    z + r * sin(PI * u) * sin(tau * v),
  ];

  // Mesh as indexed quad strips. Normals follow the same parametric surface.
  function surface(rows, columns, sample) {
    const vertices = new Float32Array((rows + 1) * columns * 6);
    const triangles = new Uint16Array(rows * columns * 6);
    let vertexOffset = 0;
    let triangleOffset = 0;
    const lines = [];
    const delta = 0.0005;
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < columns; j++) {
        const u = i / rows;
        const v = j / columns;
        const point = sample(u, v);
        const before = sample(Math.max(0, u - delta), v);
        const after = sample(Math.min(1, u + delta), v);
        const s = Math.min(1 - delta, Math.max(delta, u));
        const left = sample(s, v - delta);
        const right = sample(s, v + delta);
        const [x, y, z] = after.map((value, axis) => value - before[axis]);
        const [a, b, c] = right.map((value, axis) => value - left[axis]);
        const nx = y * c - z * b;
        const ny = z * a - x * c;
        const nz = x * b - y * a;
        const l = Math.hypot(nx, ny, nz) || 1;
        vertices.set(point, vertexOffset);
        vertices[vertexOffset + 3] = nx / l;
        vertices[vertexOffset + 4] = ny / l;
        vertices[vertexOffset + 5] = nz / l;
        vertexOffset += 6;
        if (i === rows) continue;
        const p = i * columns + j;
        const q = i * columns + ((j + 1) % columns);
        triangles.set([p, q, p + columns, p + columns, q, q + columns], triangleOffset);
        triangleOffset += 6;
        if (!(i % 3)) lines.push(p, q);
        if (!(j % 3)) lines.push(p, p + columns);
      }
    }
    return { vertices, triangles, lines };
  }

  const vertex = `
    attribute vec3 point;
    attribute vec3 normal;
    uniform vec3 rotation;
    varying mediump vec3 N;
    varying mediump vec3 local;
    varying mediump vec3 P;
    void main() {
      vec3 s = sin(rotation);
      vec3 c = cos(rotation);
      mat3 rx = mat3(1.,0.,0., 0.,c.x,s.x, 0.,-s.x,c.x);
      mat3 ry = mat3(c.y,0.,-s.y, 0.,1.,0., s.y,0.,c.y);
      mat3 rz = mat3(c.z,s.z,0., -s.z,c.z,0., 0.,0.,1.);
      mat3 model = rz*rx*ry;
      N = model * normal;
      P = model * point;
      local = point;
      gl_Position = vec4(P.x*.55, P.y*.641667, -P.z*.27, 1.);
    }
  `;
  const fragment = `
    precision mediump float;
    uniform int material;
    varying mediump vec3 N;
    varying mediump vec3 P;
    varying mediump vec3 local;

    float windowLight(vec3 r, vec3 centre, vec3 stretch) {
      vec3 d = (r - centre)*stretch;
      return 1. - smoothstep(.34, 1., dot(d, d));
    }
    // Soft studio reflection bands, warm fill below the crown, and a
    // narrow shadow from the stationary glass loop. No texture fetches.
    void main() {
      vec3 n = normalize(N);
      vec3 eye = vec3(0.,0.,1.);
      if (n.z < 0.) n = -n;
      vec3 r = reflect(-eye, n);
      float rim = pow(clamp(1. - n.z, 0., 1.), 2.);
      float keyLight = .5 + .5*dot(n, vec3(-.64,.72,.26));
      float high = windowLight(r, vec3(-.66,.62,.43), vec3(2.6,3.7,2.3));
      float strip = windowLight(r, vec3(.75,.0,-.67), vec3(7.,1.5,4.5));
      float left = windowLight(r, vec3(-.93,.32,-.2), vec3(3.,1.6,5.));
      vec3 color;
      if (material == 0) {
        float light = smoothstep(-.025, 1.114, keyLight);
        color = mix(vec3(.718,.473,.397), vec3(1.043,1.023,.985), light);
        float occlusion = (1. - smoothstep(.03,.38,abs(local.x))) * (1. - smoothstep(-.42,.03,local.y));
        color += vec3(.17,.11,.08) * pow(max(0., -n.y),1.5);
        color += vec3(.073,.055,.029)*max(0.,-local.y);
        color *= 1. - .41*occlusion;
        // The glass loop casts a thin amber shadow across the enamel.
        float strand = abs(P.y - .29*P.x + .188);
        color -= vec3(.062,.139,.151)*(1.-smoothstep(.005,.18,strand))*(.35+.65*n.z);
        color += vec3(.207,.169,.113)*high + .21*strip + .105*left
          + .28*windowLight(r,vec3(-.27,.87,-.34),vec3(3.,2.4,6.))
          + .12*windowLight(r,vec3(-.8,-.1,.6),vec3(5.,1.,5.));
        color = mix(color,vec3(1.,.951,.913),.79*rim);
      } else if (material == 3) {
        color = vec3(.5,.137,.089);
      } else {
        float gloss = .5+.5*r.y;
        color = mix(vec3(.31,.043,.059),vec3(1.,.56,.176), gloss);
        color = mix(color, vec3(.62,.1,.048), smoothstep(.35,.68,gloss));
        color += vec3(.42,.352,.24) * smoothstep(.63,1.,gloss);
        color += .58*high + .71*left + .75*strip;
        color += .35*rim;
        float light = pow(clamp(.5+.5*n.y,0.,1.),1.9);
        vec3 amber = mix(vec3(.992,.471,.18), vec3(1.,.894,.65), 1. - light);
        vec3 glass = mix(amber,color,.49+.475*rim);
        glass += vec3(.292,.19,.123)*pow(1.-abs(dot(r,vec3(.4,.9,-.09))),12.);
        glass += high*.94 + .4*strip + .35*left;
        color = mix(glass,vec3(.68,.155,.082),.405*rim);
        color += .4*pow(rim,9.);
      }
      gl_FragColor = vec4(color,1.);
    }
  `;

  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) throw new Error('3D unavailable');
  let mesh = false;
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const point = gl.getAttribLocation(program, 'point');
  const normal = gl.getAttribLocation(program, 'normal');
  const rotation = gl.getUniformLocation(program, 'rotation');
  const material = gl.getUniformLocation(program, 'material');
  gl.enableVertexAttribArray(point);
  gl.enableVertexAttribArray(normal);
  gl.enable(gl.DEPTH_TEST);
  function buffer(target, data) {
    const id = gl.createBuffer();
    gl.bindBuffer(target, id);
    gl.bufferData(target, data, gl.STATIC_DRAW);
    return id;
  }
  function upload(shape) {
    const { vertices, triangles, lines } = shape;
    const vertexId = buffer(gl.ARRAY_BUFFER, vertices);
    const indices = buffer(gl.ELEMENT_ARRAY_BUFFER, triangles);
    const wireId = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(lines));
    const indexCount = triangles.length;
    const lineCount = lines.length;
    return (x, y, z, mat) => {
      gl.uniform3f(rotation, x, y, z);
      gl.uniform1i(material, mat);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexId);
      gl.vertexAttribPointer(point, 3, gl.FLOAT, false, 24, 0);
      gl.vertexAttribPointer(normal, 3, gl.FLOAT, false, 24, 12);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      if (mesh) {
        gl.enable(gl.POLYGON_OFFSET_FILL);
        gl.polygonOffset(1, 1);
      }
      gl.drawElements(gl.TRIANGLES, indexCount, gl.UNSIGNED_SHORT, 0);
      if (mesh) {
        gl.disable(gl.POLYGON_OFFSET_FILL);
        gl.uniform1i(material, 3);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, wireId);
        gl.drawElements(gl.LINES, lineCount, gl.UNSIGNED_SHORT, 0);
      }
    };
  }
  const tooth = upload(surface(84, 72, molar));
  const orbit = upload(surface(144, 18, wire));
  const sphere = upload(surface(30, 36, pearl(-1.265, 0.735, 0.22, 0.196)));
  const bead = upload(surface(24, 30, pearl(1.22, -0.71, 0.29, 0.113)));

  const dew = upload(surface(18, 24, pearl(1.465, -0.473, 0.12, 0.055)));
  sections.clear();
  return (angle, showMesh) => {
    if (gl.isContextLost()) return false;
    mesh = showMesh;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    tooth(0.255, 0.22 + angle, -0.266, 0);
    orbit(0.14, 0, 0.285, 1);
    sphere(0, 0, 0, 1);
    bead(0, 0, 0, 1);
    dew(0, 0, 0, 1);
    return true;
  };
};
