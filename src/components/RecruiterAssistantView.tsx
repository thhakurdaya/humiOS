import { Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import type {
  AppraisalRecord,
  AuditFeedbackItem,
  CandidateRecord,
  EmployeeRecord,
  JobRecord,
} from '../types';

interface RecruiterAssistantViewProps {
  jobs: JobRecord[];
  candidates: CandidateRecord[];
  employees: EmployeeRecord[];
  appraisals: AppraisalRecord[];
  feedback: AuditFeedbackItem[];
  onLogFeedback: (category: 'recruiter_feedback' | 'ai_prompt', message: string) => Promise<void>;
}

interface ChatMsg {
  role: 'user' | 'assistant';
  text: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function RecruiterAssistantView({
  jobs,
  candidates,
  employees,
  appraisals,
  feedback,
  onLogFeedback,
}: RecruiterAssistantViewProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: 'assistant',
      text: 'Ask me by text or voice about ranked candidates, open requisitions, employee buddy progress, or appraisal status. I only assist review — human recruiters make every final hiring decision.',
    },
  ]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [feedbackInput, setFeedbackInput] = useState('');
  const [voiceNote, setVoiceNote] = useState('');
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  const contextSummary = JSON.stringify({
    jobs: jobs.map((j) => ({ title: j.title, dept: j.department, status: j.status, daysOpen: j.postedDaysAgo })),
    candidates: candidates.map((c) => ({
      name: c.fullName,
      role: c.targetJobTitle,
      source: c.sourcePlatform,
      match: c.matchScore,
      skills: c.skills,
      decision: c.humanDecision,
      assessment: c.assessmentScore,
      verified: c.verificationStatus,
    })),
    employees: employees.map((e) => ({
      name: e.fullName,
      role: e.roleTitle,
      status: e.status,
      buddy: e.buddyName,
      day30: e.day30Progress,
    })),
    appraisals: appraisals.map((a) => ({
      employee: a.employeeName,
      goalProgress: a.goalProgress,
      rating: a.rating,
    })),
  });

  function toggleVoiceInput() {
    if (listening && recRef.current) {
      recRef.current.stop();
      setListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SR = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SR) {
      setVoiceNote('Browser voice recognition is unavailable here; type your query instead.');
      return;
    }

    const recognition = new SR();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceNote('Microphone access was blocked or unavailable.');
    };
    recognition.onend = () => setListening(false);
    recRef.current = recognition;
    setVoiceNote('Listening... speak your recruiter query.');
    setListening(true);
    recognition.start();
  }

  function speakText(text: string) {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1;
      window.speechSynthesis.speak(utterance);
    }
  }

  async function sendMessage(textToSend?: string) {
    const query = (textToSend ?? input).trim();
    if (!query || sending) return;
    setInput('');
    setVoiceNote('');
    const nextHistory: ChatMsg[] = [...messages, { role: 'user', text: query }];
    setMessages(nextHistory);
    setSending(true);
    try {
      const res = await fetch('/api/ai/recruiter-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: query,
          contextSummary,
          history: messages,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      const reply = res.ok
        ? data.reply || 'No response received.'
        : data.error || 'AI service returned an error.';
      setMessages([...nextHistory, { role: 'assistant', text: reply }]);
      if (res.ok) {
        await onLogFeedback('ai_prompt', `Queried assistant: ${query.slice(0, 180)}`);
      }
    } catch {
      setMessages([...nextHistory, { role: 'assistant', text: 'Network error reaching the AI assistant endpoint.' }]);
    } finally {
      setSending(false);
    }
  }

  async function submitRecruiterFeedback(e: React.FormEvent) {
    e.preventDefault();
    if (!feedbackInput.trim()) return;
    await onLogFeedback('recruiter_feedback', feedbackInput.trim());
    setFeedbackInput('');
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2DFD7] pb-5">
        <p className="text-xs text-[#68707C] mb-1">
          Speak, write, or chat · Local Ollama endpoint (/api/ai/recruiter-chat)
        </p>
        <h1 className="font-display text-[32px] font-medium tracking-tight text-[#0C0E12]">
          Recruiter AI assistant
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] flex flex-col h-[540px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0C0E12] text-white'
                      : 'bg-[#F4F3EF] text-[#0C0E12] border border-[#E2DFD7]'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'assistant' ? (
                  <button
                    type="button"
                    onClick={() => speakText(msg.text)}
                    className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#68707C] hover:text-[#0C0E12] cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    Read aloud
                  </button>
                ) : null}
              </div>
            ))}
          </div>

          <div className="border-t border-[#E2DFD7] p-4 space-y-2">
            {voiceNote ? <p className="text-xs text-[#0C0E12]">{voiceNote}</p> : null}
            <div className="flex flex-wrap gap-2 pb-1">
              {[
                'Who are the top 2 verified candidates for Staff Platform Engineer?',
                'Which open jobs are stale and need archiving?',
                'Summarize onboarding buddy progress.',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt)}
                  className="text-[11px] text-[#434B56] px-2.5 py-1 border border-[#E2DFD7] rounded-md hover:bg-[#F4F3EF] cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage();
              }}
              className="flex items-center gap-2"
            >
              <button
                type="button"
                onClick={toggleVoiceInput}
                aria-label="Toggle voice input"
                className={`p-2.5 rounded-md border transition-colors cursor-pointer shrink-0 ${
                  listening
                    ? 'bg-[#9E2A2B] text-white border-[#9E2A2B]'
                    : 'bg-white text-[#434B56] border-[#E2DFD7] hover:bg-[#F4F3EF]'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about candidates, rankings, skills, or employees..."
                className="flex-1 min-w-0 px-3.5 py-2 text-sm border border-[#E2DFD7] rounded-md focus:outline-none focus:ring-2 focus:ring-[#0C0E12]/20"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] disabled:opacity-60 cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
                {sending ? 'Thinking...' : 'Send'}
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5">
          <form onSubmit={submitRecruiterFeedback} className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0C0E12]">Log recruiter feedback</h2>
            <p className="text-xs text-[#68707C]">
              Guide ranking criteria and preserve human feedback across hiring cycles.
            </p>
            <textarea
              value={feedbackInput}
              onChange={(e) => setFeedbackInput(e.target.value)}
              rows={3}
              placeholder="e.g. Prioritize hands-on Postgres scaling over title seniority for Platform roles."
              className="w-full px-3 py-2 text-xs border border-[#E2DFD7] rounded-md"
            />
            <button
              type="submit"
              className="w-full px-3 py-2 text-xs font-medium text-white bg-[#0C0E12] rounded-md hover:bg-[#222730] cursor-pointer"
            >
              Save feedback
            </button>
          </form>

          <div className="bg-white border border-[#E2DFD7] rounded-lg shadow-[0_1px_2px_rgba(12,14,18,0.03)] p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0C0E12]">Audit &amp; feedback trail</h2>
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {feedback.map((item) => (
                <div key={item.id} className="text-xs border-b border-[#E2DFD7] last:border-0 pb-2.5 last:pb-0">
                  <div className="text-[#0C0E12] leading-relaxed">{item.message}</div>
                  <div className="mt-1 text-[#68707C]">
                    {item.actorName} · {item.category.replace(/_/g, ' ')}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
