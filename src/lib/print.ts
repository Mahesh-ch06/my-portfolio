/** Prints the one-page brief (the #brief sheet shared by all routes) instead of the whole page. */
export function printBrief() {
  const root = document.documentElement
  if (!document.getElementById('brief')) return
  root.classList.add('print-brief')
  const done = () => {
    root.classList.remove('print-brief')
    window.removeEventListener('afterprint', done)
  }
  window.addEventListener('afterprint', done)
  window.print()
}
