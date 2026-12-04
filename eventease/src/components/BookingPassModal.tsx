import { CheckCircle2, Printer, X } from 'lucide-react';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import type { BookingItem, EventItem } from '../types';

interface BookingPassModalProps {
  booking: BookingItem | null;
  onClose: () => void;
}

export function BookingPassModal({ booking, onClose }: BookingPassModalProps) {
  if (!booking) return null;

  const event = typeof booking.eventId === 'object' ? (booking.eventId as EventItem) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-pass-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="bg-gradient-to-r from-indigo-700 to-blue-700 px-6 py-5 text-white flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-indigo-100 mb-1">
              <CheckCircle2 className="w-4 h-4 text-white" aria-hidden="true" />
              <span>
                {booking.bookingStatus === 'confirmed' ? 'Booking Confirmed' : 'Booking Cancelled'}
              </span>
            </div>
            <h2 id="booking-pass-title" className="text-xl font-bold tracking-tight">
              EventEase Entry Pass
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-indigo-100 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close pass dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-xs text-slate-500">Booking Reference</p>
              <p className="text-lg font-semibold font-mono text-indigo-700 tabular-nums">
                {booking.bookingId}
              </p>
            </div>
            {/* Deterministic geometric ticket verification matrix */}
            <svg
              viewBox="0 0 48 48"
              className="w-12 h-12 text-slate-900 shrink-0"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
              <rect x="6" y="6" width="6" height="6" fill="currentColor" />
              <rect x="32" y="2" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
              <rect x="36" y="6" width="6" height="6" fill="currentColor" />
              <rect x="2" y="32" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" />
              <rect x="6" y="36" width="6" height="6" fill="currentColor" />
              <rect x="21" y="6" width="6" height="6" fill="currentColor" />
              <rect x="21" y="18" width="6" height="12" fill="currentColor" />
              <rect x="32" y="22" width="14" height="6" fill="currentColor" />
              <rect x="21" y="36" width="10" height="10" fill="currentColor" />
              <rect x="36" y="34" width="10" height="12" fill="currentColor" />
            </svg>
          </div>

          <div>
            <p className="text-xs text-slate-500 mb-1">Event</p>
            <p className="text-base font-semibold text-slate-900">
              {event ? event.title : 'Event Details'}
            </p>
            {event && (
              <p className="text-sm text-slate-600 mt-1">
                {formatEventDate(event.eventDate)} · {event.startTime} – {event.endTime} ·{' '}
                {event.location}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
            <div>
              <p className="text-xs text-slate-500">Attendee</p>
              <p className="font-medium text-slate-900">{booking.attendeeName}</p>
              <p className="text-xs text-slate-500 truncate">{booking.attendeeEmail}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Tickets & Total</p>
              <p className="font-medium text-slate-900 tabular-nums">
                {booking.quantity} {booking.quantity === 1 ? 'Seat' : 'Seats'} ·{' '}
                <span className="font-mono">{formatCurrency(booking.totalAmount)}</span>
              </p>
              <p className="text-xs text-slate-500">
                {booking.paymentMode === 'free'
                  ? 'Complimentary Admission'
                  : 'Demo Checkout (No Charge)'}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Pass</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
