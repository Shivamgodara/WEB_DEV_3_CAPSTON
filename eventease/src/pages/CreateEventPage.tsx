import { ArrowLeft, Upload } from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventImage } from '../components/EventImage';
import { EVENT_CATEGORIES, PRESET_EVENT_IMAGES } from '../constants/eventMedia';
import { useAuth } from '../context/AuthContext';
import { api, extractApiError } from '../services/api';
import type { EventCategory, EventItem } from '../types';

export function CreateEventPage() {
  const { id } = useParams<{ id: string }>();
  const isEditMode = Boolean(id);
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('Technology');
  const [location, setLocation] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [ticketPrice, setTicketPrice] = useState('49');
  const [totalSeats, setTotalSeats] = useState('100');

  const [presetImage, setPresetImage] = useState(PRESET_EVENT_IMAGES[0].path);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>(PRESET_EVENT_IMAGES[0].path);

  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isEditMode || !id) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const { data } = await api.get<{ event: EventItem }>(`/events/${id}`);
        if (!active) return;
        const ev = data.event;
        setTitle(ev.title);
        setDescription(ev.description);
        setCategory(ev.category);
        setLocation(ev.location);
        setEventDate(ev.eventDate ? new Date(ev.eventDate).toISOString().split('T')[0] : '');
        setStartTime(ev.startTime);
        setEndTime(ev.endTime);
        setTicketPrice(String(ev.ticketPrice));
        setTotalSeats(String(ev.totalSeats));
        setPresetImage(ev.eventImage);
        setPreviewUrl(ev.eventImage);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Could not load event for editing.'));
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePresetPick = (path: string) => {
    setSelectedFile(null);
    setPresetImage(path);
    setPreviewUrl(path);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('location', location);
      formData.append('eventDate', eventDate);
      formData.append('startTime', startTime);
      formData.append('endTime', endTime);
      formData.append('ticketPrice', ticketPrice);
      formData.append('totalSeats', totalSeats);

      if (selectedFile) {
        formData.append('eventImage', selectedFile);
      } else {
        formData.append('presetImage', presetImage);
      }

      if (isEditMode && id) {
        await api.put(`/events/${id}`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/events', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      navigate(user?.role === 'admin' ? '/dashboard/admin' : '/dashboard/organizer');
    } catch (err) {
      setError(extractApiError(err, 'Failed to save event.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="h-96 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <Link
        to={user?.role === 'admin' ? '/dashboard/admin' : '/dashboard/organizer'}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to Dashboard</span>
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight mb-1">
          {isEditMode ? 'Edit Event Details' : 'Create New Event'}
        </h1>
        <p className="text-sm text-slate-600 mb-6">
          {user?.role === 'admin'
            ? 'Events created by administrators are automatically approved.'
            : 'Submitted events enter Pending Review until approved by a platform administrator.'}
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label htmlFor="ev-title" className="block text-xs font-medium text-slate-700 mb-1">
              Event Title
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Cloud Architecture & Distributed Systems Summit"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-category" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="ev-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {EVENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ev-location" className="block text-xs font-medium text-slate-700 mb-1">
                Venue / City Location
              </label>
              <input
                id="ev-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Convention Center, Seattle"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ev-date" className="block text-xs font-medium text-slate-700 mb-1">
                Event Date
              </label>
              <input
                id="ev-date"
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label htmlFor="ev-start" className="block text-xs font-medium text-slate-700 mb-1">
                Start Time
              </label>
              <input
                id="ev-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label htmlFor="ev-end" className="block text-xs font-medium text-slate-700 mb-1">
                End Time
              </label>
              <input
                id="ev-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ev-price" className="block text-xs font-medium text-slate-700 mb-1">
                Ticket Price (USD, 0 for Free)
              </label>
              <input
                id="ev-price"
                type="number"
                min={0}
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>

            <div>
              <label htmlFor="ev-seats" className="block text-xs font-medium text-slate-700 mb-1">
                Total Seat Capacity
              </label>
              <input
                id="ev-seats"
                type="number"
                min={1}
                max={100000}
                value={totalSeats}
                onChange={(e) => setTotalSeats(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Event Description
            </label>
            <textarea
              id="ev-desc"
              rows={5}
              minLength={15}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the agenda, speakers, target audience, and check-in details..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              required
            />
          </div>

          {/* Image Upload & Presets */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <span className="block text-xs font-medium text-slate-700">
              Event Cover Photography (Upload via Multer or select a venue preset)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 aspect-[4/3] rounded-lg overflow-hidden border border-slate-200 bg-slate-100">
                <EventImage src={previewUrl} alt={title || 'Event Preview'} />
              </div>

              <div className="sm:col-span-7 space-y-3">
                <label className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                  <span>{selectedFile ? selectedFile.name : 'Upload JPEG / PNG / WebP'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                <div>
                  <p className="text-xs text-slate-500 mb-1.5">Or choose a curated venue preset:</p>
                  <div className="flex flex-wrap gap-1.5">
                    {PRESET_EVENT_IMAGES.map((preset) => (
                      <button
                        key={preset.path}
                        type="button"
                        onClick={() => handlePresetPick(preset.path)}
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                          !selectedFile && presetImage === preset.path
                            ? 'bg-indigo-50 border-indigo-600 text-indigo-800 font-medium'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <Link
              to={user?.role === 'admin' ? '/dashboard/admin' : '/dashboard/organizer'}
              className="px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 text-sm font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : isEditMode
                  ? 'Save Event Changes'
                  : 'Submit Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
