import { BranchesPage } from '../../src/pages/BranchesPage';
import { TablesPage } from '../../src/pages/TablesPage';
import { tag } from '../orders/shared';
import { runConventions } from './conventions';

// Flow section 5 conventions on the branch and table create forms. The other create forms (menu,
// category, food, custom order, registration) get their double-submit, nasty-text and offline cases
// inside their own flow folders; see coverage/flows.json.
const BRANCH_PREFIX = new RegExp(`autotest-${process.env.RH_RUN_ID}-cv-`);

runConventions({
  name: 'branch form',
  text: true,
  async setup(asRole, label) {
    const page = await asRole('ADMIN');
    const b = new BranchesPage(page);
    await b.goto();
    return {
      value: (n) => tag(`cv-${label}-${n}`),
      form: {
        page,
        open: () => b.openAdd(),
        fill: (v) => b.fillForm(v),
        submitButton: () => b.submitButton(),
        dialog: () => b.dialog().locator('form'),
        records: (v) => b.headings(v),
        post: /\/secure\/api\/v1\/branches$/,
      },
    };
  },
  async cleanup(asRole) {
    await new BranchesPage(await asRole('ADMIN')).deleteAll(BRANCH_PREFIX);
  },
});

runConventions({
  name: 'table form',
  text: false,
  async setup(asRole, label) {
    const page = await asRole('ADMIN');
    const branchId = await new BranchesPage(page).create(tag(`cv-${label}`));
    const t = new TablesPage(page);
    await t.goto(branchId);
    return {
      value: (n) => String(n),
      form: {
        page,
        open: () => t.openAdd(),
        fill: async (v) => { await t.numberInput().fill(v); await t.capacityInput().fill('4'); },
        submitButton: () => t.submitButton(),
        dialog: () => t.dialog().locator('form'),
        records: (v) => page.getByText(`Table ${v}`, { exact: true }),
        post: /\/branches\/\d+\/tables$/,
      },
    };
  },
  async cleanup(asRole) {
    await new BranchesPage(await asRole('ADMIN')).deleteAll(BRANCH_PREFIX);
  },
});
