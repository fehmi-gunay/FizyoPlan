import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { snoozeSus, susQueryKeys } from '../../api/sus.ts';
import { todayQueryKeys, type TodayResponse } from '../../api/today.ts';
import { messageForError } from '../../api/errorMessages.ts';
import { Alert } from '../../components/Alert.tsx';
import { Button, ButtonLink } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { toast } from '../../components/toastQueue.ts';
import { paths } from '../../routes.ts';
import { tr } from '../../strings/tr.ts';
import styles from './Sus.module.css';

const t = tr.sus.offer;

// The "Kullanılabilirlik anketi" card of TD-1 (ekranlar.md § 4 TD-1n, § 31.1, K-21). "Ankete başla" opens SU-1;
// "Sonra" hides the card until the next day (the server decides the day) and says so in a toast.
export function SusOfferCard() {
  const titleId = useId();
  const queryClient = useQueryClient();
  const later = useMutation({
    mutationFn: snoozeSus,
    onSuccess: () => {
      // The card goes at once: the Today answer says `susOffer: false` for the rest of the day
      queryClient.setQueryData<TodayResponse>(todayQueryKeys.today, (data) => (data ? { ...data, susOffer: false } : data));
      void queryClient.invalidateQueries({ queryKey: susQueryKeys.status });
      toast(tr.sus.toasts.later);
    },
  });

  return (
    <section aria-labelledby={titleId}>
      <Card>
      <div className={styles.offer}>
        <CardTitle id={titleId}>{t.title}</CardTitle>
        <p className={styles.offerText}>{t.text}</p>
        {later.isError ? (
          <Alert tone="danger" icon="error" title={messageForError(later.error).title} announce>
            {messageForError(later.error).text}
          </Alert>
        ) : null}
        <div className={styles.offerActions}>
          <ButtonLink variant="outline" icon="rate_review" href={paths.sus}>
            {t.start}
          </ButtonLink>
          <Button variant="text" isPending={later.isPending} onPress={() => later.mutate()}>
            {t.later}
          </Button>
        </div>
      </div>
      </Card>
    </section>
  );
}
