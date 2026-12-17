export async function fetchAsset(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw Error(`Cannot load ${url} (HTTP ${response.status})`)
  return response
}

export async function decode(url: string) {
  const response = await fetchAsset(url)
  const bitmap = await createImageBitmap(await response.blob()).catch(() => {    throw Error('Cannot decode ' + url)  })
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const context = canvas.getContext('2d')
    if (!context) throw Error('Cannot decode ' + url)
    context.drawImage(bitmap, 0, 0)
    return context.getImageData(0, 0, bitmap.width, bitmap.height)
  } finally {
    bitmap.close()
  }
}
