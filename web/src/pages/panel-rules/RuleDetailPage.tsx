import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { approveRule, fetchRule, ruleQueryKeys, type Rule } from '../../api/panel-rules.ts';
import { isApiError } from '../../api/client.ts';
import { Alert } from '../../components/Alert.tsx';
import { Badge } from '../../components/Badge.tsx';
import { BackLink } from '../../components/BackLink.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { ChangeList } from '../../components/ChangeList.tsx';
import { ErrorState } from '../../components/ErrorState.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { DetailLayout, InfoCard, type InfoItem } from '../../components/panel/DetailLayout.tsx';
import { Loading, Skeleton } from '../../components/Skeleton.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { useSession } from '../../session/useSession.ts';
import { tr } from '../../strings/tr.ts';
import { pendingChanges } from './ruleChanges.ts';
import styles from './RuleDetailPage.module.css';
import { RuleNotFound } from './RuleNotFound.tsx';
import {
  appliesToValue,
  draftEffect,
  formatDate,
  isRuleNotFound,
  limitText,
  ruleEditHref,
  typeName,
  valuesSummary,
} from './ruleText.ts';

const t = tr.panelRules.detail;
const info = t.info;

function valueItems(rule: Rule): InfoItem[] {
  if (rule.type === 'threshold') {
    return [
      { label: t.fields.painThreshold, value: rule.values.painThreshold },
      { label: t.fields.difficultyThreshold, value: rule.values.difficultyThreshold },
    ];
  }
  if (rule.type === 'red_flag') {
    return [{ label: t.fields.symptom, value: rule.values.symptom.label }];
  }
  const { appliesTo, limits } = rule.values;
  return [
    {
      label: t.fields.condition,
      value: t.conditionValue(tr.panelRules.appliesToKinds[appliesTo.kind], appliesToValue(appliesTo)),
    },
    { label: t.fields.maxSets, value: limitText(limits.maxSets) },
    { label: t.fields.maxReps, value: limitText(limits.maxReps) },
    {
      label: t.fields.maxDuration,
      value: limits.maxDurationSeconds === null ? limitText(null) : t.seconds(limits.maxDurationSeconds),
    },
  ];
}

function approvalItems(rule: Rule): InfoItem[] {
  const items: InfoItem[] = [
    { label: info.status, value: <Badge variant={rule.approved ? 'verified' : 'expertPending'} /> },
  ];
  // The version the plans use now, when it is not this one
  if (!rule.approved) {
    items.push({
      label: info.inForce,
      value: rule.inForce.isDraft
        ? t.inForceDraftValue(rule.inForce.version)
        : t.inForceValue(
            rule.inForce.version,
            tr.panelRules.personAt(
              rule.inForce.approvedBy?.displayName ?? '',
              rule.inForce.approvedAt ? formatDate(rule.inForce.approvedAt) : '',
            ),
          ),
    });
  }
  if (rule.approved && rule.approvedBy && rule.approvedAt) {
    items.push(
      { label: info.approvedBy, value: rule.approvedBy.displayName },
      { label: info.approvedAt, value: formatDate(rule.approvedAt) },
    );
  }
  items.push(
    { label: info.version, value: rule.version },
    { label: info.savedBy, value: tr.panelRules.personAt(rule.savedBy.displayName, formatDate(rule.savedAt)) },
  );
  return items;
}

function DetailSkeleton() {
  return (
    <div className={styles.page}>
      <BackLink href={paths.panel.clinicalRules}>{t.back}</BackLink>
      <Loading>
        <div className={styles.skeleton}>
          <Skeleton width="60%" height="2.25rem" />
          <Skeleton width="30%" height="1.5rem" />
          <div className={styles.skeletonBody}>
            <div className={styles.skeletonMain}>
              <Skeleton height="8rem" card />
              <Skeleton height="8rem" card />
            </div>
            <Skeleton height="12rem" card />
          </div>
        </div>
      </Loading>
    </div>
  );
}

// XP-8 "Klinik kural ayrıntısı" (ekranlar.md § 23): read-only; the expert approves the newest version here (K-18).
export function RuleDetailPage() {
  const { ruleId = '' } = useParams();
  const [params] = useSearchParams();
  const versionParam = Number(params.get('version'));
  const version = Number.isInteger(versionParam) && versionParam >= 1 ? versionParam : undefined;
  const queryClient = useQueryClient();
  const role = useSession().data?.user?.role;
  const [approveError, setApproveError] = useState<unknown>(null);

  const queryKey = ruleQueryKeys.detail(ruleId, version);
  const rule = useQuery({ queryKey, queryFn: ({ signal }) => fetchRule(ruleId, version, signal) });

  // An older version (`?version=`) can only be read: "Onayla" shows on the newest version alone
  const newestRule = useQuery({
    queryKey: ruleQueryKeys.detail(ruleId),
    queryFn: ({ signal }) => fetchRule(ruleId, undefined, signal),
    enabled: version !== undefined,
  });

  const approve = useMutation({
    mutationFn: (current: Rule) => approveRule(current.ruleKey, current.version),
    onSuccess: (approved) => {
      setApproveError(null);
      queryClient.setQueryData(queryKey, approved);
      void queryClient.invalidateQueries({ queryKey: ruleQueryKeys.all, refetchType: 'none' });
      toast(t.approved);
      // Focus goes to the h1 (ekranlar.md § 23.1)
      const heading = document.querySelector<HTMLElement>('main h1');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    },
    onError: (error) => {
      setApproveError(error);
      // The newest version is shown again, so the expert reads what changed before approving
      void rule.refetch();
    },
  });

  if (rule.isError && isRuleNotFound(rule.error)) return <RuleNotFound />;
  if (rule.isError && !rule.data) {
    return (
      <div className={styles.page}>
        <BackLink href={paths.panel.clinicalRules}>{t.back}</BackLink>
        <ErrorState error={rule.error} onRetry={() => void rule.refetch()} />
      </div>
    );
  }
  if (!rule.data) return <DetailSkeleton />;

  const data = rule.data;
  const isExpert = role === 'expert';
  const isNewest = version === undefined || newestRule.data?.version === data.version;
  const showApprove = isExpert && !data.approved && isNewest;
  const changes = !data.approved && !data.inForce.isDraft ? pendingChanges(data) : { rows: [], sameOthers: false };

  const actions = (
    <div className={styles.actions}>
      {showApprove ? (
        <Button
          icon="verified"
          isPending={approve.isPending}
          pendingText={t.approving}
          onPress={() => approve.mutate(data)}
        >
          {t.approve}
        </Button>
      ) : null}
      {/* DECISION: "Düzenle" is the main button when it is the only action — design § 23 names no style for it;
          KAPSAM silent; the page has one main action either way */}
      <ButtonLink href={ruleEditHref(data.ruleKey)} variant={showApprove ? 'outline' : 'primary'} icon="edit">
        {t.edit}
      </ButtonLink>
    </div>
  );

  const approveMessage =
    isApiError(approveError) && approveError.code === 'ERR_VERSION_CONFLICT'
      ? t.approveConflict
      : isApiError(approveError) && approveError.code === 'ERR_INVALID_STATE'
        ? t.approveInvalidState
        : null;

  return (
    <div className={styles.page}>
      <PageHeader
        back={{ label: t.back, href: paths.panel.clinicalRules }}
        title={data.description}
        badge={<Badge variant={data.approved ? 'verified' : 'expertPending'} />}
        description={t.versionLine(typeName(data.type), data.version)}
        action={actions}
      />

      {approveError && !approveMessage ? (
        <ErrorState error={approveError} />
      ) : approveMessage ? (
        <Alert tone="warning" title={approveMessage.title} announce>
          {approveMessage.text}
        </Alert>
      ) : null}

      {!data.approved ? (
        data.inForce.isDraft ? (
          <Alert tone="warning" icon="pending" title={t.statusBoxes.neverApproved.title}>
            <p>{t.statusBoxes.neverApproved.text(draftEffect(data))}</p>
            {role === 'admin' ? <p>{t.statusBoxes.adminNote}</p> : null}
          </Alert>
        ) : (
          <Alert tone="warning" icon="pending" title={t.statusBoxes.pendingVersion.title}>
            <p>
              {t.statusBoxes.pendingVersion.text(
                data.inForce.version,
                valuesSummary({ ...data, values: data.inForce.values } as Rule),
              )}
            </p>
            {role === 'admin' ? <p>{t.statusBoxes.adminNote}</p> : null}
          </Alert>
        )
      ) : null}

      <DetailLayout
        main={
          <>
            {changes.rows.length > 0 ? (
              <ChangeList
                title={t.pendingChanges}
                rows={changes.rows}
                footnote={changes.sameOthers ? t.otherValuesSame : undefined}
              />
            ) : null}
            <InfoCard title={t.values} items={valueItems(data)} />
            <p className={styles.sentence}>{t.sentences[data.type]}</p>
          </>
        }
        aside={<InfoCard title={t.approvalCard} items={approvalItems(data)} />}
      />
    </div>
  );
}
