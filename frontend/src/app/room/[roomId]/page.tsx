'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { Code2, Loader2, MessageSquare, PenLine, Play, Settings2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import type { Socket } from 'socket.io-client';
import AppToaster from '@/components/AppToaster';
import CopyButton from '@/components/CopyButton';
import Editor from '@/components/Editor';
import ErrorBoundary from '@/components/ErrorBoundary';
import InputPanel from '@/components/InputPanel';
import LanguageSelector from '@/components/LanguageSelector';
import Logo from '@/components/Logo';
import NamePrompt from '@/components/NamePrompt';
import OutputPanel from '@/components/OutputPanel';
import Popover from '@/components/Popover';
import RoomChat, { type ChatMessage } from '@/components/RoomChat';
import RoomPeople, { Avatar, type Participant } from '@/components/RoomPeople';
import ThemeToggle from '@/components/ThemeToggle';
import Whiteboard from '@/components/Whiteboard';
import Workspace, { type Pane } from '@/components/Workspace';
import { getLanguage, starterCode } from '@/lib/languages';
import { connectSocket, disconnectSocket } from '@/lib/socket';
import type { ExecutionStats } from '@/lib/types';

const JOIN_LIMIT_MS = 60_000;

function Switch({ on, onChange, label, hint }: { on: boolean; onChange: () => void; label: string; hint: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} data-item onClick={onChange} className="menu-item items-start">
      <span className="flex-1"><span className="block font-medium">{label}</span><span className="block text-xs text-mute">{hint}</span></span>
      <span aria-hidden="true" className={`mt-0.5 flex h-5 w-9 rounded-full p-0.5 transition-colors ${on ? 'justify-end bg-ink' : 'bg-mute'}`}><span className="h-4 w-4 rounded-full bg-panel" /></span>
    </button>
  );
}

function RoomContent() {
  const roomId = useParams().roomId as string;

  const [stage, setStage] = useState<'name' | 'joining' | 'in'>('name');
  const [slow, setSlow] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [connected, setConnected] = useState(false);
  const [myId, setMyId] = useState<string | null>(null);
  const [hostId, setHostId] = useState('');
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [allowEdit, setAllowEdit] = useState(true);
  const [locked, setLocked] = useState(false);

  const [language, setLanguage] = useState('python');
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [error, setError] = useState('');
  const [stats, setStats] = useState<ExecutionStats | null>(null);
  const [running, setRunning] = useState(false);

  const [tab, setTab] = useState<'code' | 'board'>('code');
  const [pane, setPane] = useState<Pane>('code');
  const [side, setSide] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [read, setRead] = useState(0);

  const socketRef = useRef<Socket | null>(null);
  const pending = useRef<ReturnType<typeof setTimeout>>();
  const joinTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const lang = getLanguage(language);
  const isHost = !!myId && myId === hostId;
  const canEdit = connected && (isHost || allowEdit);

  const stopTimers = () => { joinTimers.current.forEach(clearTimeout); joinTimers.current = []; };

  const leave = useCallback((message = '') => {
    stopTimers();
    clearTimeout(pending.current);
    socketRef.current?.off();
    disconnectSocket();
    // A socket that never connected would keep retrying in the background.
    socketRef.current?.disconnect();
    socketRef.current = null;
    setStage('name'); setJoinError(message); setSlow(false); setConnected(false); setMyId(null);
  }, []);

  const join = useCallback((name: string) => {
    setJoinError(''); setSlow(false); setStage('joining');
    const socket = connectSocket();
    socketRef.current = socket;
    socket.off(); // joining twice must not double every handler

    joinTimers.current = [
      setTimeout(() => setSlow(true), 4000),
      setTimeout(() => leave('Could not reach the room server. Check your connection and try again.'), JOIN_LIMIT_MS),
    ];

    const enter = () => { setConnected(true); setMyId(socket.id ?? null); socket.emit('join-room', { roomId, name }); };
    const resetRun = () => { setOutput(''); setError(''); setStats(null); };

    socket.on('connect', enter);
    socket.on('disconnect', () => { setConnected(false); setRunning(false); });
    socket.on('join-error', ({ message }: { message: string }) => leave(message));
    socket.on('kicked', () => leave('The host removed you from this room.'));

    socket.on('room-state', s => {
      stopTimers();
      const id = s.language || 'python';
      const text = s.code || starterCode(id);
      setHostId(s.hostSocketId); setLanguage(id); setCode(text); setInput(s.input || '');
      setOutput(s.output || ''); setError(s.error || ''); setStats(s.stats || null);
      setAllowEdit(s.allowEdit ?? true); setLocked(s.locked ?? false); setParticipants(s.participants || []);
      setStage('in');
      // The server starts a room with no code and ignores Run until it has some.
      if (!s.code && s.isHost) socket.emit('code-change', { code: text });
    });
    socket.on('code-change', ({ code: c }: { code: string }) => { clearTimeout(pending.current); setCode(c); });
    socket.on('language-change', ({ language: id }: { language: string }) => { clearTimeout(pending.current); setLanguage(id); setCode(starterCode(id)); resetRun(); });
    socket.on('stdin-change', ({ input: v }: { input: string }) => setInput(v));
    socket.on('execution-start', () => { resetRun(); setRunning(true); setPane('output'); });
    socket.on('execution-output', ({ type, data }: { type: string; data: string }) => (type === 'stderr' ? setError : setOutput)(p => p + data));
    socket.on('execution-complete', ({ output: o, error: e, stats: st }) => { setRunning(false); if (o) setOutput(o); if (e) setError(e); setStats(st || null); });
    socket.on('participants-update', setParticipants);
    socket.on('user-joined', ({ name: n }: { name: string }) => toast(`${n} joined`));
    socket.on('user-left', ({ name: n }: { name: string }) => { if (n) toast(`${n} left`); });
    socket.on('host-change', ({ hostSocketId }: { hostSocketId: string }) => { setHostId(hostSocketId); if (socket.id === hostSocketId) toast('You are the host now'); });
    socket.on('edit-mode-change', ({ allowEdit: a }: { allowEdit: boolean }) => setAllowEdit(a));
    socket.on('room-locked', () => setLocked(true));
    socket.on('room-unlocked', () => setLocked(false));
    socket.on('chat-message', (m: ChatMessage) => setMessages(p => [...p, m]));

    if (socket.connected) enter();
  }, [roomId, leave]);

  useEffect(() => () => leave(), [leave]);
  useEffect(() => { if (side) setRead(messages.length); }, [side, messages.length]);

  const emit = (event: string, payload?: unknown) => { if (connected) socketRef.current?.emit(event, payload); };

  const changeCode = (next: string) => {
    if (next === code) return;
    setCode(next);
    clearTimeout(pending.current);
    pending.current = setTimeout(() => socketRef.current?.emit('code-change', { code: next }), 300);
  };
  const changeLanguage = (id: string) => {
    if (id === language) return;
    clearTimeout(pending.current);
    const next = starterCode(id);
    setLanguage(id); setCode(next); setOutput(''); setError(''); setStats(null);
    emit('language-change', { language: id });
    emit('code-change', { code: next });
  };
  const changeInput = (v: string) => { setInput(v); emit('stdin-change', { input: v }); };

  const run = () => {
    if (!isHost || !connected || running) return;
    if (!code.trim()) { toast.error('There is no code to run yet.'); return; }
    clearTimeout(pending.current);
    emit('code-change', { code }); // never run a version older than what is on screen
    emit('run-code');
  };
  const runRef = useRef(run);
  useEffect(() => { runRef.current = run; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.defaultPrevented) { e.preventDefault(); runRef.current(); } };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  if (stage !== 'in') return <NamePrompt roomId={roomId} onJoin={join} onCancel={() => leave()} joining={stage === 'joining'} slow={slow} error={joinError} />;

  const unread = messages.length - read;
  const phase = running ? 'running' : stats ? 'done' : 'idle';
  const hostName = participants.find(p => p.socketId === hostId)?.name ?? 'the host';

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden">
      <AppToaster />
      <header className="relative z-30 flex h-16 shrink-0 items-center gap-2 border-b-2 border-line bg-panel px-3 sm:gap-3 sm:px-4">
        <div className="hidden sm:block"><Logo /></div>
        <LanguageSelector selected={language} onSelect={changeLanguage} short disabled={!canEdit} />
        <div role="group" aria-label="View" className="flex rounded-full border-2 border-line p-0.5">
          {([['code', 'Code', Code2], ['board', 'Whiteboard', PenLine]] as const).map(([id, label, Icon]) => (
            <button key={id} type="button" aria-pressed={tab === id} aria-label={label} onClick={() => setTab(id)}
              className={`label flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] ${tab === id ? 't-butter' : 'text-mute hover:text-ink'}`}>
              <Icon size={15} /><span className="hidden lg:inline">{label}</span>
            </button>
          ))}
        </div>
        <div className="flex-1" />
        <div className="hidden -space-x-1.5 xl:flex" aria-hidden="true">
          {participants.slice(0, 4).map(p => <span key={p.socketId} className="rounded-full"><Avatar name={p.name} /></span>)}
        </div>
        <div className="hidden sm:block"><CopyButton className="btn btn-line" showLabel label="Copy invite link" text={() => window.location.href} /></div>
        {isHost && (
          <Popover label="Room settings" align="right" width={290} role="dialog" triggerClass="btn btn-quiet w-10 px-0" trigger={<Settings2 size={17} />}>
            {() => (
              <>
                <Switch on={allowEdit} onChange={() => emit('toggle-edit', { allowEdit: !allowEdit })} label="Guests can edit" hint="Turn off to make the code read-only for them" />
                <Switch on={locked} onChange={() => emit(locked ? 'unlock-room' : 'lock-room')} label="Lock the room" hint="Nobody new can join, even with the link" />
              </>
            )}
          </Popover>
        )}
        <div className="hidden md:block"><ThemeToggle /></div>
        <button type="button" className="btn btn-quiet relative w-10 px-0" aria-pressed={side} aria-label={unread > 0 && !side ? `People and chat, ${unread} unread` : 'People and chat'} title="People and chat" onClick={() => setSide(s => !s)}>
          <MessageSquare size={17} />
          {unread > 0 && !side && <span className="absolute -right-0.5 -top-0.5 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[11px] font-semibold tabular-nums text-on-accent">{unread > 9 ? '9+' : unread}</span>}
        </button>
        {tab === 'code' && isHost && (
          <button type="button" className="btn btn-primary min-w-[44px] sm:min-w-[88px] sm:px-4" onClick={run} disabled={running || !connected} aria-label={running ? 'Running' : 'Run'}>
            {running ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} fill="currentColor" />}
            <span className="hidden sm:inline">{running ? 'Running' : 'Run'}</span>
          </button>
        )}
      </header>

      {!connected && (
        <p role="alert" className="shrink-0 border-b-2 border-line bg-raised px-4 py-2 text-sm text-warn">Connection lost. Reconnecting; changes you make now won&apos;t reach the room.</p>
      )}

      <div className="relative flex min-h-0 flex-1">
        <h1 className="sr-only">Room {roomId}</h1>
        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          {tab === 'code' ? (
            <Workspace
              pane={pane} onPane={setPane} outputDot={!!stats}
              editor={
                <section className="flex h-full flex-col bg-panel" aria-label="Shared code">
                  <header className="pane-head">
                    <h2 className="t-butter -rotate-1 rounded-md px-2.5 py-1 font-mono text-[13px] font-semibold">{lang.file}</h2>
                    <p className="truncate pr-2 text-xs text-mute">{canEdit ? `${participants.length} in the room${locked ? ', locked' : ''}` : connected ? `Read-only, set by ${hostName}` : 'Offline'}</p>
                  </header>
                  <div className="min-h-0 flex-1"><Editor language={language} code={code} onChange={changeCode} onRun={run} readOnly={!canEdit} /></div>
                </section>
              }
              input={<InputPanel value={input} onChange={changeInput} />}
              output={<OutputPanel phase={phase} output={output} error={error} stats={stats} idleHint={isHost ? undefined : <>{hostName} is the host and runs the code. The result will show up here for everyone.</>} />}
            />
          ) : (
            <div className="min-h-0 flex-1 lg:p-3"><Whiteboard socket={socketRef.current} roomId={roomId} /></div>
          )}
        </main>

        {side && (
          <aside aria-label="People and chat" className="absolute inset-0 z-20 flex flex-col border-line bg-panel sm:left-auto sm:w-80 sm:border-l-2 lg:static lg:my-3 lg:mr-3 lg:overflow-hidden lg:rounded-2xl lg:border-2">
            <header className="flex h-11 shrink-0 items-center justify-between pl-4 pr-1.5">
              <h2 className="label text-[15px]">People <span className="font-normal tabular-nums text-mute">{participants.length}</span></h2>
              <button type="button" className="btn btn-quiet w-10 px-0" onClick={() => setSide(false)} aria-label="Close people and chat"><X size={17} /></button>
            </header>
            <RoomPeople participants={participants} hostId={hostId} myId={myId} isHost={isHost} onKick={id => emit('kick-participant', { targetSocketId: id })} />
            <div className="px-4 pb-3 sm:hidden"><CopyButton className="btn btn-line w-full" showLabel label="Copy invite link" text={() => window.location.href} /></div>
            <h2 className="flex h-10 shrink-0 items-center label border-y-2 border-dashed border-hair px-4 text-[15px]">Chat</h2>
            <RoomChat messages={messages} onSend={m => emit('chat-message', { message: m })} myId={myId} disabled={!connected} />
          </aside>
        )}
      </div>
    </div>
  );
}

export default function RoomPage() {
  return <ErrorBoundary><RoomContent /></ErrorBoundary>;
}
