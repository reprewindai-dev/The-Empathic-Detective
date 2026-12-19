import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { AUDIENCE_SEGMENTS, CONTENT_FORMATS } from '../data/masterPlanData';
import type { ContentFormatId, EpisodeDossier } from '../types/studio';

interface NewEpisodeModalProps {
  isOpen: boolean;
  defaultFormatId?: ContentFormatId;
  nextEpisodeNumber: number;
  onClose: () => void;
  onCreate: (episode: EpisodeDossier) => void;
}

export function NewEpisodeModal({
  isOpen,
  defaultFormatId = 'mini-documentary',
  nextEpisodeNumber,
  onClose,
  onCreate,
}: NewEpisodeModalProps) {
  const [title, setTitle] = useState('');
  const [formatId, setFormatId] = useState<ContentFormatId>(defaultFormatId);
  const [publishDay, setPublishDay] = useState<'Sunday' | 'Wednesday' | 'Thursday'>('Wednesday');
  const [targetAudience, setTargetAudience] = useState(
    `${AUDIENCE_SEGMENTS[0].name} (${AUDIENCE_SEGMENTS[0].ageRange})`
  );
  const [thesis, setThesis] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormatId(defaultFormatId);
      setPublishDay(
        defaultFormatId === 'mini-documentary'
          ? 'Wednesday'
          : defaultFormatId === 'psychology-minute'
            ? 'Sunday'
            : 'Thursday'
      );
      setErrorMessage('');
    }
  }, [isOpen, defaultFormatId]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Please enter an episode title before creating the dossier.');
      return;
    }
    if (thesis.trim().length < 10) {
      setErrorMessage('Please write a brief psychological thesis (at least 10 characters).');
      return;
    }

    const paddedNum = String(nextEpisodeNumber).padStart(3, '0');
    const newEpisode: EpisodeDossier = {
      id: `ep-${Date.now()}`,
      code: `ED-${paddedNum}`,
      title: title.trim(),
      formatId,
      status: 'Concept',
      publishDay,
      targetAudience,
      psychologicalThesis: thesis.trim(),
      midStoryQuestion: '',
      pinnedQuestion: '',
      movements: {
        emotionalHook: '',
        psychologicalDiscovery: '',
        ethicalReflection: '',
        humanTruth: '',
      },
      ethics: {
        privacyProtection: false,
        factualResponsibility: false,
        victimDignity: false,
        emotionalResponsibility: false,
        transparency: false,
      },
      sources: [],
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onCreate(newEpisode);
    setTitle('');
    setThesis('');
    setErrorMessage('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-episode-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4"
    >
      <div className="w-full max-w-xl rounded-lg border border-[#1C1917]/15 bg-[#FBF9F5] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#1C1917]/10 pb-4">
          <div>
            <p className="text-xs text-[#78716C]">New Production Dossier</p>
            <h2 id="new-episode-heading" className="mt-1 font-serif text-2xl font-semibold text-[#1C1917]">
              Create Episode Brief
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new episode dialog"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#57534E] hover:bg-[#EBE6DF] hover:text-[#1C1917]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="new-ep-title" className="block text-xs font-semibold text-[#292524]">
              Episode Title
            </label>
            <input
              id="new-ep-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="e.g., Why Intelligent Witnesses Hesitate: Inside Pluralistic Ignorance"
              className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C3B2B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-ep-format" className="block text-xs font-semibold text-[#292524]">
                Content Format
              </label>
              <select
                id="new-ep-format"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value as ContentFormatId)}
                className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
              >
                {CONTENT_FORMATS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.duration})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="new-ep-day" className="block text-xs font-semibold text-[#292524]">
                Release Slot
              </label>
              <select
                id="new-ep-day"
                value={publishDay}
                onChange={(e) =>
                  setPublishDay(e.target.value as 'Sunday' | 'Wednesday' | 'Thursday')
                }
                className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
              >
                <option value="Wednesday">Wednesday (Long-Form Anchor)</option>
                <option value="Sunday">Sunday (Discovery Driver)</option>
                <option value="Thursday">Thursday (Micro / Interactive)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="new-ep-audience" className="block text-xs font-semibold text-[#292524]">
              Primary Audience Segment
            </label>
            <select
              id="new-ep-audience"
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#8C3B2B] focus:outline-none"
            >
              {AUDIENCE_SEGMENTS.map((seg) => {
                const label = `${seg.name} (${seg.ageRange})`;
                return (
                  <option key={seg.id} value={label}>
                    {label}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label htmlFor="new-ep-thesis" className="block text-xs font-semibold text-[#292524]">
              Core Psychological Thesis
            </label>
            <textarea
              id="new-ep-thesis"
              rows={3}
              value={thesis}
              onChange={(e) => {
                setThesis(e.target.value);
                if (errorMessage) setErrorMessage('');
              }}
              placeholder="What behavioral mechanism or human insight does this episode illuminate without sensationalism?"
              className="mt-1.5 w-full rounded-md border border-[#1C1917]/20 bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#8C3B2B] focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p role="alert" className="text-xs font-medium text-[#B91C1C]">
              {errorMessage}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#1C1917]/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[#1C1917]/20 px-4 py-2 text-xs font-medium text-[#44403C] hover:bg-[#EBE6DF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#8C3B2B] px-5 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#732F22]"
            >
              Create Dossier
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
