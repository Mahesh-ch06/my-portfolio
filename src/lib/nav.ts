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
