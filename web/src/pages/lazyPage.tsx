import { lazy, Suspense, type ComponentType } from 'react';
import { PageSkeleton } from '../components/Skeleton.tsx';

// A page loaded on first visit (one chunk per page file): while the chunk comes, the GE-1 loading skeleton stands in
// the shell. `lazyPage(() => import('./X.tsx'), 'X')` gives back the page component with its own props.
export function lazyPage<K extends string, P extends object>(
  load: () => Promise<Record<K, ComponentType<P>>>,
  name: K,
): ComponentType<P> {
  const Page = lazy(() => load().then((module) => ({ default: module[name] as ComponentType<P> })));
  return function LazyPage(props: P) {
    return (
      <Suspense fallback={<PageSkeleton />}>
        <Page {...(props as P & React.JSX.IntrinsicAttributes)} />
      </Suspense>
    );
  };
}
