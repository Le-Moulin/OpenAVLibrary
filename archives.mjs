// Preserve the requested PDF page. Only link captures of the same original document.
export function snapshot(original, index) {
  const url = new URL(original)
  const fragment = url.hash
  url.hash = ''
  const entry = index[url.href]
  if (!entry || !/^\d{4}-\d{2}-\d{2}$/.test(entry.captured)) return
  const match = /^https:\/\/web\.archive\.org\/web\/(\d{14})\/(https:\/\/.+)$/.exec(entry.archive)
  if (!match || match[1].slice(0,8)!==entry.captured.replaceAll('-','')) return
  try {
    if (decodeURI(match[2])!==decodeURI(url.href)) return
    return {href:entry.archive + fragment, date:entry.captured}
  } catch { return }
}
