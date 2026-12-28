'use client';

import { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <main className="grid min-h-[100dvh] place-items-center p-6">
          <div className="max-w-md">
            <h1 className="display text-6xl">This page crashed</h1>
            <p className="mt-4 text-mute">Code you wrote in the compiler is saved in this browser. Reload the page to pick up where you left off.</p>
            <p className="mt-3 break-words font-mono text-sm text-bad">{this.state.error?.message || 'Unknown error'}</p>
            <div className="mt-6 flex gap-2">
              <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Reload</button>
              <button type="button" className="btn btn-line" onClick={this.handleReset}>Try without reloading</button>
            </div>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
