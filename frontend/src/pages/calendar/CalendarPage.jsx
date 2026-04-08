import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, Calendar as CalendarIcon,
  AlertCircle, Clock, List, LayoutGrid, ArrowRight
} from 'lucide-react'
import { correspondenceService } from '../../services'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import {
  startOfMonth, endOfMonth, eachDayOfInterval, isSameDay,
  isSameMonth, addMonths, subMonths, format, startOfWeek, endOfWeek,
  isToday, parseISO, isBefore, startOfDay
} from 'date-fns'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/* ── Event chip inside a grid cell ── */
function EventChip({ event, onClick }) {
  const isDue = event.event_type === 'due_date'
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(event) }}
      title={event.subject}
      className="w-full text-left px-1.5 py-[3px] rounded-[5px] truncate text-[10.5px] font-[500] leading-tight transition-opacity hover:opacity-80"
      style={{
        background: isDue ? 'var(--accent-red-bg)' : 'var(--accent-indigo-bg)',
        color: isDue ? 'var(--accent-red)' : 'var(--accent-indigo)',
        borderLeft: `2px solid ${isDue ? 'var(--accent-red)' : 'var(--accent-indigo)'}`,
      }}
    >
      {event.subject}
    </button>
  )
}

/* ── Event row in list / sidebar ── */
function EventRow({ event, onClick, showDate = false }) {
  const isDue = event.event_type === 'due_date'
  const isPast = isBefore(parseISO(event.date), startOfDay(new Date()))
  return (
    <button
      onClick={() => onClick(event)}
      className="w-full text-left flex items-start gap-3 px-4 py-3 transition-colors hover:opacity-80"
      style={{ borderBottom: '0.5px solid var(--border-subtle)' }}
    >
      {/* Colored type indicator */}
      <div className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-[7px] flex items-center justify-center"
        style={{ background: isDue ? 'var(--accent-red-bg)' : 'var(--accent-indigo-bg)' }}>
        {isDue
          ? <AlertCircle size={12} style={{ color: 'var(--accent-red)' }} />
          : <Clock size={12} style={{ color: 'var(--accent-indigo)' }} />}
      </div>

      <div className="min-w-0 flex-1">
        {showDate && (
          <p className="text-[11px] font-[600] uppercase tracking-widest mb-0.5"
            style={{ color: isDue ? 'var(--accent-red)' : 'var(--accent-indigo)' }}>
            {format(parseISO(event.date), 'EEE, d MMM')}
          </p>
        )}
        <p className="text-[13px] font-[500] truncate"
          style={{ color: isPast ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
          {event.subject}
        </p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          <span className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>{event.correspondence_id}</span>
          <span style={{ color: 'var(--border-default)' }}>·</span>
          <span className="text-[11px] font-[500]"
            style={{ color: isDue ? 'var(--accent-red)' : 'var(--accent-indigo)' }}>
            {isDue ? 'Due date' : 'Meeting'}
          </span>
          <Badge value={event.priority} dot />
        </div>
      </div>
      <ArrowRight size={13} className="mt-1 flex-shrink-0" style={{ color: 'var(--text-tertiary)' }} />
    </button>
  )
}

export default function CalendarPage() {
  const navigate = useNavigate()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selected, setSelected] = useState(null)
  const [view, setView] = useState('month') // 'month' | 'list'

  const first = startOfMonth(currentMonth)
  const last = endOfMonth(currentMonth)

  const { data: events = [], isLoading } = useQuery({
    queryKey: ['calendar', format(first, 'yyyy-MM')],
    queryFn: () => correspondenceService.calendar({
      start_date: format(first, 'yyyy-MM-dd'),
      end_date: format(last, 'yyyy-MM-dd'),
    }),
    select: d => d || [],
  })

  const calStart = startOfWeek(first, { weekStartsOn: 0 })
  const calEnd = endOfWeek(last, { weekStartsOn: 0 })
  const days = eachDayOfInterval({ start: calStart, end: calEnd })

  const eventsOnDay = (day) => events.filter(e => isSameDay(parseISO(e.date), day))
  const selectedEvents = selected ? eventsOnDay(selected) : []

  /* All events sorted chronologically for sidebar / list view */
  const upcomingEvents = useMemo(() =>
    [...events].sort((a, b) => new Date(a.date) - new Date(b.date)),
    [events]
  )

  /* Grouped by date for list view */
  const groupedEvents = useMemo(() => {
    const groups = {}
    upcomingEvents.forEach(ev => {
      if (!groups[ev.date]) groups[ev.date] = []
      groups[ev.date].push(ev)
    })
    return Object.entries(groups).sort(([a], [b]) => new Date(a) - new Date(b))
  }, [upcomingEvents])

  const dueCount = events.filter(e => e.event_type === 'due_date').length
  const meetingCount = events.filter(e => e.event_type === 'meeting').length

  const goToday = () => {
    setCurrentMonth(new Date())
    setSelected(new Date())
  }

  return (
    <div className="space-y-5 animate-fade-in">

      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Calendar
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Due dates &amp; meeting notices
            {events.length > 0 && (
              <span style={{ color: 'var(--text-tertiary)' }}>
                {' '}· {events.length} event{events.length !== 1 ? 's' : ''} in {format(currentMonth, 'MMMM')}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Month/List view toggle */}
          <div className="flex items-center lux-card rounded-[10px] p-[3px] gap-[2px]" style={{ boxShadow: 'none' }}>
            <button
              onClick={() => setView('month')}
              className="lux-btn lux-btn-sm px-2.5"
              style={{
                background: view === 'month' ? 'var(--accent-blue)' : 'transparent',
                color: view === 'month' ? '#fff' : 'var(--text-secondary)',
                boxShadow: view === 'month' ? '0 1px 6px rgba(0,111,230,0.25)' : 'none',
              }}
              title="Month view"
            >
              <LayoutGrid size={14} />
            </button>
            <button
              onClick={() => setView('list')}
              className="lux-btn lux-btn-sm px-2.5"
              style={{
                background: view === 'list' ? 'var(--accent-blue)' : 'transparent',
                color: view === 'list' ? '#fff' : 'var(--text-secondary)',
                boxShadow: view === 'list' ? '0 1px 6px rgba(0,111,230,0.25)' : 'none',
              }}
              title="List view"
            >
              <List size={14} />
            </button>
          </div>

          {/* Month navigation */}
          <button onClick={() => setCurrentMonth(d => subMonths(d, 1))} className="lux-btn lux-btn-secondary lux-btn-sm px-2">
            <ChevronLeft size={15} />
          </button>
          <span className="text-[14px] font-[600] min-w-[120px] text-center" style={{ color: 'var(--text-primary)' }}>
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button onClick={() => setCurrentMonth(d => addMonths(d, 1))} className="lux-btn lux-btn-secondary lux-btn-sm px-2">
            <ChevronRight size={15} />
          </button>
          <button onClick={goToday} className="lux-btn lux-btn-secondary lux-btn-sm">
            Today
          </button>
        </div>
      </div>

      {/* ── Legend + quick stats ── */}
      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-red)' }} />
          <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
            Due Dates <span style={{ color: 'var(--text-tertiary)' }}>({dueCount})</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ background: 'var(--accent-indigo)' }} />
          <span className="text-[12.5px]" style={{ color: 'var(--text-secondary)' }}>
            Meetings <span style={{ color: 'var(--text-tertiary)' }}>({meetingCount})</span>
          </span>
        </div>
      </div>

      {/* ══════════ MONTH VIEW ══════════ */}
      {view === 'month' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* ── Calendar grid ── */}
          <div className="lg:col-span-2 lux-card overflow-hidden">
            {/* Day name headers */}
            <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              {DAY_NAMES.map((d, i) => (
                <div key={d}
                  className="text-center py-3 text-[11px] font-[700] uppercase tracking-widest"
                  style={{ color: i === 0 || i === 6 ? 'var(--accent-red)' : 'var(--text-tertiary)' }}>
                  {d}
                </div>
              ))}
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-20">
                <Spinner size="lg" />
              </div>
            ) : (
              <div className="grid grid-cols-7">
                {days.map((day, i) => {
                  const dayEvents = eventsOnDay(day)
                  const isCurrentMonth = isSameMonth(day, currentMonth)
                  const isSelected = selected && isSameDay(day, selected)
                  const today = isToday(day)
                  const colIndex = i % 7
                  const isWeekend = colIndex === 0 || colIndex === 6

                  return (
                    <div
                      key={i}
                      onClick={() => setSelected(isSelected ? null : day)}
                      className="min-h-[90px] p-1.5 border-b border-r cursor-pointer transition-colors duration-150"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        background: isSelected
                          ? 'var(--accent-blue-bg)'
                          : isWeekend && isCurrentMonth
                            ? 'rgba(0,0,0,0.018)'
                            : 'transparent',
                        opacity: isCurrentMonth ? 1 : 0.38,
                      }}
                    >
                      {/* Day number row */}
                      <div className="flex items-center justify-between mb-1">
                        <div
                          className="w-[22px] h-[22px] flex items-center justify-center rounded-full text-[12px] font-[600]"
                          style={{
                            background: today ? 'var(--accent-blue)' : 'transparent',
                            color: today
                              ? '#fff'
                              : isSelected
                                ? 'var(--accent-blue)'
                                : isWeekend
                                  ? 'var(--accent-red)'
                                  : 'var(--text-primary)',
                          }}
                        >
                          {format(day, 'd')}
                        </div>
                        {dayEvents.length > 2 && (
                          <span className="text-[9px] font-[700] px-1 py-px rounded-full"
                            style={{ background: 'var(--accent-blue-bg)', color: 'var(--accent-blue)' }}>
                            +{dayEvents.length - 2}
                          </span>
                        )}
                      </div>

                      {/* Event chips (max 2) */}
                      <div className="space-y-0.5">
                        {dayEvents.slice(0, 2).map(ev => (
                          <EventChip
                            key={ev.id + ev.event_type}
                            event={ev}
                            onClick={() => navigate(`/correspondence/${ev.id}`)}
                          />
                        ))}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* ── Side panel ── */}
          <div className="lux-card overflow-hidden flex flex-col" style={{ minHeight: 360 }}>
            {selected ? (
              <>
                <div className="px-4 py-3 border-b flex items-center justify-between flex-shrink-0"
                  style={{ borderColor: 'var(--border-subtle)' }}>
                  <div>
                    <p className="text-[13px] font-[700]" style={{ color: 'var(--text-primary)' }}>
                      {isToday(selected) ? 'Today' : format(selected, 'EEEE')}
                    </p>
                    <p className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                      {format(selected, 'dd MMMM yyyy')}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelected(null)}
                    className="lux-btn lux-btn-secondary lux-btn-sm px-2.5"
                  >
                    Clear
                  </button>
                </div>

                {selectedEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center flex-1 py-10 text-center px-4">
                    <CalendarIcon size={24} className="mb-2" style={{ color: 'var(--text-tertiary)' }} />
                    <p className="text-[13px] font-[500]" style={{ color: 'var(--text-secondary)' }}>No events</p>
                    <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>Nothing scheduled for this day.</p>
                  </div>
                ) : (
                  <div className="overflow-y-auto flex-1">
                    {selectedEvents.map(ev => (
                      <EventRow
                        key={ev.id + ev.event_type}
                        event={ev}
                        onClick={() => navigate(`/correspondence/${ev.id}`)}
                      />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="px-4 py-3 border-b flex-shrink-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <p className="text-[13px] font-[700]" style={{ color: 'var(--text-primary)' }}>
                    {format(currentMonth, 'MMMM')} Events
                  </p>
                  <p className="text-[11.5px]" style={{ color: 'var(--text-tertiary)' }}>
                    Click a day to filter · {events.length} total
                  </p>
                </div>

                {isLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <Spinner size="md" />
                  </div>
                ) : upcomingEvents.length === 0 ? (
                  <div className="flex flex-col items-center justify-center flex-1 py-10 text-center px-4">
                    <CalendarIcon size={24} className="mb-2" style={{ color: 'var(--text-tertiary)' }} />
                    <p className="text-[13px] font-[500]" style={{ color: 'var(--text-secondary)' }}>No events this month</p>
                    <p className="text-[12px] mt-0.5" style={{ color: 'var(--text-tertiary)' }}>No due dates or meetings scheduled.</p>
                  </div>
                ) : (
                  <div className="overflow-y-auto flex-1">
                    {upcomingEvents.map(ev => (
                      <EventRow
                        key={ev.id + ev.event_type}
                        event={ev}
                        showDate
                        onClick={() => navigate(`/correspondence/${ev.id}`)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ══════════ LIST VIEW ══════════ */}
      {view === 'list' && (
        <div className="lux-card overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Spinner size="lg" />
            </div>
          ) : groupedEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <CalendarIcon size={36} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
              <p className="text-[14px] font-[500]" style={{ color: 'var(--text-secondary)' }}>
                No events in {format(currentMonth, 'MMMM yyyy')}
              </p>
              <p className="text-[13px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                No due dates or meeting notices scheduled this month.
              </p>
            </div>
          ) : (
            groupedEvents.map(([dateStr, dayEvs]) => {
              const date = parseISO(dateStr)
              const todayDate = isToday(date)
              return (
                <div key={dateStr}>
                  {/* Date group header */}
                  <div className="px-5 py-2.5 flex items-center gap-3 sticky top-0"
                    style={{
                      background: 'var(--bg-card)',
                      borderBottom: '0.5px solid var(--border-subtle)',
                      zIndex: 1,
                    }}>
                    <div className="w-9 h-9 rounded-[10px] flex flex-col items-center justify-center flex-shrink-0"
                      style={{
                        background: todayDate ? 'var(--accent-blue)' : 'var(--accent-blue-bg)',
                        color: todayDate ? '#fff' : 'var(--accent-blue)',
                      }}>
                      <span className="text-[9px] font-[700] uppercase leading-none">{format(date, 'MMM')}</span>
                      <span className="text-[16px] font-[800] leading-tight">{format(date, 'd')}</span>
                    </div>
                    <div>
                      <p className="text-[13px] font-[600]" style={{ color: 'var(--text-primary)' }}>
                        {todayDate ? 'Today' : format(date, 'EEEE, d MMMM')}
                      </p>
                      <p className="text-[11px]" style={{ color: 'var(--text-tertiary)' }}>
                        {dayEvs.length} event{dayEvs.length !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>

                  {/* Events for this date */}
                  {dayEvs.map(ev => (
                    <EventRow
                      key={ev.id + ev.event_type}
                      event={ev}
                      onClick={() => navigate(`/correspondence/${ev.id}`)}
                    />
                  ))}
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
