import { displayShader } from './display'
import type { Resolution, fit } from './viewport'

const shader = `
struct Vertex {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
}

@vertex fn vertex(@builtin(vertex_index) i: u32) -> Vertex {
  // One oversized triangle covers the viewport. Texture origin is top left.
  let uv = vec2f(f32((i << 1u) & 2u), f32(i & 2u));
  return Vertex(vec4f(uv * vec2f(2, -2) + vec2f(-1, 1), 0, 1), uv);
}

@group(0) @binding(0) var pixels: texture_2d<u32>;
@group(0) @binding(1) var colors: texture_2d<f32>;

fn resolvePixel(p: vec2i) -> vec4f {
  let index = textureLoad(pixels, p, 0).r;
  if (index >= 0x1000000u) {
    let rgb = vec3u(index >> 16u, index >> 8u, index) & vec3u(255u);
    return vec4f(vec3f(rgb) / 255.0, 1.0);
  }
  return textureLoad(colors, vec2u(index & 255u, index >> 8u), 0);
}
${displayShader}
`

export async function createRenderer(canvas: HTMLCanvasElement, size: Resolution, palette: number[]) {
  if (!window.isSecureContext) throw Error('WebGPU requires HTTPS or localhost.')
  if (!navigator.gpu) throw Error('WebGPU is unavailable. Try Safari 26+ or current Chrome.')
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) throw Error('WebGPU could not find a compatible graphics adapter.')
  const context = canvas.getContext('webgpu')
  if (!context) throw Error('Cannot create a WebGPU context. Use a fresh canvas.')
  const device = await adapter.requestDevice().catch(() => {
    throw Error('WebGPU could not start the graphics device. Try restarting the browser.')
  })

  const { virtualWidth, virtualHeight } = size
  const limit = device.limits.maxTextureDimension2D
  try {
    if (Math.max(virtualWidth, virtualHeight) > limit) throw Error('WebGPU dimension exceeds ' + limit + ' pixels.')
    const format = navigator.gpu.getPreferredCanvasFormat()
    const module = device.createShaderModule({ code: shader })
    const pipeline = await device.createRenderPipelineAsync({
      layout: 'auto',
      vertex: { module, entryPoint: 'vertex' },
      fragment: { module, entryPoint: 'fragment', targets: [{ format }] },
    })
    device.pushErrorScope('out-of-memory')
    // WebGPU initializes this buffer to zero (Pixel Perfect).
    const style = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST })
    const texture = device.createTexture({
      size: [virtualWidth, virtualHeight],
      format: 'r32uint',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    })
    const width = Math.min(256, palette.length)
    const height = palette.length / width
    const colors = device.createTexture({
      size: [width, height],
      format: 'rgba8unorm',
      usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
    })
    if (await device.popErrorScope()) throw Error('Insufficient GPU memory for the virtual resolution.')
    const bytes = new Uint8Array(palette.length * 4)
    palette.forEach((rgb, i) => bytes.set([rgb >> 16, rgb >> 8, rgb, 255], i * 4))
    device.queue.writeTexture({ texture: colors }, bytes, { bytesPerRow: width * 4 }, [width, height])
    const group = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: texture.createView() },
        { binding: 1, resource: colors.createView() },
        { binding: 2, resource: { buffer: style } },
      ],
    })
    context.configure({ device, format, alphaMode: 'opaque' })

    return {
      limit,
      setDisplay(data: Float32Array<ArrayBuffer>) {
        device.queue.writeBuffer(style, 0, data)
      },
      upload(data: Uint32Array<ArrayBuffer>) {
        if (data.length !== virtualWidth * virtualHeight) throw RangeError('Expected one index per virtual pixel.')
        device.queue.writeTexture({ texture }, data, { bytesPerRow: virtualWidth * 4 }, [virtualWidth, virtualHeight])
      },
      draw({ width, height, scale, x, y, tooLarge }: ReturnType<typeof fit>) {
        // Clear the backing store without allocating an unsupported texture.
        // The virtual image remains available when the canvas fits again.
        if (tooLarge) {
          width = 0
          height = 0
        }
        if (canvas.width !== width) canvas.width = width
        if (canvas.height !== height) canvas.height = height
        if (!width || !height) return
        const encoder = device.createCommandEncoder()
        const pass = encoder.beginRenderPass({
          colorAttachments: [{
            view: context.getCurrentTexture().createView(),
            loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1],
          }],
        })
        if (scale) {
          pass.setViewport(x, y, virtualWidth * scale, virtualHeight * scale, 0, 1)
          pass.setPipeline(pipeline)
          pass.setBindGroup(0, group)
          pass.draw(3)
        }
        pass.end()
        device.queue.submit([encoder.finish()])
      },
      destroy() {
        style.destroy()
        texture.destroy()
        colors.destroy()
        context.unconfigure()
        device.destroy()
      },
    }
  } catch (error) {
    device.destroy()
    throw error
  }
}
