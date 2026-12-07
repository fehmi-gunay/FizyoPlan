import { useQuery } from '@tanstack/react-query';
import { fetchCurrentSurvey, fetchSurveyOptions, surveyQueryKeys } from '../../api/survey.ts';
import { ErrorState } from '../../components/ErrorState.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { tr } from '../../strings/tr.ts';
import { SurveyForm } from './SurveyForm.tsx';
import styles from './SurveyPage.module.css';

const t = tr.survey;

// The form starts from this data and holds the user's answers: a refetch (focus, reconnect) must never replace it
const KEEP_ANSWERS = { staleTime: Infinity, refetchOnReconnect: false } as const;

// SV-1 "Sağlık anketi" (ekranlar.md § 5). KAPSAM § 4.3 K-3: the whole survey goes to the server only on the last step.
// The expert lists and the current survey (with the age) are loaded first; the form starts from them.
export function SurveyPage() {
  const options = useQuery({
    queryKey: surveyQueryKeys.options,
    queryFn: ({ signal }) => fetchSurveyOptions(signal),
    ...KEEP_ANSWERS,
  });
  const current = useQuery({
    queryKey: surveyQueryKeys.current,
    queryFn: ({ signal }) => fetchCurrentSurvey(signal),
    ...KEEP_ANSWERS,
  });

  // The error box only while there is nothing to show: a failed background refetch keeps the form and its answers
  const failed = !options.data && options.isError ? options : !current.data && current.isError ? current : null;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t.title}</h1>
        <p className={styles.intro}>{t.intro}</p>
      </header>
      {failed ? (
        // GE-1b / GE-1c in the place of the step area (ekranlar.md § 5.1)
        <ErrorState
          error={failed.error}
          onRetry={() => {
            if (!options.data) void options.refetch();
            if (!current.data) void current.refetch();
          }}
        />
      ) : options.data && current.data ? (
        <SurveyForm options={options.data} current={current.data} />
      ) : (
        <Loading>
          <div className={styles.skeleton}>
            <Skeleton width="40%" height="1.5rem" />
            <Skeleton height="0.5rem" />
            <Skeleton height="3rem" card />
            <Skeleton height="3rem" card />
          </div>
        </Loading>
      )}
    </div>
  );
}
