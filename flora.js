import * as T from './three.module.min.js';

const tau = 2 * Math.PI;
const { sin, cos, sqrt, abs, min, max, floor } = Math;
const clamp = x => max(0, min(x, 1));
const v = (x, y, z) => new T.Vector3(x, y, z);

function randomStream(seed) {
  let n = (seed | 0) || 1;
  return () => {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  };
}

// A tiny brush rasteriser. Coordinates run from the blade's root upwards.
// The gutters prevent neighbouring swatches bleeding into mipmaps.
function atlas(cell, paint) {
  const size = cell * 4;
  const pixels = new Uint8Array(size * size * 4);
  let ox = 0, oy = 0;
  function brush(x, y, rx, ry, a, rgb, pointed = false) {
    const ca = cos(a), sa = sin(a);
    const dx = abs(ca * rx) + abs(sa * ry);
    const dy = abs(sa * rx) + abs(ca * ry);
    const l = max(3, floor((x - dx) * cell)), r = min(cell - 4, floor((x + dx) * cell));
    const b = max(3, floor((y - dy) * cell)), t = min(cell - 4, floor((y + dy) * cell));
    const dU = ca / (cell * rx), dV = -sa / (cell * ry);
    for (let j = b; j <= t; j++) {
      const xx = (l + .5) / cell - x, yy = (j + .5) / cell - y;
      let u = (ca * xx + sa * yy) / rx, w = (-sa * xx + ca * yy) / ry;
      let k = ((oy + j) * size + (ox + l)) * 4;
      for (let i = l; i <= r; i++, k += 4, u += dU, w += dV) {
        if (u * u + (pointed ? abs(w) : w * w) > 1) continue;
        pixels[k] = rgb >>> 16;
        pixels[k + 1] = rgb >>> 8;
        pixels[k + 2] = rgb;
        pixels[k + 3] = 255;
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    ox = cell * (i % 4);
    oy = cell * (i >> 2);
    paint(i, brush);
  }
  // Dilate just RGB into neighbouring transparent texels for the minifier.
  for (let pass = 0; pass < 2; pass++) {
    const sourceAlpha = pass === 0 ? 255 : 2;
    for (let k = 4 * size; k < pixels.length - 4 * size; k += 4) {
      if (pixels[k + 3]) continue;
      let p = k - 4;
      if (pixels[p + 3] < sourceAlpha) p = k + 4;
      if (pixels[p + 3] < sourceAlpha) p = k - 4 * size;
      if (pixels[p + 3] < sourceAlpha) p = k + 4 * size;
      if (pixels[p + 3] >= sourceAlpha) {
        pixels[k] = pixels[p];
        pixels[k + 1] = pixels[p+1];
        pixels[k + 2] = pixels[p+2];
        pixels[k + 3] = 2 - pass; // transparent at any of the cutoffs used here
      }
    }
  }
  const texture = new T.DataTexture(pixels, size, size, T.RGBAFormat);
  texture.colorSpace = T.SRGBColorSpace;
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

function leafBrushes(rand) {
  // Each row holds four values of the same local colour, from occlusion to rim light.
  const pigments = [
    [0x144442,0x1e6050,0x317854,0x4b9652,0x67aa47,0x87c146,0xa8d64b,0xc9e852,0xe1f67c,0xfffcb1],
    [0x642f52,0x8f3856,0xb34063,0xd25875,0xed778e,0xff96ab,0xffb1bb,0xffcfc8,0xffe4d8,0xfffaf0],
    [0x7c3532,0x9e4229,0xbc5623,0xe2771c,0xf69824,0xfeb32e,0xfccc3a,0xfddd52,0xffef7c,0xfff9b8],
    [0x174e4b,0x226f50,0x358650,0x489849,0x63ac44,0x8fc247,0xaad247,0xc9e762,0xe4f882,0xfef9ad]
  ];
  return atlas(256, (i, dab) => {
    const family = i >> 2, light = i % 4, ink = pigments[family];
    const hue = l => ink[min(9,max(0,floor(light * 1.55 + l)))];
    const phase = rand() * tau;
    // A group of overlapping leaf sprays around a shaded inner mass.
    const sprays = [];
    for (let j = 0; j < 51; j++) {
      const a = 2.4 * j + phase, radius = sqrt(j / 51) * (.26 + .13 * rand());
      const x = .5 + radius * cos(a), y = .49 + radius * sin(a) * .87;
      const r = (.069 + .066 * rand()) * (j > 41 ? .85 : 1);
      const value = .55 + (y - .19) * 4 - (x - .55) * .95 + rand() * 1.1;
      sprays.push({x, y, a, r, value});
      if (j < 30) dab(x, y, r * 1.25, r * 1.15, a, hue(value - 1));
    }
    sprays.sort((a, b) => a.y - b.y);
    for (const {x, y, a, r, value} of sprays) {
      const orientation = a * .5 - .4;
      dab(x, y, r, r * .85, orientation, hue(value));
      for (let k = 0; k < 28; k++) {
        const theta = k * 2.4 + orientation, reach = sqrt(rand()) * 1.41;
        const dx = cos(theta) * reach, dy = sin(theta) * reach;
        const f = family === 1, long = r * (.2 + .36 * rand());
        const angle = theta * .8 + .5 * (rand() - .5);
        const color = hue(value + .84 * dy - .28 * dx + (rand() - .44) * 1.74);
        dab(x + dx * r, y + dy * r * .88, long, long * (f ? .75 : .49), angle, color, !f);
      }
    }
    for (let j = 0; j < 51; j++) {
      const a = rand() * tau, r = .36 + .11 * rand();
      const length = .013 + .016 * rand();
      dab(.5 + cos(a) * r, .5 + .9 * sin(a) * r, length, length * .54, a + rand(), hue(1 + rand() * 3 + sin(a)), true);
    }
  });
}

function meadowBrushes(rand) {
  const stems = [0x528436,0x609839,0x6da73e,0x7cb444,0x8bc54c,0xa4cf51,0xb4da5c,0xcce871,0xeff78e];
  const petals = [
    [0xa5a8d2,0xfffcff,0xffc431], [0xf58217,0xffd438,0xfff590],
    [0x5235a5,0x9b90ff,0xf7eee6], [0xdd5360,0xffa2b0,0xfff8ec],
    [0x4143ab,0x8b99ff,0xd0e2ff], [0xab2f77,0xf985b2,0xffe3df],
    [0x2f91ba,0x90edff,0xf9ffff], [0xe6b539,0xffef97,0xfffdd0]
  ];
  return atlas(192, (i, dab) => {
    const flower = i >= 8;
    const n = flower ? 12 : 14 + floor(rand() * 8);
    for (let j = 0; j < n; j++) {
      const x = .15 + rand() * .7;
      const h = (.31 + rand() * .62) * (flower ? .50 : 1);
      const lean = (x - .5) * .25 + (rand() - .4) * .28;
      const w = .009 + rand() * (i % 3 === 0 ? .022 : .012);
      const hue = .3 + 2 * rand() + (i % 4) * .25;
      for (let k = 0; k < 9; k++) {
        const u = (k + .5) / 9;
        const slope = lean * (u + .5);
        dab(x + lean * u * (u + 1) * .5, .02 + h * u, Math.hypot(h, slope) * .098,
            w * (1 - u ** 1.65) + .0022, Math.atan2(h, slope), stems[floor(hue + u * 5.6)]);
      }
    }
    if (!flower) return;
    const colors = petals[i - 8];
    const tall = i >= 12;
    for (let j = 0; j < (tall ? 3 : 4); j++) {
      const x = .47 + .235 * (j - (tall ? 1 : 1.5)) + .07 * rand();
      const y = j === 1 ? .868 : .46 + .28 * rand();
      const slope = (rand() - .46) * .19;
      const r = .049 + .044 * rand();
      dab(x - .5 * slope, y * .5, .51 * Math.hypot(slope, y), .0075, Math.atan2(y, slope), 0x5c963b);
      for (let s = -1; s <= 1; s += 2)
        dab(x - slope * .52 + s * .056, y * (.4 + .09 * s), .091, .028, .82 * s, 0x93c34c, true);
      if (tall) {
        for (let k = 0; k < 10; k++) {
          const sign = k % 2 === 0 ? -1 : 1;
          const w = .048 - .0025 * k;
          const xx = x + w * sign * .67 - slope * (9 - k) * .04;
          const yy = y + (k - 9) * .023;
          dab(xx, yy, w, .033, .62 * sign, colors[k < 4 ? 0 : 1], true);
          dab(xx + .01 * sign, yy + .01, .024, .017, .62 * sign, colors[k > 6 ? 2 : 1], true);
        }
      } else {
        const t = rand() * 3;
        const aspect = .57 + rand() * .43;
        for (let k = 0; k < 6; k++) {
          const a = t + k * tau / 6;
          const px = x + cos(a) * r * .56, py = y + sin(a) * r * .55 * aspect;
          dab(px, py - .012, r * .53, r * .35 * aspect, a, colors[0]);
          dab(px, py, r * .54, r * .35 * aspect, a, colors[1]);
        }
        dab(x, y, r * .36, r * .33 * aspect, 0, colors[2]);
      }
    }
  });
}

function mesh(scene, attributes, indices, material, name) {
  const geometry = new T.BufferGeometry();
  for (const [key, values] of Object.entries(attributes)) {
    geometry.setAttribute(key, new T.Float32BufferAttribute(values, key === 'uv' || key === 'blade' ? 2 : key === 'sway' ? 1 : 3));
  }
  geometry.setIndex(indices);
  geometry.computeBoundingSphere();
  const obj = new T.Mesh(geometry, material);
  obj.name = name;
  scene.add(obj);
  return obj;
}

function cardUV(uv, id, flip) {
  const x = (id % 4) * .25, y = floor(id / 4) * .25, a = flip ? x + .25 : x, b = flip ? x : x + .25;
  uv.push(a, y, b, y, b, y+.25, a, y+.25);
}

function addQuad(indices, n) {
  indices.push(n, n+1, n+2, n, n+2, n+3);
}

export function createFlora(scene, islands, height, trees, seed = 96) {
  const random = randomStream(seed);
  const jitter = amt => (random() * 2 - 1) * amt;
  const wind = {value: 0}, traveller = {value: v(0,0,0)}, range = {value: 30};
  const foliage = leafBrushes(random);
  const grass = meadowBrushes(random);
  const group = new T.Group();
  group.name = 'Wind gardens';
  scene.add(group);

  const bark = {position:[], color:[]}, barkIndex = [];
  const leaves = {position:[], color:[], uv:[], sway:[]}, leafIndex = [];
  const rootAO = {position:[], uv:[]}, rootIndex = [];
  const sun = v(-.5, .82, .34).normalize();
  const onGround = (x, z) => {
    const h = height(x, z);
    return Number.isFinite(h) ? h : null;
  };
  // Parallel-transported rings give the bent limbs a continuous bark grain.
  function limb(path, radii, sides, tint) {
    let right = v(1,0,0);
    const rough = Array.from({length:sides}, (_, i) => .96 + jitter(.07) + .075 * (i % 2));
    const lines = Array.from({length:sides}, () => 1 + jitter(.18));
    const n0 = bark.position.length / 3;
    for (let i = 0; i < path.length; i++) {
      const tangent = path[min(i + 1, path.length-1)].clone().sub(path[max(0, i-1)]).normalize();
      if (abs(tangent.dot(right)) > .99) right.set(0,0,1);
      const up = new T.Vector3().crossVectors(tangent, right).normalize();
      right.crossVectors(up, tangent);
      for (let j = 0; j < sides; j++) {
        const a = tau * j / sides + .17 * i;
        const dir = right.clone().multiplyScalar(cos(a)).addScaledVector(up, sin(a));
        const p = path[i].clone().addScaledVector(dir, radii[i] * rough[j]);
        bark.position.push(p.x, p.y, p.z);
        const factor = (i === 0 ? .65 : i === 1 ? .86 : 1.0) * lines[j];
        bark.color.push(tint.r * factor, tint.g * factor, tint.b * factor);
        if (i) {
          const l = n0 + (i-1)*sides + j, r = n0 + (i-1)*sides + (j+1)%sides;
          barkIndex.push(l,r,l+sides, r,r+sides,l+sides);
        }
      }
    }
  }

  // Place textured sprays in many planes so the crown holds its volume on an orbit.
  function spray(p, w, h, a, tilt, tile, tone, breeze) {
    const n = leaves.position.length / 3;
    const right = v(cos(a),0,-sin(a)).multiplyScalar(.5 * w);
    const up = v(-sin(a)*sin(tilt), cos(tilt), -cos(a)*sin(tilt)).multiplyScalar(.5*h);
    right.y = jitter(w * .11);
    for (let j=0; j<4; j++) {
      const point = p.clone().addScaledVector(right, j === 1 || j === 2 ? 1 : -1).addScaledVector(up, j < 2 ? -1 : 1);
      leaves.position.push(point.x, point.y, point.z);
      const f = tone * (j < 2 ? .88 : 1.03);
      leaves.color.push(f, f, .98*f+.022);
      leaves.sway.push(breeze * (j < 2 ? .5 : 1));
    }
    cardUV(leaves.uv, tile, random() < .5);
    addQuad(leafIndex, n);
  }

  function crown(p, r, family, light, bush = false) {
    const a0 = random() * tau;
    const count = bush ? 7 : 14;
    for (let i=0; i<count; i++) {
      const a = a0 + i * 2.4;
      const plane = i < 3 ? i*.61 : jitter(.54) + .48;
      const y = i < 3 ? 0 : jitter(.55);
      const d = i < 3 ? .12 : .71 + jitter(.24) - abs(y)*.45;
      const offset = v(sin(a)*d, y, cos(a)*d);
      const pos = p.clone().addScaledVector(offset, r);
      const illumination = light + offset.dot(sun)*1.65 + jitter(.41);
      const variant = family * 4 + min(3,max(0,Math.round(illumination)));
      const span = i < 3 ? 2.33 : 1.33 + jitter(.37);
      const scale = bush ? .80 : .74;
      spray(pos, span * r, r*span*(scale + jitter(.1)), a, plane, variant, .94 + jitter(.085), bush ? .5 : 1);
    }
  }

  function contact(x,y,z,r) {
    const start = rootAO.position.length / 3, sides = 12;
    rootAO.position.push(x, y + .037, z);
    rootAO.uv.push(.5,.5);
    for (let k=1; k<=3; k++) {
      for (let j=0; j<sides; j++) {
        const a = tau * j / sides, u = k/3*sin(a), w = k/3*cos(a);
        const xx=x+r*u, zz=z+r*w;
        const yy = onGround(xx,zz);
        rootAO.position.push(xx, (yy ?? y-1)+.037, zz);
        rootAO.uv.push(.5+u*.5,.5+w*.5);
        const l=start+1+(k-1)*sides+j, rr=start+1+(k-1)*sides+(j+1)%sides;
        if (k===1) rootIndex.push(start,l,rr);
        else rootIndex.push(l-sides,l,rr, l-sides,rr,rr-sides);
      }
    }
  }

  const orchard = [];
  for (const tree of trees) {
    const {x,z,type,s=1} = tree;
    const y = onGround(x,z);
    if (y === null) continue;
    const family = type === 'gold' ? 2 : type === 'pink' ? 1 : 0;
    const tint = new T.Color(family === 1 ? 0x75505a : 0x82533e).multiplyScalar(.95+jitter(.13));
    const h = s * (1 + jitter(.10)), r = s * (1 + jitter(.13));
    const a0 = random()*tau;
    const lean = v(.57+jitter(.66),0,jitter(.92)).multiplyScalar(r);
    const bend = v(cos(a0),0,sin(a0)).multiplyScalar(r);
    const base = v(x,y,z);
    const point = (u, slope, curve) => base.clone().addScaledVector(lean, slope).addScaledVector(bend, curve).add(v(0,u*h,0));
    const trunk = [point(-.36,0,0),point(.32,0,0),point(1.5,.13,.18),point(2.42,.36,.04),point(3.65,.64,-.23),point(4.6,.9,.12),point(5.95,1.3,.40),point(7.35,1.64,.24)];
    limb(trunk,[.62,.43,.346,.307,.237,.182,.132,.045].map(k=>k*r),10,tint);
    for (let j=0; j<6; j++) {
      const a = a0 + j*tau/6 + jitter(.22);
      const length = (.99 + random() * .79) * r;
      const p = v(x + length*sin(a),y,z + length*cos(a));
      const gy = onGround(p.x,p.z);
      if (gy === null || abs(gy-y) > .85) continue;
      p.y=gy-.14;
      const knee = base.clone().lerp(p,.42);
      knee.y += .24*r;
      limb([trunk[1].clone().add(v(0,.31*r,0)),knee,p],[.27*r,.175*r,.053*r],5,tint);
    }
    contact(x,y,z,2*r);
    orchard.push({x,y,z,s,family});
    const branches = 7 + floor(2*random());
    for (let j=0; j<branches; j++) {
      const a=a0 + 2.4*j + jitter(.16), progress = j / branches;
      const start = trunk[3+floor(progress*4)];
      const u = v(sin(a),0,cos(a)), w = v(cos(a),0,-sin(a));
      const radius = r * (3.35 - 1.45*progress + jitter(.5));
      const end = point(4.6 + progress*2.23 + jitter(.31), 1 + progress*.43, 0).addScaledVector(u, radius);
      const elbow = start.clone().lerp(end,.6).addScaledVector(w,jitter(.32)*r);
      elbow.y -= (.32+random()*.52)*h;
      const fork = start.clone().lerp(elbow,.42).addScaledVector(w,jitter(.19)*r);
      fork.y+=.34*h;
      const wrist=elbow.clone().lerp(end,.58).addScaledVector(w,jitter(.26)*r);
      wrist.y+=.21*h;
      const twig=end.clone().addScaledVector(w,(random()<.5?-1:1)*r*(1.0+random()*.74));
      twig.y+=jitter(.62)*h;
      const joint=elbow.clone().lerp(twig,.5);
      joint.y-=.29*h;
      limb([start,fork,elbow,wrist,end],[.192,.165,.118,.077,.034].map(k=>k*r*(1-.35*progress)),6,tint);
      limb([elbow,joint,twig],[.088*r,.056*r,.021*r],5,tint);
      const light = 1.06 + progress*1.11 + u.dot(sun)*.8;
      crown(end,r*(1.47+jitter(.22)),family,light);
      crown(twig,r*(.94+jitter(.19)),family,light+jitter(.36));
    }
    crown(trunk[7],1.65*r,family,2.37);
    // Low sprays along the exposed roots. Keep open ground near puzzle sites.
    for (let j=0;j<4;j++) {
      const a = a0 + j*1.9;
      const xx=x+cos(a)*r*1.61,zz=z+sin(a)*r*1.61;
      const ground=onGround(xx,zz);
      if (ground === null || abs(ground-y) > 1 || islands.some(i=>(i.x-xx)**2+(i.z-zz)**2<4)) continue;
      const span = (.34+random()*.48)*min(1.2,r);
      crown(v(xx,ground+span*.34,zz), span, 3, 1.30, true);
    }
  }

  if (barkIndex.length) {
    const trunks = mesh(group, bark,barkIndex,new T.MeshLambertMaterial({vertexColors:true}), 'Orchard • boughs');
    trunks.geometry.computeVertexNormals();
    trunks.castShadow = trunks.receiveShadow = true;
    const canopy = new T.MeshBasicMaterial({map:foliage, vertexColors:true, alphaTest:.43, side:T.DoubleSide});
    canopy.onBeforeCompile = shader => {
      shader.uniforms.gardenTime = wind;
      shader.vertexShader = 'uniform float gardenTime; attribute float sway;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
        vec3 transformed = position;
        float wave = gardenTime*1.79 - position.x*.74 - position.z*.26;
        transformed.x += sway * (.094*sin(wave) + .035*sin(wave*2.05+position.y*1.4));
        transformed.y += sway * .041*sin(wave*1.63+position.z*1.35);
      `);
    };
    const crownMesh = mesh(group,leaves,leafIndex,canopy,'Orchard • leaves');
    crownMesh.castShadow = true;
    const shade = new T.MeshBasicMaterial({color:0x153832, transparent:true, depthWrite:false,opacity:.65,polygonOffset:true,polygonOffsetFactor:-1});
    shade.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec2 contactUV;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncontactUV=uv;');
      shader.fragmentShader = 'varying vec2 contactUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>', `
        diffuseColor.a *= 1.-smoothstep(.05,.46,distance(contactUV,vec2(.5)));
        #include <opaque_fragment>
      `);
    };
    mesh(group,rootAO,rootIndex,shade,'Orchard • root shadows');
  }

  // Each stand is one draw. Blades compress in the courier's wake, and shrink
  // at the outer visibility boundary before we stop drawing the whole stand.
  const fieldMaterial = new T.MeshLambertMaterial({map:grass,vertexColors:true,alphaTest:.40});
  fieldMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{gardenTime:wind,traveller,fieldRange:range});
    shader.vertexShader = `
      uniform float gardenTime;
      uniform float fieldRange;
      uniform vec3 traveller;
      attribute vec2 blade;
    `+shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 away = position - traveller;
      float d = length(away);
      float trample = 1. - smoothstep(.16,1.04,d);
      float growth = 1. - smoothstep(fieldRange*.64,fieldRange,d);
      vec3 right = normalize(vec3(viewMatrix[0][0],.00001,viewMatrix[2][0]));
      float drift = gardenTime * 2.13 - position.x*.96 - position.z*.6;
      float gust = sin(drift + .42*sin(drift*1.7 + position.z));
      float flutter = sin(.91*gardenTime + position.z*3.5 + position.x*1.3);
      vec3 transformed = position + right * (growth * blade.x);
      transformed.y += blade.y * growth * (1. - .61*trample - .10*gust*gust);
      transformed.xz += blade.y*growth*(vec2(.14+.215*gust+.06*flutter,.1*flutter)+1.31*away.xz*trample);
      vColor *= 1.0 + .11 * gust * smoothstep(.04,.45,blade.y);
    `);
  };
  const cells = new Map();
  const stands = [];
  const fieldSeed = random() * tau;
  for (const island of islands) {
    const {x:cx,z:cz,r} = island;
    const edge = r - .32;
    const count = Math.ceil(Math.PI*edge*edge*5.7);
    const shadeTrees = orchard.filter(t => (t.x-cx)**2+(t.z-cz)**2 < (r+5)**2);
    for(let i=0; i<count; i++) {
      const a = random()*tau, radial = edge*sqrt(random());
      if (radial < 2.07) continue;
      const x = cx + radial*sin(a), z = cz + radial*cos(a);
      const y = onGround(x,z);
      if (y === null) continue;
      const band = sin(.57*x+.33*z+fieldSeed)+.62*sin(1.37*z-.43*x)+.29*sin(1.71*x+.81*z);
      const vigour = clamp(.52+.33*band+jitter(.13));
      if (random()>.66+.41*vigour) continue;
      const patch = sin(1.17*x + .63*sin(z*1.7))+cos(1.02*z+sin(x*.49))+sin(.45*x+.58*z);
      const flowering = random() < .016 + .56*clamp((patch-.70)*.8);
      const scale = .62 + .62*vigour;
      let w=(.76+jitter(.23))*scale, h=(.365+jitter(.105))*scale;
      let tile = floor(random()*8);
      if (flowering) {
        const variety = sin(.43*x+1.52*z)+cos(.57*z+.25*x);
        const blue = sin(x*.22+z*.41)>-.06;
        const tall = variety>1.06;
        tile = tall ? (blue ? 12 : 13) : (blue ? 10 : 9);
        if (random() < .41) tile = random()<.73 ? 8 : (blue ? 14 : 11);
        w=.55+jitter(.13);
        h=(tile>=12 ? .72 : .51)+jitter(.14);
      } else if (patch < -1.83 && random()<.28) {
        tile=15; w=.53; h=.55+random()*.24;
      }
      const fade = clamp((radial-1.83)*1.18);
      h *= fade;
      let ambient=1;
      for (const t of shadeTrees) {
        const q = ((t.x-x)**2+(t.z-z)**2)/(t.s*t.s);
        if (q<10) ambient=min(ambient,.65 + .035*q);
      }
      const tint=(.93+jitter(.11))*ambient;
      const u=tint*(1+.12*sin(.62*x+.32*z)), g=tint, b=tint*(1.11+.28*sin(.81*z+.4*x));
      const key = floor(x/16)+','+floor(z/16);
      let cell = cells.get(key);
      if (!cell) {
        cell = {data:{position:[],color:[],normal:[],uv:[],blade:[]}, index:[]};
        cells.set(key,cell);
      }
      const {position,color,normal,uv,blade} = cell.data;
      const n=position.length/3;
      for(let j=0; j<4; j++) {
        position.push(x,y-.054,z);
        normal.push(0,1,0);
        color.push(u, g, b);
      }
      blade.push(-w*.5,0,w*.5,0,w*.5,h,-w*.5,h);
      addQuad(cell.index,n);
      cardUV(uv,tile,random()<.5);
    }
  }
  for(const cell of cells.values()) {
    const obj = mesh(group, cell.data, cell.index, fieldMaterial, 'Meadow • wildflowers');
    obj.geometry.boundingSphere.radius+=1.4;
    obj.receiveShadow=true;
    stands.push(obj);
  }
  cells.clear();

  // A restrained drift of individual petals, with a second tumbling motion.
  const petals={position:[], color:[], blade:[], sway:[]}, petalIndex=[];
  for (const {x,y,z,s,family} of orchard) {
    for(let i=0;i<(family===1 ? 27 : 12);i++) {
      const n = petals.position.length/3;
      const xx=x+jitter(3.65*s), zz=z+jitter(3.5*s);
      const phase=random()*11.3, scale=(.03+random()*.029)*s;
      const pigment=family===1 ? (random()<.47?0xffadc6:0xffd7d5) : family===2 ? 0xffcf51 : 0xcfea60;
      const rgb=new T.Color(pigment);
      for(let j=0;j<4;j++) {
        petals.position.push(xx,y+.29,zz);
        petals.color.push(rgb.r,rgb.g,rgb.b);
        petals.sway.push(phase);
      }
      petals.blade.push(-scale,0,0,-.53*scale,scale,0,0,.63*scale);
      addQuad(petalIndex,n);
    }
  }
  let fall;
  if(petalIndex.length) {
    const litter = new T.MeshBasicMaterial({side:T.DoubleSide, vertexColors:true});
    litter.onBeforeCompile = shader => {
      shader.uniforms.gardenTime = wind;
      shader.vertexShader = 'uniform float gardenTime; attribute vec2 blade; attribute float sway;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        float progress = fract(sway + gardenTime*(.087+.004*sway));
        float a = sway*3.47 + gardenTime*2.51;
        float scale = smoothstep(0.,.14,progress) * (1.-smoothstep(.8,1.,progress));
        vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*blade*scale;
        vec3 transformed = position + vec3(3.7*progress-.8+.43*sin(a*.61), 5.94*(1.-progress)+.17*sin(a), .58*cos(sway + a*.73));
        transformed += vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0])*q.x;
        transformed += vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1])*q.y*(.6+.4*sin(1.7*a));
      `);
    };
    fall=mesh(group,petals,petalIndex,litter,'Orchard • petals');
    fall.geometry.boundingSphere.radius+=8.5;
  }
  return function update(time, playerPosition, lowQuality = false) {
    wind.value=time;
    traveller.value.copy(playerPosition);
    range.value=lowQuality ? 16 : 30;
    for(const obj of stands) {
      const sphere = obj.geometry.boundingSphere;
      obj.visible = sphere.center.distanceToSquared(playerPosition) < (sphere.radius+range.value)**2;
      const total = obj.geometry.index.count;
      obj.geometry.setDrawRange(0, lowQuality ? floor(total*.60/6)*6 : total);
    }
    if (fall) fall.visible = !lowQuality;
  };
}
