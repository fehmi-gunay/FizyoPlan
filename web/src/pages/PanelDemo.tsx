// TEMPORARY demo of the panel shared components (İP-44). Removed after the page test.
import { useState } from 'react';
import type { SortDescriptor } from 'react-aria-components';
import { Button } from '../components/Button.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { Segmented } from '../components/Segmented.tsx';
import { TextField } from '../components/TextField.tsx';
import { DataTable, TableCaption, TableMutedText, TableNameLink, TableNameText } from '../components/panel/DataTable.tsx';
import { DetailLayout, InfoCard } from '../components/panel/DetailLayout.tsx';
import { FilterBar, FilterChips, FilterSearch } from '../components/panel/FilterBar.tsx';
import { FormActions, FormPage, FormSection } from '../components/panel/FormPage.tsx';
import { Pagination } from '../components/panel/Pagination.tsx';
import { SelectField } from '../components/panel/SelectField.tsx';
import { StatTile, StatTileGrid } from '../components/panel/StatTile.tsx';
import { useUnsavedChangesGuard } from '../components/panel/useUnsavedChangesGuard.tsx';
import { VersionConflictAlert } from '../components/panel/VersionConflictAlert.tsx';

interface Item {
  id: string;
  name: string;
  region: string;
  difficulty: string;
  version: number;
  status: string;
  linked: boolean;
}

const regions = ['Bel', 'Boyun', 'Omuz', 'Diz'];
const all: Item[] = Array.from({ length: 128 }, (_, i) => ({
  id: String(i),
  name: `Egzersiz ${String(i + 1).padStart(3, '0')}`,
  region: regions[i % 4],
  difficulty: ['Kolay', 'Orta', 'Zor'][i % 3],
  version: (i % 4) + 1,
  status: i % 9 === 0 ? 'Uzman onayı bekliyor' : 'Onaylı',
  linked: i % 5 !== 4,
}));

export function PanelDemo() {
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState('');
  const [chip, setChip] = useState('all');
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortDescriptor>({ column: 'name', direction: 'ascending' });
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [formRegion, setFormRegion] = useState('');
  const guard = useUnsavedChangesGuard(dirty);

  const filtered = all
    .filter((item) => item.name.toLowerCase().includes(search.toLowerCase()))
    .filter((item) => region === '' || item.region === region)
    .filter((item) => chip === 'all' || (chip === 'pending' ? item.status !== 'Onaylı' : item.status === 'Onaylı'));
  const sorted = [...filtered].sort((a, b) => {
    const k = sort.column === 'updated' ? 'version' : 'name';
    const r = String(a[k]).localeCompare(String(b[k]), 'tr', { numeric: true });
    return sort.direction === 'descending' ? -r : r;
  });
  const pageCount = Math.max(1, Math.ceil(sorted.length / 20));
  const current = Math.min(page, pageCount);
  const rows = sorted.slice((current - 1) * 20, current * 20);
  const hasFilters = search !== '' || region !== '' || chip !== 'all';
  const clear = () => {
    setSearch('');
    setRegion('');
    setChip('all');
    setPage(1);
  };

  return (
    <div style={{ display: 'grid', gap: '2rem' }}>
      {guard.dialog}
      <h1>Panel components demo</h1>

      <section>
        <h2>List pattern</h2>
        <Button variant="outline" onPress={() => setLoading(!loading)}>
          Toggle loading
        </Button>
        <FilterBar hasActiveFilters={hasFilters} onClear={clear} resultAnnouncement={`${filtered.length} egzersiz`}>
          <FilterSearch
            label="Egzersiz ara"
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
          <SelectField
            variant="filter"
            label="Bölge"
            value={region}
            onChange={(v) => {
              setRegion(v === 'all' ? '' : v);
              setPage(1);
            }}
            options={[{ value: 'all', label: 'Tümü' }, ...regions.map((r) => ({ value: r, label: r }))]}
            placeholder="Tümü"
          />
          <FilterChips
            label="Onay durumu"
            value={chip}
            onChange={(v) => {
              setChip(v);
              setPage(1);
            }}
            options={[
              { id: 'all', label: 'Tümü' },
              { id: 'pending', label: 'Onay bekleyen', count: all.filter((i) => i.status !== 'Onaylı').length },
              { id: 'ok', label: 'Onaylı' },
            ]}
          />
        </FilterBar>
        {!loading && rows.length === 0 ? (
          <EmptyState
            icon="search_off"
            title="Bu filtrelere uyan egzersiz yok."
            text="Aramayı ya da filtreleri değiştirip tekrar deneyin."
            action={<Button variant="outline" onPress={clear}>Filtreleri temizle</Button>}
          />
        ) : (
          <DataTable
            caption="Egzersizler, ada göre sıralı"
            loading={loading}
            rows={rows}
            getRowKey={(r) => r.id}
            sortDescriptor={sort}
            onSortChange={setSort}
            columns={[
              {
                id: 'name',
                header: 'Ad',
                sortable: true,
                rowHeader: true,
                render: (r) => (r.linked ? <TableNameLink href="#">{r.name}</TableNameLink> : <TableNameText>{r.name}</TableNameText>),
              },
              { id: 'region', header: 'Bölge', render: (r) => r.region },
              { id: 'difficulty', header: 'Zorluk', render: (r) => r.difficulty },
              {
                id: 'status',
                header: 'Onay',
                render: (r) => (
                  <>
                    {r.status}
                    {r.version === 2 ? <TableCaption>Şifre yanlış</TableCaption> : null}
                  </>
                ),
              },
              { id: 'version', header: 'Sürüm', align: 'end', render: (r) => r.version },
              {
                id: 'updated',
                header: 'Güncellendi',
                sortable: true,
                render: (r) => (r.version === 3 ? <TableMutedText>İncelenmedi</TableMutedText> : '26 Şubat 2027'),
              },
            ]}
            renderCard={(r) => (
              <>
                {r.linked ? <TableNameLink href="#">{r.name}</TableNameLink> : <TableNameText>{r.name}</TableNameText>}
                <span>{`${r.region} · ${r.difficulty} · Sürüm ${r.version}`}</span>
                <span>{r.status}</span>
              </>
            )}
          />
        )}
        {rows.length > 0 ? (
          <Pagination
            summary={`${(current - 1) * 20 + 1}–${(current - 1) * 20 + rows.length} / ${filtered.length} egzersiz`}
            page={current}
            pageCount={pageCount}
            onPageChange={setPage}
          />
        ) : null}
      </section>

      <section>
        <h2>Detail pattern</h2>
        <DetailLayout
          main={<div style={{ minHeight: '10rem', background: 'var(--surfaceVariant)', borderRadius: 8 }}>Main column</div>}
          aside={
            <>
              <InfoCard
                title="Bilgiler"
                items={[
                  { label: 'Bölge', value: 'Bel' },
                  { label: 'Zorluk', value: 'Orta' },
                  { label: 'Uygun olmadığı rahatsızlıklar', value: 'Yok' },
                ]}
              />
              <InfoCard
                title="Onay ve sürüm"
                items={[
                  { label: 'Onay durumu', value: 'Onaylı' },
                  { label: 'Onay tarihi', value: '26 Şubat 2027' },
                ]}
              />
            </>
          }
        />
      </section>

      <section>
        <h2>Form pattern</h2>
        <label>
          <input type="checkbox" checked={dirty} onChange={(e) => setDirty(e.target.checked)} /> Form changed (try the menu / back)
        </label>
        <FormPage>
          {conflict ? (
            <VersionConflictAlert
              title="Bu egzersiz siz düzenlerken değişti."
              href="#"
              linkText="3. sürümü yeni sekmede aç"
            >
              Kerem Aydın bugün 09:41'de 3. sürümü kaydetti. Yazdıklarınız duruyor.
            </VersionConflictAlert>
          ) : null}
          <FormSection title="Temel bilgiler">
            <TextField label="Ad" />
            <SelectField label="Bölge" value={formRegion} onChange={setFormRegion} placeholder="Seçin" options={regions.map((r) => ({ value: r, label: r }))} />
            <Segmented
              label="Zorluk"
              value=""
              onChange={() => undefined}
              options={[
                { value: 'e', label: 'Kolay' },
                { value: 'm', label: 'Orta' },
              ]}
            />
          </FormSection>
          <FormSection title="Doz sınırları" description="Plan bu sınırların dışına çıkamaz.">
            <TextField label="Set sayısı" />
          </FormSection>
          <FormActions>
            <Button variant="text">Vazgeç</Button>
            <Button onPress={() => setConflict(true)}>Kaydet</Button>
          </FormActions>
        </FormPage>
      </section>

      <section>
        <h2>Number boxes</h2>
        <StatTileGrid>
          <StatTile title="Aktif plan" value="1.204" description="Bugün itibarıyla" link={<a href="#">Planları gör</a>} />
          <StatTile title="Ortalama SUS" value="%90,3" description="n ≥ 15 olunca anlamlı" />
          <StatTile title="İncelenen plan" emptyText="Henüz yok" description="Henüz incelenen plan yok." />
          <StatTile title="Bekleyen" value="0" description="0 bir değerdir" />
        </StatTileGrid>
      </section>
    </div>
  );
}
