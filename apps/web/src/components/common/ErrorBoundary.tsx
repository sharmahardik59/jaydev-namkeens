import React from 'react';

interface State { hasError: boolean }

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch() {
    // Forward sanitized error to Firebase Crashlytics/Analytics web bridge
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-2xl">Something went wrong</h1>
          <p className="mt-2 text-sm opacity-75">Please refresh the page to continue working safely.</p>
          <button type="button" onClick={() => window.location.reload()} className="mt-4 rounded-xl px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: 'var(--jn-primary)' }}>
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
