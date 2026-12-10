import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { isApiError } from '../../api/client.ts';
import { exerciseQueryKeys, fetchContraindicationOptions, fetchExercise } from '../../api/panel-exercises.ts';
import { BackLink } from '../../components/BackLink.tsx';
import { ButtonLink } from '../../components/Button.tsx';
import { EmptyState } from '../../components/EmptyState.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { tr } from '../../strings/tr.ts';
import { parseId } from './addresses.ts';
import { ExerciseForm } from './ExerciseForm.tsx';
import { listHref } from './listMemory.ts';

const f = tr.panelExercises.form;

// The form starts from this data and holds what is typed: a refetch (reconnect) must never replace it
const KEEP_TYPED = { staleTime: Infinity, refetchOnReconnect: false, refetchOnWindowFocus: false } as const;

// XP-4 "Egzersiz formu": XP-4b (new) and XP-4a (edit). The data loads first, then the form starts from it.
export function ExerciseFormPage({ mode }: { mode: 'new' | 'edit' }) {
  const params = useParams();
  const id = mode === 'edit' ? parseId(params.exerciseId) : null;
  const editing = mode === 'edit';

  const options = useQuery({
    queryKey: exerciseQueryKeys.options,
    queryFn: ({ signal }) => fetchContraindicationOptions(signal),
    ...KEEP_TYPED,
  });
  const current = useQuery({
    queryKey: exerciseQueryKeys.edit(id ?? 0),
    queryFn: ({ signal }) => fetchExercise(id ?? 0, undefined, signal),
    enabled: editing && id !== null,
    // The form always opens on the version that is current now (K-16 conflict check compares with it)
    gcTime: 0,
    ...KEEP_TYPED,
  });

  const notFound = editing && (id === null || (current.isError && isApiError(current.error) && current.error.code === 'ERR_NOT_FOUND'));
  if (notFound) {
    return (
      <EmptyState
        headingLevel={1}
        icon="search_off"
        title={tr.ge2.notFound.title}
        text={tr.ge2.notFound.text}
        action={<ButtonLink href={listHref()}>{tr.panelExercises.detail.backToList}</ButtonLink>}
      />
    );
  }

  const backHref = listHref();
  const backLabel = f.backNew;
  const failed = !options.data && options.isError ? options : editing && !current.data && current.isError ? current : null;

  if (failed) {
    return (
      <>
        <BackLink href={backHref}>{backLabel}</BackLink>
        <ErrorState
          error={failed.error}
          onRetry={() => {
            if (!options.data) void options.refetch();
            if (editing && !current.data) void current.refetch();
          }}
        />
      </>
    );
  }

  if (!options.data || (editing && !current.data)) {
    return (
      <>
        <BackLink href={backHref}>{backLabel}</BackLink>
        <Loading>
          <div style={{ display: 'grid', gap: 'var(--space12)', maxWidth: '42.5rem' }}>
            <Skeleton width="45%" height="2.25rem" />
            <Skeleton height="3rem" card />
            <Skeleton height="3rem" card />
            <Skeleton height="3rem" card />
            <Skeleton height="7.5rem" card />
          </div>
        </Loading>
      </>
    );
  }

  // Keyed by the version: a form never carries typed values over to another exercise
  return (
    <ExerciseForm
      key={current.data ? `${current.data.id}-${current.data.version}` : 'new'}
      exercise={current.data ?? null}
      contraindicationOptions={options.data}
    />
  );
}
