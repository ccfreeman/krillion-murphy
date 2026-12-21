import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

/** Catches unexpected render errors and offers a reload instead of a blank screen. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Krillion Murphy crashed', error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="fixed inset-0 flex items-center justify-center bg-[#03070d] p-4 text-slate-100">
        <section className="pixel-box flex w-[min(92vw,480px)] flex-col items-center gap-5 p-6 text-center">
          <h1 className="font-pixel text-sm leading-relaxed">THE CURRENT CARRIED YOU AWAY</h1>
          <p className="text-xl text-white/75">Something went wrong in the deep water.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="font-pixel border-4 border-rose-300 bg-rose-500 px-6 py-3 text-xs tracking-wider text-slate-950 transition hover:bg-rose-400"
          >
            RESURFACE
          </button>
        </section>
      </main>
    );
  }
}
