import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  ChevronLeft, ChevronRight, Calendar as CalendarIcon,
  AlertCircle, Clock
} from 'lucide-react'
import { correspondenceService } from '../../services'
import Badge from '../../components/ui/Badge'
import Spinner from '../../components/ui/Spinner'
import {
  startOfMonth, endOfMonth, eachDayOfInterval, isSameDay,
  isSameMonth, addMonths, subMonths, format, startOfWeek, endOfWeek,
  isToday, parseISO
} from 'date-fns'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function EventChip({ event, onClick }) {
  const isDue = event.event_type === 'due_date'
  return (
    <button
      onClick={(e) => { e.stopPropagation(); onClick(event) }}
      title={event.subject}
      className="w-full text-left px-1.5 py-0.5 rounded-[6px] truncate text-[10.5px] font-[500] leading-tight transition-opacity hover:opacity-80"
      style={{
        background: isDue ? 'var(--bg-tinted-red)' : 'var(--bg-tinted-indigo)',
        color: isDue ? 'var(--accent-red)' : 'var(--accent-indigo)',
      }}
    >
      {event.subject}
    </button>
  )
}

export default function CalendarPage() {
  const navigate = useNavigate()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selected, setSelected] = useState(null)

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

  const eventsOnDay = (day) =>
    events.filter(e => isSameDay(parseISO(e.date), day))

  const selectedEvents = selected ? eventsOnDay(selected) : []

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[22px] font-[600] tracking-[-0.02em]" style={{ color: 'var(--text-primary)' }}>
            Calendar
          </h1>
          <p className="text-[13px] mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Due dates and meeting notices
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setCurrentMonth(d => subMonths(d, 1))}
            className="lux-btn lux-btn-secondary lux-btn-sm px-2"
          >
            <ChevronLeft size={15} />
          </button>
          <span className="text-[14px] font-[600] min-w-[120px] text-center" style={{ color: 'var(--text-primary)' }}>
            {format(currentMonth, 'MMMM yyyy')}
          </span>
          <button
            onClick={() => setCurrentMonth(d => addMonths(d, 1))}
            className="lux-btn lux-btn-secondary lux-btn-sm px-2"
          >
            <ChevronRight size={15} />
          </button>
          <button
            onClick={() => setCurrentMonth(new Date())}
            className="lux-btn lux-btn-secondary lux-btn-sm"
          >
            Today
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--accent-red)' }} />
          <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Due Date</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: 'var(--accent-indigo)' }} />
          <span className="text-[12px]" style={{ color: 'var(--text-secondary)' }}>Meeting</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Calendar grid */}
        <div className="lg:col-span-2 lux-card overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
            {DAY_NAMES.map(d => (
              <div key={d} className="text-center py-2.5 text-[11.5px] font-[600] uppercase tracking-widest"
                style={{ color: 'var(--text-tertiary)' }}>
                {d}
              </div>
            ))}
          </div>

          {/* Day cells */}
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Spinner size="lg" />
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {days.map((day, i) => {
                const dayEvents = eventsOnDay(day)
                const isCurrentMonth = isSameMonth(day, currentMonth)
                const isSelected = selected && isSameDay(day, selected)
                const today = isToday(day)

                return (
                  <div
                    key={i}
                    onClick={() => setSelected(isSelected ? null : day)}
                    className="min-h-[80px] p-1.5 border-b border-r cursor-pointer transition-colors"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      background: isSelected
                        ? 'var(--bg-tinted-blue)'
                        : isCurrentMonth
                          ? 'var(--bg-surface)'
                          : 'var(--bg-surface-alt)',
                    }}
                  >
                    <div className={[
                      'w-6 h-6 flex items-center justify-center rounded-full text-[12px] font-[500] mb-1',
                      today ? 'text-white' : '',
                    ].join(' ')}
                      style={{
                        background: today ? 'var(--accent-blue)' : 'transparent',
                        color: today ? 'white' : isCurrentMonth ? 'var(--text-primary)' : 'var(--text-tertiary)',
                      }}
                    >
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-0.5">
                      {dayEvents.slice(0, 2).map(ev => (
                        <EventChip
                          key={ev.id + ev.event_type}
                          event={ev}
                          onClick={() => navigate(`/correspondence/${ev.id}`)}
                        />
                      ))}
                      {dayEvents.length > 2 && (
                        <p className="text-[10px] pl-1" style={{ color: 'var(--text-tertiary)' }}>
                          +{dayEvents.length - 2} more
                        </p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="lux-card p-5">
          {selected ? (
            <>
              <h3 className="text-[15px] font-[600] mb-4" style={{ color: 'var(--text-primary)' }}>
                {format(selected, 'EEEE, dd MMMM')}
              </h3>
              {selectedEvents.length === 0 ? (
                <p className="text-[13px]" style={{ color: 'var(--text-tertiary)' }}>
                  No events on this day.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedEvents.map(ev => (
                    <button
                      key={ev.id + ev.event_type}
                      onClick={() => navigate(`/correspondence/${ev.id}`)}
                      className="w-full text-left lux-card p-3 hover:shadow-lux-md transition-shadow"
                    >
                      <div className="flex items-start gap-2">
                        {ev.event_type === 'due_date' ? (
                          <AlertCircle size={13} className="mt-0.5 flex-shrink-0"
                            style={{ color: 'var(--accent-red)' }} />
                        ) : (
                          <Clock size={13} className="mt-0.5 flex-shrink-0"
                            style={{ color: 'var(--accent-indigo)' }} />
                        )}
                        <div className="min-w-0">
                          <p className="text-[13px] font-[500] truncate" style={{ color: 'var(--text-primary)' }}>
                            {ev.subject}
                          </p>
                          <p className="text-[11.5px] mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>
                            {ev.correspondence_id} · {ev.event_type === 'due_date' ? 'Due' : 'Meeting'}
                          </p>
                          <div className="mt-1.5 flex items-center gap-1.5">
                            <Badge value={ev.priority} dot />
                            <Badge value={ev.status} />
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center text-center h-full min-h-[200px]">
              <CalendarIcon size={28} className="mb-3" style={{ color: 'var(--text-tertiary)' }} />
              <p className="text-[13px] font-[500]" style={{ color: 'var(--text-secondary)' }}>
                Select a day to view events
              </p>
              <p className="text-[12px] mt-1" style={{ color: 'var(--text-tertiary)' }}>
                {events.length} event{events.length !== 1 ? 's' : ''} this month
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
