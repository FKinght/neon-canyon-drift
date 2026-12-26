// Read the visible canvas via the compositor. A readback after a WebGL swap
// may be black when preserveDrawingBuffer is false. Exclude all HTML overlays.
export async function pixels(page) {
  await page.clock.fastForward(100)
  const clip = await page.locator('#race').boundingBox()
  const png = await page.screenshot({clip, style: '#ui {visibility: hidden !important}', timeout:30000})
  return page.evaluate(async src => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + src
    await image.decode()
    const buffer = document.createElement('canvas')
    buffer.width = 160
    buffer.height = 90
    const g = buffer.getContext('2d')
    g.drawImage(image, 0, 0, 160, 90)
    const data = g.getImageData(0, 0, 160, 90).data
    const gray = []
    for (let i = 0; i < data.length; i += 4) {
      gray.push(Math.round(data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722))
    }
    return gray
  }, png.toString('base64'))
}

export function stats(a) {
  const hist = new Array(256).fill(0)
  let sum = 0, squares = 0, bright = 0
  for (const v of a) {
    hist[v]++
    sum += v
    squares += v * v
    if (v > 12) bright++
  }
  const mean = sum / a.length
  const entropy = -hist.reduce((acc, n) => {
    const p = n / a.length
    return acc + (p ? p * Math.log2(p) : 0)
  }, 0)
  return { mean, variance: squares / a.length - mean * mean, entropy, nonblack: bright / a.length }
}

export function changed(a, b) {
  return a.filter((v, i) => Math.abs(v - b[i]) >= 8).length / a.length
}
