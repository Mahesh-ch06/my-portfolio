import { createContext, useContext, useState, type ReactNode } from 'react'

// Example Monday in minutes from midnight, independent of the viewer's time zone.
const times = [590, 625, 655, 690]
export const electives = ['Robotics', 'Data science']
const lessons = [
  { start: 600, end: 650, name: electives[0], room: 'Lab A' },
  { start: 600, end: 650, name: electives[1], room: 'Lab B' },
  { start: 660, end: 710, name: 'Networks', room: 'C12' },
  { start: 720, end: 770, name: 'Databases', room: 'C08' },
]

export function time(minutes: number) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0')
}

export function monday(elective: number, step: number) {
  const timetable = lessons.filter(({ name }) => !electives.includes(name) || name === electives[elective])
  const now = times[step]
  const next = timetable.find(lesson => lesson.start > now)
  const current = timetable.find(lesson => lesson.start <= now && now < lesson.end)
  return { now, next, current, timetable }
}

type ScheduleState = {
  elective: number
  setElective: (index: number) => void
  step: number
  setStep: (step: number) => void
}

const ScheduleContext = createContext<ScheduleState | null>(null)
export function ScheduleProvider({children}: {children: ReactNode}) {
  const [elective, setElective] = useState(0)
  const [step, setStep] = useState(0)
  return <ScheduleContext.Provider value={{elective, setElective, step, setStep}}>{children}</ScheduleContext.Provider>
}

export function useSchedule() {
  const state = useContext(ScheduleContext)
  if (!state) throw new Error('Missing ScheduleProvider')
  return state
}
