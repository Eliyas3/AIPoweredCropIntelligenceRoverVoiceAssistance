import { FRAGMENT, VERTEX } from './shader.js'

// Where a picture lies when it covers the whole screen. at: 0 to 1, which part stays when it does not fit.
export function cover(picture, width, height, at = [0.5, 0.5]) {
  const fit = Math.max(width / picture.width, height / picture.height), w = picture.width * fit, h = picture.height * fit
  return [(width - w) * at[0], (height - h) * at[1], w, h]
}

// Gives back null when this browser cannot draw it. Then the simple glass stays.
export function createEngine(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  gl.getExtension('EXT_shader_texture_lod')
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'a')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const places = {}, find = (name) => (places[name] ??= gl.getUniformLocation(program, name))
  const textures = new Map(), still = new ImageData(1, 1) // black: nothing moves
  function use(slot, picture) {
    gl.activeTexture(gl.TEXTURE0 + slot)
    if (textures.has(picture)) return gl.bindTexture(gl.TEXTURE_2D, textures.get(picture))
    const texture = gl.createTexture()
    textures.set(picture, texture)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    for (const size of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, size, gl.LINEAR)
  }

  return {
    // Until its last point is there, so this is the time that the graphics chip really needs.
    finish() { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)) },
    draw({ width, height, dpr, a, b, inner = 0, look = [0, 0], fog = 0, ripple = 0, time = 0, air = 0, part = 1, glasses }) {
      const w = Math.round(width * dpr), h = Math.round(height * dpr)
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      gl.viewport(0, 0, w, h)
      use(0, a.picture)
      use(1, b.picture)
      gl.uniform1i(find('picA'), 0)
      gl.uniform1i(find('picB'), 1)
      gl.uniform4fv(find('mapA'), a.place?.() ?? cover(a.picture, width, height, a.at))
      gl.uniform4fv(find('mapB'), b.place?.() ?? cover(b.picture, width, height, b.at))
      const strength = Math.min(1, air / 3) // the picture begins still
      use(2, a.air?.map ?? still)
      use(3, b.air?.map ?? still)
      gl.uniform1i(find('airA'), 2)
      gl.uniform1i(find('airB'), 3)
      gl.uniform4f(find('windA'), ...(a.air?.wind ?? [0, 0, 0]), a.air ? strength : 0)
      gl.uniform4f(find('windB'), ...(b.air?.wind ?? [0, 0, 0]), b.air ? strength : 0)
      gl.uniform2f(find('size'), width, height)
      gl.uniform2f(find('look'), ...look)
      for (const [name, value] of Object.entries({ dpr, time, air, inner, fog, ripple })) gl.uniform1f(find(name), value)
      for (let i = 0; i < 3; i++) {
        const one = glasses[i]
        gl.uniform4f(find(`more[${i}]`), one ? one.visible ?? 1 : 0, one?.zoom ?? 1, one?.drop ?? 0, one?.water ?? 0)
        if (!one) continue
        gl.uniform4f(find(`box[${i}]`), one.cx, one.cy, one.hw, one.hh)
        gl.uniform4f(find(`form[${i}]`), Math.min(one.r, one.hw, one.hh), one.bevel, one.bend, one.frost)
        gl.uniform4fv(find(`tint[${i}]`), one.tint)
      }
      // Only a strip in the middle, to try how quick this device is.
      if (part < 1) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round(w * (1 - part) / 2), 0, Math.ceil(w * part), h) }
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.disable(gl.SCISSOR_TEST)
    },
    forget(picture) { gl.deleteTexture(textures.get(picture)); textures.delete(picture) },
    end() { gl.getExtension('WEBGL_lose_context')?.loseContext() },
  }
}
