import { ArrowUpRight, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatCurrency, formatEventDate } from '../constants/eventMedia';
import type { EventItem } from '../types';
import { EventImage } from './EventImage';

interface EventCardProps {
  event: EventItem;
}

export function EventCard({ event }: EventCardProps) {
  const soldOut = event.availableSeats === 0;

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:border-indigo-300 hover:shadow-md">
      <Link to={`/events/${event._id}`} className="block aspect-[4/3] overflow-hidden bg-slate-100">
        <EventImage
          src={event.eventImage}
          alt={event.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-2">
          <span className="text-indigo-700">{event.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{formatEventDate(event.eventDate)}</span>
        </div>

        <Link
          to={`/events/${event._id}`}
          className="text-lg font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors line-clamp-2 leading-snug mb-2"
        >
          {event.title}
        </Link>

        <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed">
          {event.description}
        </p>

        <div className="mt-auto pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">{event.location}</span>
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-base font-semibold text-slate-900 tabular-nums font-mono">
                {formatCurrency(event.ticketPrice)}
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                {soldOut ? 'Sold out' : `${event.availableSeats} seats left`}
              </span>
            </div>
          </div>

          <Link
            to={`/events/${event._id}`}
            className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Details</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
