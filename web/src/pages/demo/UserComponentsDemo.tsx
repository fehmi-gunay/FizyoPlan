import { useState } from 'react';
import { Alert } from '../../components/Alert.tsx';
import { Badge, type BadgeVariant } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { CardTitle } from '../../components/CardTitle.tsx';
import { ChangeList } from '../../components/ChangeList.tsx';
import { DayCard, DayCardList } from '../../components/DayCard.tsx';
import { PageHeader } from '../../components/PageHeader.tsx';
import { ProgressBar } from '../../components/ProgressBar.tsx';
import { RatingScale } from '../../components/RatingScale.tsx';
import { WeekSwitcher } from '../../components/WeekSwitcher.tsx';
import styles from './UserComponentsDemo.module.css';

// TEMPORARY demo route of İP-45 (removed by the lead's request): every shared user-side component in its states.
const allBadges: BadgeVariant[] = [
  'pendingApproval', 'active', 'suspended', 'underReview', 'completed', 'terminated', 'risk', 'notCreated', 'done',
  'notDone', 'locked', 'rest', 'today', 'verified', 'expertPending', 'suitable', 'unsuitable', 'inactive',
  'firstLoginPending', 'loginSuccess', 'loginFailure',
];

function setAttr(name: string, value: string) {
  document.documentElement.setAttribute(name, value);
}

export function UserComponentsDemo() {
  const [pain, setPain] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<number | null>(8);
  const [sus, setSus] = useState<number | null>(null);
  const [week, setWeek] = useState(2);
  return (
    <div className={styles.page}>
      <div className={styles.tools}>
        {['light', 'dark', 'hc'].map((t) => (
          <Button key={t} variant="outline" onPress={() => setAttr('data-theme', t)}>{t}</Button>
        ))}
        {['100', '130'].map((t) => (
          <Button key={t} variant="outline" onPress={() => setAttr('data-text', t)}>Yazı {t}</Button>
        ))}
      </div>

      <h2>PageHeader</h2>
      <PageHeader
        title="Bugün, 7 Nisan Çarşamba"
        badge={<Badge variant="active" />}
        description="3. hafta, 3. gün · 4 egzersizden 1'i yapıldı"
        action={<Button>Planımın tamamı</Button>}
      />
      <PageHeader
        back={{ label: 'Bugün', href: '/_demo/user' }}
        title="Köprü kurma"
        description="Bel · Orta · 3. hafta, 3. gün"
      />
      <PageHeader title="Planınız askıda" badge={<Badge variant="suspended" />} description="22 Mart – 18 Nisan" />

      <h2>Badge</h2>
      <div className={styles.wrap}>
        {allBadges.map((v) => (
          <Badge key={v} variant={v} />
        ))}
      </div>

      <h2>Card, CardTitle</h2>
      <Card>
        <CardTitle>Bu hafta</CardTitle>
        <p>Kart içeriği</p>
      </Card>

      <h2>ProgressBar</h2>
      <Card>
        <ProgressBar value={9} max={14} label="Bu hafta" valueText="9 / 14 egzersiz · %64" />
      </Card>
      <Card>
        <ProgressBar value={0} max={20} label="Bu hafta" valueText="0 / 20 egzersiz · %0" />
      </Card>

      <h2>RatingScale 0-10 (ağrı boş, zorluk 8 + eşik uyarısı)</h2>
      <Card>
        <RatingScale label="Ağrı" min={0} max={10} value={pain} onChange={setPain} minText="0 hiç yok" maxText="10 dayanılmaz" />
        <RatingScale label="Zorluk" min={0} max={10} value={difficulty} onChange={setDifficulty} minText="0 çok kolay" maxText="10 yapamadım">
          {difficulty !== null && difficulty >= 7 ? (
            <Alert tone="warning" title="7 ve üstü planınızı durdurur.">Kaydederseniz plan askıya alınır.</Alert>
          ) : null}
        </RatingScale>
        <RatingScale label="Hata durumu" min={0} max={10} value={null} onChange={() => undefined} minText="0 hiç yok" maxText="10 dayanılmaz" error="Bir seçenek seçin." />
      </Card>

      <h2>RatingScale 1-5 (SUS)</h2>
      <Card>
        <p id="sus-q">4. Bu sistemi kullanabilmek için teknik destek gerekir.</p>
        <RatingScale
          labelledBy="sus-q"
          min={1}
          max={5}
          value={sus}
          onChange={setSus}
          minText="1 Hiç katılmıyorum"
          maxText="5 Tamamen katılıyorum"
          optionLabel={(n) => (n === 1 ? '1, Hiç katılmıyorum' : n === 5 ? '5, Tamamen katılıyorum' : String(n))}
        />
      </Card>

      <h2>WeekSwitcher</h2>
      <WeekSwitcher value={week} onChange={setWeek} range="5 – 11 Nisan" progress="20 egzersizden 8'i yapıldı" />
      <WeekSwitcher value={week} onChange={setWeek} />

      <h2>DayCard (yapıldı, yapılmadı, bekliyor, kilitli, gelecek, dinlenme, bugün, panel)</h2>
      <DayCardList label="Gün kartları">
        <DayCard
          title="Pazartesi · 5 Nisan"
          counter="3 / 4 yapıldı"
          rows={[
            { id: '1', name: 'Köprü kurma', region: 'Bel', status: 'done', detail: 'Ağrı 2, Zorluk 3', dose: '3 × 12', href: '#', linkLabel: 'Köprü kurma, 5 Nisan, yapıldı' },
            { id: '2', name: 'Kedi-deve', region: 'Bel', status: 'notDone', dose: '2 × 10', href: '#' },
            { id: '3', name: 'Çene çekme', region: 'Boyun', status: 'locked', dose: '3 × 8', href: '#' },
          ]}
        />
        <DayCard
          title="Çarşamba · 7 Nisan"
          counter="1 / 3 yapıldı"
          isToday
          rows={[
            { id: '1', name: 'Köprü kurma', region: 'Bel', status: 'done', detail: 'Ağrı 2, Zorluk 3', dose: '3 × 12', href: '#' },
            { id: '2', name: 'Uzun isimli bir egzersiz adı burada', region: 'Omuz', status: 'waiting', dose: '30 sn', href: '#' },
          ]}
        />
        <DayCard
          title="Cuma · 9 Nisan"
          counter="4 egzersiz"
          rows={[
            { id: '1', name: 'Köprü kurma', region: 'Bel', status: null, dose: '3 × 12' },
            { id: '2', name: 'Kedi-deve', region: 'Bel', status: null, dose: '2 × 10' },
          ]}
        />
        <DayCard title="Cumartesi · 10 Nisan" counter="" isRest rows={[]} />
        <DayCard
          title="1. gün (panel)"
          counter="2 egzersiz"
          rows={[
            { id: '1', name: 'Köprü kurma', region: 'Bel', status: 'done', detail: 'Ağrı 2, Zorluk 3', dose: '3 × 12', note: 'Dizim biraz ağrıdı.' },
          ]}
        />
      </DayCardList>

      <h2>ChangeList (kullanıcı ve panel)</h2>
      <ChangeList
        title="Planınızdaki değişiklikler"
        removedText="Plandan çıkarıldı"
        rows={[
          { id: '1', name: 'Köprü kurma', from: '3 × 12 tekrar', to: '2 × 8 tekrar', remaining: 'Kalan 7 gün' },
          { id: '2', name: 'Kedi-deve', from: '2 × 10 tekrar', to: null, remaining: 'Kalan 7 gün' },
        ]}
      />
      <ChangeList title="Onay bekleyen değişiklik" footnote="Diğer değerler aynı." rows={[{ id: '1', name: 'Zorluk eşiği', from: '9', to: '8' }]} />
    </div>
  );
}
