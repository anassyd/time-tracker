import { Toaster as Sonner } from 'sonner';
import type { ToasterProps } from 'sonner';
import type { CSSProperties } from 'react';

/** shadcn Sonner wrapper with glass styling; the theme comes from the app ThemeProvider (no next-themes). */
export function Toaster(props: ToasterProps): React.JSX.Element {
  return (
    <Sonner
      className="toaster group"
      style={
        {
          '--normal-bg': 'var(--glass-strong-bg)',
          '--normal-text': 'var(--foreground)',
          '--normal-border': 'var(--glass-border)',
          '--border-radius': '14px',
        } as CSSProperties
      }
      toastOptions={{ classNames: { toast: 'backdrop-blur-xl shadow-lg' } }}
      {...props}
    />
  );
}
