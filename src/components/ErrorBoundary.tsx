/** Keeps a failure in one part of the page (such as code that could not be downloaded) from blanking the site. */
import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Shown in place of the children after a failure. */
  fallback: ReactNode;
  /** Called once a child has failed, so the page can hide what depends on it. */
  onFail?: () => void;
}

/** Shows `fallback` when a child fails to load or render. React itself logs the error to the console. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  override state = { failed: false };

  /** Switches to the fallback after a child has failed. */
  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** Tells the page about the failure. */
  override componentDidCatch() {
    this.props.onFail?.();
  }

  /** Renders the children, or the fallback after a failure. */
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
