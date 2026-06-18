export const getFilenameFromDisposition = (disposition, fallbackName = "export.xlsx") => {
  if (!disposition || typeof disposition !== "string") {
    return fallbackName
  }

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;\n]+)/i)
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1])
  }

  const plainMatch = disposition.match(/filename="?([^";\n]+)"?/i)
  if (plainMatch?.[1]) {
    return plainMatch[1]
  }

  return fallbackName
}

export const downloadBlobFile = (blobData, fileName) => {
  const url = window.URL.createObjectURL(blobData)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.URL.revokeObjectURL(url)
}
