export function frameQrPreview(image) {
  const size = 128
  const sample = document.createElement('canvas')
  sample.width = sample.height = size
  const context = sample.getContext('2d', { willReadFrequently: true })
  try {
    context.drawImage(image, 0, 0, size, size)
    const { data } = context.getImageData(0, 0, size, size)
    let left = size, right = 0, top = size, bottom = 0
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const offset = (y * size + x) * 4
        if (data[offset + 3] < 32 || Math.min(data[offset], data[offset + 1], data[offset + 2]) >= 225) continue
        left = Math.min(left, x)
        right = Math.max(right, x)
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
    }
    const artworkSize = Math.max(right - left + 1, bottom - top + 1)
    if (artworkSize <= 0) return null

    const framed = document.createElement('canvas')
    framed.width = framed.height = 640
    const scale = Math.min(1.25, size * .92 / artworkSize)
    const side = framed.width * scale
    const inset = (framed.width - side) / 2
    const output = framed.getContext('2d')
    output.fillStyle = '#fff'
    output.fillRect(0, 0, framed.width, framed.height)
    output.drawImage(image, inset, inset, side, side)
    return framed
  } catch {
    return null
  }
}
