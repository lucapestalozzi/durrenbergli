'use client'
import { useState } from 'react'
import {
  format, startOfMonth, endOfMonth, eachDayOfInterval,
  isSameMonth, isToday, isBefore, isAfter, isSameDay,
  addMonths, subMonths, startOfWeek, endOfWeek,
  differenceInCalendarDays, parseISO, startOfDay,
} from 'date-fns'
import { de } from 'date-fns/locale'
import { BookedRange } from '@/lib/types'

interface Props {
  bookedRanges: BookedRange[]
  onRangeSelect: (start: Date, end: Date) => void
  selectedStart: Date | null
  selectedEnd: Date | null
}

export default function Kalender({ bookedRanges, onRangeSelect, selectedStart, selectedEnd }: Props) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [startDate, setStartDate] = useState<Date | null>(selectedStart)
  const [endDate, setEndDate] = useState<Date | null>(selectedEnd)
  const [hovering, setHovering] = useState<Date | null>(null)

  const today = startOfDay(new Date())

  const isBooked = (date: Date) =>
    bookedRanges.some(range => {
      const s = parseISO(range.start_date)
      const e = parseISO(range.end_date)
      return !isBefore(date, s) && !isAfter(date, e)
    })

  const hasBookedDayBetween = (from: Date, to: Date) => {
    const [a, b] = isBefore(from, to) ? [from, to] : [to, from]
    return eachDayOfInterval({ start: a, end: b }).some(isBooked)
  }

  const isInRange = (date: Date) => {
    if (!startDate) return false
    const end = endDate || hovering
    if (!end) return false
    const [a, b] = isBefore(startDate, end) ? [startDate, end] : [end, startDate]
    return isAfter(date, a) && isBefore(date, b)
  }

  const handleDayClick = (date: Date) => {
    const d = startOfDay(date)
    if (isBooked(d) || isBefore(d, today)) return

    if (!startDate || (startDate && endDate)) {
      setStartDate(d)
      setEndDate(null)
      return
    }

    if (isSameDay(d, startDate)) return

    const [from, to] = isBefore(startDate, d) ? [startDate, d] : [d, startDate]

    if (hasBookedDayBetween(from, to)) return

    setEndDate(to)
    if (from !== startDate) setStartDate(from)
    onRangeSelect(from, to)
  }

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 }),
  })

  const getDayStyle = (date: Date) => {
    const isPast = isBefore(startOfDay(date), today)
    const booked = isBooked(date)
    const isStart = startDate && isSameDay(date, startDate)
    const isEnd = endDate && isSameDay(date, endDate)
    const inRange = isInRange(date)
    const isCurrentDay = isToday(date)

    if (isPast || booked) return 'text-gray-300 cursor-not-allowed'
    if (isStart || isEnd) return 'bg-green-700 text-white font-bold rounded-full cursor-pointer'
    if (inRange) return 'bg-green-100 text-green-900 cursor-pointer'
    if (isCurrentDay) return 'border border-green-700 text-green-700 rounded-full cursor-pointer hover:bg-green-50'
    return 'text-gray-700 cursor-pointer hover:bg-green-50 rounded-full'
  }

  const nights = startDate && endDate
    ? differenceInCalendarDays(endDate, startDate)
    : null

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 select-none">
      <div className="flex items-center justify-between mb-5">
        <button
          onClick={() => setCurrentMonth(m => subMonths(m, 1))}
          className="w-9 h-9 flex items-center justify-center text-xl text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
        >
          ‹
        </button>
        <h2 className="text-base font-semibold text-gray-800 capitalize">
          {format(currentMonth, 'MMMM yyyy', { locale: de })}
        </h2>
        <button
          onClick={() => setCurrentMonth(m => addMonths(m, 1))}
          className="w-9 h-9 flex items-center justify-center text-xl text-gray-500 hover:bg-gray-100 rounded-full transition-colors"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(d => (
          <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map(day => (
          <div
            key={day.toISOString()}
            className={`flex items-center justify-center h-9 text-sm transition-colors ${
              !isSameMonth(day, currentMonth) ? 'opacity-0 pointer-events-none' : ''
            } ${getDayStyle(day)}`}
            onClick={() => handleDayClick(day)}
            onMouseEnter={() => { if (startDate && !endDate) setHovering(day) }}
            onMouseLeave={() => setHovering(null)}
          >
            {format(day, 'd')}
          </div>
        ))}
      </div>

      <div className="flex gap-5 mt-4 text-xs text-gray-400">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-gray-200 inline-block" />
          Belegt
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-green-700 inline-block" />
          Ausgewählt
        </span>
      </div>

      {startDate && (
        <p className="mt-3 text-sm text-gray-600 font-medium">
          {nights
            ? `${format(startDate, 'dd.MM.yyyy')} – ${format(endDate!, 'dd.MM.yyyy')}  (${nights} Nacht${nights !== 1 ? 'e' : ''})`
            : `Anreise: ${format(startDate, 'dd.MM.yyyy')} – Bitte Abreisedatum wählen`}
        </p>
      )}
    </div>
  )
}
