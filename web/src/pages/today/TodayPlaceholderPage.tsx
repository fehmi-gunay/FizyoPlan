import { tr } from '../../strings/tr.ts';

// TEMPORARY: the user's home until TD-1 "Bugün" is built in İP-12b, which replaces this file.
export function TodayPlaceholderPage() {
  return <h1>{tr.today.title}</h1>;
}
