const MONTHS = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC']

export function formatDateRange(start: string, end: string): string {
  const s = new Date(start)
  const e = new Date(end)
  const sMonth = MONTHS[s.getMonth()]
  const eMonth = MONTHS[e.getMonth()]
  const sDay = s.getDate()
  const eDay = e.getDate()
  const nights = nightsBetween(start, end)

  if (sMonth === eMonth) {
    return `${sMonth} ${sDay} — ${eDay}  ·  ${nights} NIGHTS`
  }
  return `${sMonth} ${sDay} — ${eMonth} ${eDay}  ·  ${nights} NIGHTS`
}

export function nightsBetween(start: string, end: string): number {
  const s = new Date(start)
  const e = new Date(end)
  return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24))
}
