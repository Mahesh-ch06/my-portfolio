import { useSyncExternalStore } from 'react'

// Only create an audio device in response to an explicit gesture. Keep the
// preference across client-side navigation, and start each new visit quietly.
type Sound = 'off' | 'on' | 'unavailable'
let state: Sound = 'off'
let context: AudioContext | undefined
let output: GainNode | undefined
const listeners = new Set<() => void>()

function update(next: Sound) {
  state = next
  listeners.forEach(notify => notify())
}

function subscribe(notify: () => void) {
  listeners.add(notify)
  return () => { listeners.delete(notify) }
}

export function useDemoSound() {
  return useSyncExternalStore(subscribe, () => state, () => 'off' as const)
}

function unavailable() {
  output?.disconnect()
  update('unavailable')
}

export function toggleDemoSound() {
  if (state === 'unavailable') return
  if (state === 'on') {
    output?.disconnect()
    update('off')
    return
  }
  try {
    context ??= new AudioContext()
    output = context.createGain()
    output.gain.value = 0.21
    output.connect(context.destination)
    update('on')
    playFeedback(true)
  } catch {
    unavailable()
  }
}

// A short, damped switch and a softer resonant pop for a completed action.
// Timer-driven steps never call this function.
export function playFeedback(confirm = false) {
  if (!context || !output || state !== 'on') return
  try {
    if (context.state !== 'running') void context.resume().catch(unavailable)
    const start = context.currentTime
    const end = start + (confirm ? 0.19 : 0.055)
    const tap = context.createOscillator()
    const envelope = context.createGain()
    tap.type = confirm ? 'sine' : 'triangle'
    tap.frequency.setValueAtTime(confirm ? 450 : 1120, start)
    tap.frequency.exponentialRampToValueAtTime(confirm ? 760 : 260, start + (confirm ? 0.065 : 0.025))
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(confirm ? 0.6 : 0.46, start + 0.004)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)
    tap.connect(envelope).connect(output)
    tap.start(start)
    tap.stop(end)
  } catch {
    unavailable()
  }
}
