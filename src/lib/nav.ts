export const navigation = [
  { label: 'Work', path: '/#work' },
  { label: 'Brief', path: '/#brief' },
  { label: 'Journey', path: '/#journey' },
  { label: 'Evidence', path: '/#evidence' },
  { label: 'Contact', path: '/#contact' },
]

export function openPalette() {
  window.dispatchEvent(new Event('palette:open'))
}

/** Opens the in-page résumé viewer (components/ResumeViewer.tsx). */
export function openResume() {
  window.dispatchEvent(new Event('resume:open'))
}

/** Starts loading the résumé images before the viewer opens (on hover or focus). */
export function warmResume() {
  window.dispatchEvent(new Event('resume:warm'))
}
