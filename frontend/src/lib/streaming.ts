import { connectSocket } from './socket';
import type { ExecutionStats } from './types';

export interface StreamResult {
  output: string;
  error: string;
  stats: ExecutionStats;
}

interface Handlers {
  onStart: () => void;
  onStdout: (data: string) => void;
  onStderr: (data: string) => void;
  onComplete: (result: StreamResult) => void;
  onError: (message: string) => void;
}

// A sleeping server can take most of a minute to wake, so keep trying that long.
const CONNECT_LIMIT_MS = 60_000;

export function executeCodeStreaming(
  params: { language: string; code: string; input?: string },
  h: Handlers,
): { cleanup: () => void } {
  const socket = connectSocket();
  let sent = false;

  const send = () => {
    if (sent) return;
    sent = true;
    clearTimeout(timer);
    h.onStart();
    socket.emit('execute-code', params);
  };
  const onOutput = ({ type, data }: { type: string; data: string }) => {
    if (type === 'stdout') h.onStdout(data);
    else if (type === 'stderr') h.onStderr(data);
  };
  const onComplete = (result: StreamResult) => { cleanup(); h.onComplete(result); };
  const fail = (message: string) => { cleanup(); h.onError(message); };
  const onServerError = ({ message }: { message: string }) => fail(message || 'The server could not run this code.');
  const onDisconnect = () => { if (sent) fail('The connection dropped before your program finished.'); };

  const timer = setTimeout(() => fail('The code runner did not answer.'), CONNECT_LIMIT_MS);

  function cleanup() {
    clearTimeout(timer);
    socket.off('connect', send);
    socket.off('disconnect', onDisconnect);
    socket.off('execution-output', onOutput);
    socket.off('execution-complete', onComplete);
    socket.off('execution-error', onServerError);
  }

  socket.on('disconnect', onDisconnect);
  socket.on('execution-output', onOutput);
  socket.on('execution-complete', onComplete);
  socket.on('execution-error', onServerError);

  if (socket.connected) send();
  else socket.on('connect', send);

  return { cleanup };
}
