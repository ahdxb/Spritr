/** Frozen control values for each preset. Pixel Perfect is the initial preset. */
export const displayDefaults = Object.freeze({
  pixelPerfect: Object.freeze({}),
  arcadeCRT: Object.freeze({ scanlines: 0.55, glow: 0.6, saturation: 0.6 }),
  rgbMonitor: Object.freeze({ scanlines: 0.35, sharpness: 0.8 }),
  greenPhosphor: Object.freeze({ glow: 0.65, brightness: 0.55 }),
  retroHandheld: Object.freeze({ grid: 0.55, contrast: 0.6 }),
  colorHandheld: Object.freeze({ grid: 0.4, contrast: 0.65 }),
})

type Defaults = typeof displayDefaults
const presetId = {
  pixelPerfect: 0, arcadeCRT: 1, rgbMonitor: 2, greenPhosphor: 3, retroHandheld: 4, colorHandheld: 5,
} satisfies Record<keyof Defaults, number>
type Controls = { [P in keyof Defaults]: keyof Defaults[P] }[keyof Defaults]
const controls = new Set(Object.values(displayDefaults).flatMap(Object.keys))
/** Presentation preset with optional controls from 0 to 1 specific to that style. */
export type Display = {
  [P in keyof Defaults]: { preset: P } &
    { [K in keyof Defaults[P]]?: number | undefined } &
    { [K in Exclude<Controls, keyof Defaults[P]>]?: undefined }
}[keyof Defaults]

export function displayUniforms(display: Display) {
  const options = { ...display }
  const preset = options.preset
  if (typeof preset !== 'string' || !Object.hasOwn(displayDefaults, preset)) throw RangeError('Unknown display preset.')
  const defaults = displayDefaults[preset]
  for (const [key, value] of Object.entries(options)) {
    if (key === 'preset' || (value === undefined && controls.has(key))) continue
    if (!Object.hasOwn(defaults, key)) throw RangeError('Unsupported display setting: ' + key)
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1)
      throw RangeError(key + ' must be a number from 0 to 1.')
  }
  const data = new Float32Array(4)
  data[0] = presetId[preset]
  switch (options.preset) {
    case 'arcadeCRT': {
      const { scanlines, glow, saturation } = displayDefaults.arcadeCRT
      data.set([options.scanlines ?? scanlines, options.glow ?? glow, options.saturation ?? saturation], 1)
      break
    }
    case 'rgbMonitor': {
      const { scanlines, sharpness } = displayDefaults.rgbMonitor
      data.set([options.scanlines ?? scanlines, options.sharpness ?? sharpness], 1)
      break
    }
    case 'greenPhosphor': {
      const { glow, brightness } = displayDefaults.greenPhosphor
      data.set([options.glow ?? glow, options.brightness ?? brightness], 1)
      break
    }
    case 'retroHandheld':
    case 'colorHandheld': {
      const { grid, contrast } = displayDefaults[options.preset]
      data.set([options.grid ?? grid, options.contrast ?? contrast], 1)
    }
  }
  return data
}

// Coordinates are in virtual pixels. Clamp neighbour reads at the image edge.
// Derive the physical pixel spacing before branching, including on 1× displays.
export const displayShader = `
@group(0) @binding(2) var<uniform> style: vec4f;

fn luma(c: vec3f) -> f32 {
  return dot(c, vec3f(0.2126, 0.7152, 0.0722));
}

fn bloom(pos: vec2f) -> vec3f {
  var light = vec3f(0);
  let edge = vec2i(textureDimensions(pixels)) - 1;
  for (var y = -1; y <= 1; y++) {
    for (var x = -1; x <= 1; x++) {
      let q = vec2i(pos) + vec2i(x,y);
      let d = vec2f(q) + 0.5 - pos;
      let c = resolvePixel(clamp(q, vec2i(0), edge)).rgb;
      light += c * smoothstep(0.28, 0.88, luma(c)) * exp2(-1.6 * dot(d,d));
    }
  }
  return light * 0.32;
}

@fragment fn fragment(input: Vertex) -> @location(0) vec4f {
  let pos = input.uv * vec2f(textureDimensions(pixels));
  let spacing = dpdx(pos.x);
  let original = resolvePixel(vec2i(pos));
  if (style.x == ${presetId.pixelPerfect}.0) { return original; }
  let c = original.rgb;
  let lum = luma(c);
  // A one-device-pixel seam at the end of each cell. Skip patterns at 1×.
  let seam = select(vec2f(0), step(vec2f(1.0 - spacing), fract(pos)), spacing < 0.75);
  var rgb: vec3f;
  if (style.x == ${presetId.arcadeCRT}.0) {
    let vivid = mix(vec3f(lum), c, 1.0 + style.w * 0.65);
    // Limit added light in bright areas to preserve detail on pale sprites.
    rgb = (vivid + bloom(pos) * style.z * (1.0 - c)) * (1.0 - seam.y * style.y * 0.75);
  } else if (style.x == ${presetId.rgbMonitor}.0) {
    let edge = vec2i(textureDimensions(pixels)) - 1;
    let left = resolvePixel(max(vec2i(pos) - vec2i(1,0), vec2i(0))).rgb;
    let right = resolvePixel(min(vec2i(pos) + vec2i(1,0), edge)).rgb;
    let detail = c - (left + right) * 0.5;
    rgb = (c + detail * (style.z - 0.5) * 0.5) * (1.0 - seam.y * style.y * 0.45);
  } else if (style.x == ${presetId.greenPhosphor}.0) {
    let light = lum + luma(bloom(pos)) * style.y * (1.0 - lum);
    let energy = light * (0.68 + style.z * 0.58);
    rgb = vec3f(0.19,1,0.36) * energy * (1.0 - seam.y * 0.14);
  } else if (style.x == ${presetId.retroHandheld}.0) {
    let tone = clamp((lum - 0.5) * (0.7 + style.z * 0.55) + 0.5, 0.0, 1.0);
    rgb = mix(vec3f(0.10,0.19,0.14), vec3f(0.86,0.91,0.55), tone);
    rgb *= 1.0 - max(seam.x,seam.y) * style.y * 0.55;
  } else {
    // Reflective colour LCD. Keep the original cell edges and mix a little
    // light between colour channels, with warm whites and blue-grey shadows.
    let lcd = vec3f(dot(c, vec3f(0.82,0.12,0.06)),
                    dot(c, vec3f(0.09,0.82,0.09)),
                    dot(c, vec3f(0.06,0.17,0.77)));
    let tone = clamp((lcd - 0.5) * (0.7 + style.z * 0.48) + 0.5, vec3f(0), vec3f(1));
    rgb = mix(vec3f(0.12,0.15,0.18), vec3f(0.98,0.97,0.86), tone);
    rgb *= 1.0 - max(seam.x * 0.75,seam.y) * style.y * 0.48;
  }
  return vec4f(rgb,1);
}
`
