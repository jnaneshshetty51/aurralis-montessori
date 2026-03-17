import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-rose-50 flex items-center justify-center p-8">
                    <div className="max-w-md w-full bg-white rounded-3xl p-10 shadow-xl shadow-rose-500/10 border border-rose-100 flex flex-col items-center text-center">
                        <div className="w-16 h-16 bg-rose-100 rounded-2xl flex items-center justify-center mb-6">
                            <span className="text-3xl">⚠️</span>
                        </div>
                        <h2 className="text-2xl font-serif font-bold text-brand-charcoal mb-3">Something went wrong</h2>
                        <p className="text-brand-charcoal/60 text-sm font-medium mb-6 leading-relaxed">
                            An unexpected error occurred. This is often caused by a database connection issue.
                        </p>
                        <div className="w-full bg-brand-cream/50 rounded-2xl p-4 mb-8 text-left overflow-auto max-h-40">
                            <p className="text-xs font-mono text-rose-600 break-words font-bold">
                                {this.state.error?.toString()}
                            </p>
                        </div>
                        <button
                            onClick={() => window.location.reload()}
                            className="px-8 py-3 bg-brand-charcoal text-white rounded-2xl font-bold hover:bg-brand-charcoal/90 transition-all shadow-lg"
                        >
                            Reload Application
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
