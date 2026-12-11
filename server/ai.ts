import crypto from 'node:crypto';
import { SEEDED_LOCATIONS, serializeLocation, type LocationRecord } from './locations.ts';

export interface ConsultationRequest {
  start_date?: string | null;
  duration_days: number;
  budget: number;
  preferences: string[];
  number_of_people: number;
  companion_type?: string | null;
  transport?: string | null;
  time_of_day?: string | null;
  priority_location_ids?: string[];
  departure_point?: string | null;
}

export interface RecommendationItem {
  location_id: string;
  location_name: string;
  location_address: string;
  day: number;
  session_period: string;
  start_time?: string | null;
  end_time?: string | null;
  estimated_cost: number;
  transport_note?: string | null;
  reason: string;
  score: number;
}

export interface RecommendationOutput {
  consultation_id: string;
  provider_used: string;
  summary: string;
  proposals: RecommendationItem[];
}

export interface ConsultationHistoryRecord {
  id: string;
  account_id: string;
  question: string;
  response: string;
  model_name: string;
  created_at: string;
  proposals: RecommendationItem[];
}

export const CONSULTATION_HISTORY = new Map<string, ConsultationHistoryRecord>();

function rankLocations(locations: LocationRecord[], request: ConsultationRequest): LocationRecord[] {
  const terms = request.preferences.map((p) => p.trim().toLowerCase()).filter(Boolean);
  const priority = new Set(request.priority_location_ids ?? []);
  return [...locations].sort((a, b) => {
    const pA = priority.has(a.id) ? 1 : 0;
    const pB = priority.has(b.id) ? 1 : 0;
    if (pA !== pB) return pB - pA;
    const catNamesA = serializeLocation(a).categories.map((c) => c.name).join(' ');
    const catNamesB = serializeLocation(b).categories.map((c) => c.name).join(' ');
    const textA = `${a.name} ${a.description} ${catNamesA} ${a.tags.join(' ')}`.toLowerCase();
    const textB = `${b.name} ${b.description} ${catNamesB} ${b.tags.join(' ')}`.toLowerCase();
    const matchesA = terms.reduce((acc, term) => acc + (textA.includes(term) ? 1 : 0), 0);
    const matchesB = terms.reduce((acc, term) => acc + (textB.includes(term) ? 1 : 0), 0);
    if (matchesA !== matchesB) return matchesB - matchesA;
    return a.price_min - b.price_min;
  });
}

function buildDeterministicRecommendation(
  consultationId: string,
  request: ConsultationRequest,
  ranked: LocationRecord[],
): RecommendationOutput {
  const slots = [
    { session: 'Sáng', start: '08:30:00', end: '11:00:00' },
    { session: 'Chiều', start: '14:00:00', end: '16:30:00' },
    { session: 'Tối', start: '18:30:00', end: '21:00:00' },
  ];

  const maxLocations = Math.min(ranked.length, request.duration_days * 3);
  const proposals: RecommendationItem[] = [];
  let remainingBudget = request.budget;

  for (let i = 0; i < maxLocations; i += 1) {
    const loc = ranked[i];
    const day = Math.floor(i / 3) + 1;
    if (day > request.duration_days) break;
    const slot = slots[i % 3];

    const perPersonCost = Math.round((loc.price_min + loc.price_max) / 2);
    const estimated = Math.min(remainingBudget, perPersonCost * request.number_of_people);
    if (perPersonCost * request.number_of_people > remainingBudget && loc.price_min > 0) {
      continue;
    }
    remainingBudget -= estimated;

    proposals.push({
      location_id: loc.id,
      location_name: loc.name,
      location_address: loc.address,
      day,
      session_period: slot.session,
      start_time: slot.start,
      end_time: slot.end,
      estimated_cost: estimated,
      transport_note: request.transport ? `Di chuyển bằng ${request.transport}` : null,
      reason: `Điểm đến phù hợp tại ${loc.district}: ${loc.short_description}`,
      score: Math.max(75, 96 - i * 3),
    });
  }

  const totalCost = proposals.reduce((sum, p) => sum + p.estimated_cost, 0);
  const prefText = request.preferences.length ? request.preferences.join(', ') : 'khám phá tổng hợp';

  return {
    consultation_id: consultationId,
    provider_used: 'deterministic',
    summary: `Lịch trình ${request.duration_days} ngày tại Đà Lạt cho ${request.number_of_people} người (${request.companion_type || 'tự do'}) theo sở thích ${prefText}, chi phí dự kiến ${totalCost.toLocaleString('vi-VN')} đ trong ngân sách ${request.budget.toLocaleString('vi-VN')} đ.`,
    proposals,
  };
}

export async function generateAiConsultation(
  request: ConsultationRequest,
  accountId?: string | null,
): Promise<RecommendationOutput> {
  const active = SEEDED_LOCATIONS.filter((l) => l.status === 'ACTIVE');
  const ranked = rankLocations(active, request);
  const consultationId = crypto.randomUUID();
  const locMap = new Map(active.map((l) => [l.id, l]));

  let output: RecommendationOutput | null = null;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const prompt =
        'Return ONLY JSON {"summary": string (Vietnamese), "proposals": [{"location_id", "day", "session_period", "start_time", "end_time", "estimated_cost", "transport_note", "reason", "score"}]}. Use ONLY candidate location_id values.\n' +
        JSON.stringify({ request, candidates: ranked.map((l) => ({ location_id: l.id, name: l.name, address: l.address, price_min: l.price_min, price_max: l.price_max })) });

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (response.ok) {
        const data = (await response.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const raw = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (raw) {
          const parsed = JSON.parse(raw) as { summary: string; proposals: Array<Record<string, unknown>> };
          const normalized = parsed.proposals
            .filter((p) => typeof p.location_id === 'string' && locMap.has(p.location_id))
            .map((p) => {
              const loc = locMap.get(String(p.location_id))!;
              return {
                location_id: loc.id,
                location_name: loc.name,
                location_address: loc.address,
                day: Math.max(1, Number(p.day) || 1),
                session_period: String(p.session_period || 'Sáng'),
                start_time: p.start_time ? String(p.start_time) : '08:30:00',
                end_time: p.end_time ? String(p.end_time) : '11:00:00',
                estimated_cost: Math.max(0, Number(p.estimated_cost) || 0),
                transport_note: p.transport_note ? String(p.transport_note) : null,
                reason: String(p.reason || loc.short_description),
                score: Math.min(100, Math.max(0, Number(p.score) || 90)),
              };
            });
          if (normalized.length > 0) {
            output = {
              consultation_id: consultationId,
              provider_used: 'gemini',
              summary: parsed.summary,
              proposals: normalized,
            };
          }
        }
      }
    } catch {
      // Fallback to deterministic
    }
  }

  output ??= buildDeterministicRecommendation(consultationId, request, ranked);

  if (accountId) {
    CONSULTATION_HISTORY.set(consultationId, {
      id: consultationId,
      account_id: accountId,
      question: `Du lịch Đà Lạt ${request.duration_days} ngày, ${request.number_of_people} người, ngân sách ${request.budget}`,
      response: output.summary,
      model_name: output.provider_used,
      created_at: new Date().toISOString(),
      proposals: output.proposals,
    });
  }

  return output;
}
