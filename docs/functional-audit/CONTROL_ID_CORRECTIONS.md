# Functional control inventory ID corrections

Date: 2 January 2027
PR: #129

The pre-existing inventory contained two duplicate IDs in the AI Marketing & CRM section. The original IDs remain attached to the earlier controls at source line 207. The later Owner review actions at source line 247 have been assigned unique IDs without changing their selectors, descriptions, platform status, or evidence status:

- `PAC-BUTTON-CRM-0005` → `PAC-BUTTON-CRM-0016` for approving an Owner-reviewed AI response draft.
- `PAC-BUTTON-CRM-0006` → `PAC-BUTTON-CRM-0017` for rejecting an Owner-reviewed AI response draft.

No control was marked PASS. All inventory rows remain at their previously recorded status. The inventory currently has 786 records and 786 unique stable IDs as of the current PR #129 head after purchase-filter and dashboard drill-down controls were registered and the duplicate vehicle-mix entry was removed.
