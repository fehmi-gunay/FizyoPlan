import { paths } from '../../routes.ts';
import type { AreaRoutes } from '../areaRoutes.ts';
import { lazyPage } from '../lazyPage.tsx';

const RuleDetailPage = lazyPage(() => import('./RuleDetailPage.tsx'), 'RuleDetailPage');
const RuleFormPage = lazyPage(() => import('./RuleFormPage.tsx'), 'RuleFormPage');
const RulesPage = lazyPage(() => import('./RulesPage.tsx'), 'RulesPage');

// XP-5 clinical rules, XP-8 rule detail, XP-6 rule form (expert and admin, panel shell)
export const routes: AreaRoutes = {
  panel: [
    { path: paths.panel.clinicalRules, element: <RulesPage /> },
    { path: paths.panel.clinicalRuleNew, element: <RuleFormPage mode="new" /> },
    { path: paths.panel.clinicalRuleDetail, element: <RuleDetailPage /> },
    { path: paths.panel.clinicalRuleEdit, element: <RuleFormPage mode="edit" /> },
  ],
};
