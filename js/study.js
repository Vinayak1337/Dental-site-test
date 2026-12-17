'use strict';

// The six porcelain crowns and two plinth layers are original, indexed
// surfaces. They are constructed once, only after the viewer asks to turn.
window.mountStudy = function (canvas) {
  const gl = canvas.getContext('webgl', {
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;
  const PI = Math.PI;
  const TAU = 2 * PI;
  const signed = (v, n) => Math.sign(v) * Math.pow(Math.abs(v), n);
  const curve = (u, values) => {
    const a = u * (values.length - 1);
    const k = Math.min(values.length - 2, Math.floor(a));
    const t = a - k;
    const x = values[k];
    const y = values[k + 1];
    const m = (y - (values[k - 1] ?? x)) * .5;
    const n = ((values[k + 2] ?? y) - x) * .5;
    return Math.max(0, x + t * (m + t * (3 * (y - x) - 2 * m - n + t * (2 * (x-y)+m+n))));
  };

  // Tooth models are crown studies, not clinical or patient-specific models.
  function crown(x, z, width, height, depth, turn, kind, lean) {
    const waist = kind === 0
      ? [0,.67,.79,.84,.9,.95,1,.99,.85,0]
      : kind === 1
        ? [0,.66,.81,.93,1,1,.93,.82,.62,0]
        : [0,.71,.86,.96,1,.97,.88,.74,.65,0];
    return (u, v) => {
      const a = v * TAU;
      const f = curve(u, waist);
      const p = kind === 0 ? .68 : kind === 1 ? .92 : .8;
      let X = signed(Math.cos(a),p) * width * f;
      let Z = signed(Math.sin(a),.93) * depth * f;
      const upper = Math.pow(u, 3) * f;
      const ridge = kind === 0 ? .052 * Math.cos(a*2) : .073 * Math.cos(a*3);
      const Xz = X * Math.cos(turn) + Z * Math.sin(turn);
      const Zx = -X * Math.sin(turn) + Z * Math.cos(turn);
      const Y = (1.0 - Math.pow(1.0 - u, 1.07) - .03) * height + upper * ridge + X * lean;
      return [x+Xz+u*.055*lean,-.375+Y,z+Zx-u*.055];
    };
  }

  // Rounded clay and biscuit porcelain slabs. A thin side profile, not a
  // floating halo. Plinth top is horizontal so a camera turn shows depth.
  function plinth(width, depth, floor, h, exponent) {
    const p = [0,.5,.87,.977,1,.998,.973,.87,.48,0];
    const levels = [0,0,0,.05,.24,.72,.94,.99,1,1];
    return (u, v) => {
      const r=curve(u,p);
      const theta=v*TAU;
      return [width*r*signed(Math.cos(theta),exponent),floor+h*curve(u,levels),depth*r*signed(Math.sin(theta),exponent)];
    };
  }

  const vertexSource = `
    attribute vec3 position;
    attribute vec3 normal;
    uniform float yaw;
    uniform float sx;
    varying mediump vec3 N;
    varying mediump vec3 P;
    varying mediump vec3 source;
    void main() {
      float c = cos(yaw);
      float s = sin(yaw);
      mat3 ry = mat3(c,0.,-s, 0.,1.,0., s,0.,c);
      mat3 rx = mat3(1.,0.,0., 0.,.906,.423, 0.,-.423,.906);
      P = rx * ry * position;
      N = rx * ry * normal;
      source = position;
      float d = 1. - P.z * .085;
      gl_Position = vec4(P.x*sx, P.y*.716+.14, -P.z*.42,d);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    varying mediump vec3 N;
    varying mediump vec3 P;
    varying mediump vec3 source;
    uniform vec3 hue;
    uniform int mode;
    void main() {
      vec3 n = normalize(N);
      if (n.z < 0.) n = -n;
      vec3 eye = normalize(vec3(0.,.12,4.5)-P);
      vec3 key = normalize(vec3(-1.8,3.,4.1)-P);
      vec3 r = reflect(-eye,n);
      float mainLight = max(0.,dot(n,key));
      float topLight = .5+.5*n.y;
      float rim = pow(clamp(1. - max(0.,dot(n,eye)),0.,1.),2.25);
      float shine = pow(max(0.,dot(r, normalize(vec3(-.75,.65,.4)))),17.);
      float right = pow(max(0.,dot(r, normalize(vec3(.86,.51,-.15)))),42.);
      vec3 color;
      if(mode == 0) {
        float diffuse = .49 + .40*mainLight + .10*topLight;
        color = hue * diffuse;
        color += vec3(.072,.039,.033)*(1.-mainLight);
        color += vec3(.26,.21,.16)*shine+vec3(.33,.255,.2)*right;
        color = mix(color, hue*.96, rim*.7);
        color *= .86+.14*smoothstep(-.37,.0,source.y);
      } else {
        color = hue * (.42+.59*mainLight+.14*topLight);
        color += vec3(.17,.075,.032)*rim + vec3(.10,.035,.01)*shine;
        float line = sin(source.x*47. + source.z*35. + source.y*97.);
        color += .0015 * line;
        if (source.y > -.65) {
          vec2 q = source.xz;
          float shadow = .30*exp(-6.*dot(q-vec2(-1.42,-.27),q-vec2(-1.42,-.27)));
          shadow += .30*exp(-6.*dot(q-vec2(-1.17,.25),q-vec2(-1.17,.25)));
          shadow += .29*exp(-7.*dot(q-vec2(-.41,.59),q-vec2(-.41,.59)));
          shadow += .28*exp(-7.*dot(q-vec2(.405,.60),q-vec2(.405,.60)));
          shadow += .30*exp(-6.*dot(q-vec2(1.175,.245),q-vec2(1.175,.245)));
          shadow += .30*exp(-6.*dot(q-vec2(1.49,-.26),q-vec2(1.49,-.26)));
          color *= 1. - shadow * .7;
        } else if (source.y > -.78 && source.y < -.75) {
          color += vec3(.22,.093,.033);
        }
      }
      gl_FragColor = vec4(color,1.);
    }
  `;

  const program = gl.createProgram();
  function addShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  addShader(gl.VERTEX_SHADER,vertexSource);
  addShader(gl.FRAGMENT_SHADER,fragmentSource);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  const attrib = ['position','normal'].map(n=>gl.getAttribLocation(program,n));
  attrib.forEach(n=>gl.enableVertexAttribArray(n));
  const yawLoc = gl.getUniformLocation(program,'yaw');
  const sxLoc = gl.getUniformLocation(program,'sx');
  const color = gl.getUniformLocation(program,'hue');
  const mode = gl.getUniformLocation(program,'mode');
  function buffer(target,data) {
    const id = gl.createBuffer();
    gl.bindBuffer(target,id);
    gl.bufferData(target,data,gl.STATIC_DRAW);
    return id;
  }
  function surface(rows, columns, fn, rgb, material) {
    const verts = new Float32Array((rows+1)*columns*6);
    const idx = new Uint16Array(rows*columns*6);
    const d=.001;
    for(let i=0;i<=rows;i++) for(let j=0;j<columns;j++) {
      const u=i/rows, v=j/columns, k=i*columns+j;
      const uc = Math.max(d,Math.min(1-d,u));
      const a=fn(uc-d,v), b=fn(uc+d,v), c=fn(uc,v-d), e=fn(uc,v+d);
      const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2];
      const bx=e[0]-c[0], by=e[1]-c[1], bz=e[2]-c[2];
      const x=ay*bz-az*by, y=az*bx-ax*bz, z=ax*by-ay*bx;
      const l=Math.hypot(x,y,z)||1;
      verts.set([...fn(u,v),x/l,y/l,z/l],6*k);
      const next=i*columns+(j+1)%columns;
      if(i<rows)idx.set([k,next,k+columns,k+columns,next,next+columns],6*k);
    }
    return {
      array:buffer(gl.ARRAY_BUFFER,verts), index:buffer(gl.ELEMENT_ARRAY_BUFFER,idx),
      count:idx.length, rgb, material,
    };
  }
  const ivory=[1.04,1.009,.897];
  const bisque=[.988,.928,.786];
  const models=[
    surface(24,96,plinth(2.075,1.072,-.99,.34,.79),[.50,.165,.103],2),
    surface(24,96,plinth(1.98,.994,-.68,.291,.83),[.815,.475,.329],2),
    surface(38,40,crown(-1.43,-.27,.388,.89,.33,-.61,2,-.06),bisque,0),
    surface(38,40,crown(-1.17,.25,.357,1.075,.30,-.50,1,-.035),ivory,0),
    surface(38,40,crown(-.41,.592,.393,1.29,.255,-.18,0,-.082),ivory,0),
    surface(38,40,crown(.405,.605,.39,1.24,.252,.165,0,.067),ivory,0),
    surface(38,40,crown(1.175,.245,.353,1.09,.303,.50,1,.041),ivory,0),
    surface(38,40,crown(1.49,-.26,.397,.92,.373,.64,2,.08),bisque,0),
  ];

  return (yaw) => {
    if (gl.isContextLost()) return false;
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(yawLoc,yaw);
    gl.uniform1f(sxLoc,.716*canvas.height/canvas.width);
    for (const m of models) {
      gl.uniform3f(color,...m.rgb);
      gl.uniform1i(mode,m.material);
      gl.bindBuffer(gl.ARRAY_BUFFER,m.array);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.index);
      gl.vertexAttribPointer(attrib[0],3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(attrib[1],3,gl.FLOAT,false,24,12);
      gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_SHORT,0);
    }
    return true;
  };
};
