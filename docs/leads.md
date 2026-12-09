# Leads Management

On the desktop lead list, select the lead name to open its details. **Convert to client** and **Delete** are available directly on the row for eligible leads.

## Bulk Lead Selection and Deletion

The Leads list has row checkboxes, **Select all shown**, a selected count, **Clear selection**, and **Delete selected**, available in desktop and mobile layouts. Both layouts share the same selection. Select all covers only the current rendered list. Changing between My Leads and All Leads or refreshing to a changed list clears the selection.

To remove several leads, select their checkboxes, choose **Delete selected**, review the names/count, and confirm **Permanently delete selected**. Lead deletion does not delete a converted client or that client's invoices. Proposal and opportunity links to deleted leads follow the existing database unlinking behavior.

Owners/admins can delete selected leads in their company; team members can delete only their assigned leads in that company. Every selected ID is authorized before deletion. A missing or inaccessible record rejects the entire batch, and database failures roll back the transaction. Errors remain visible and preserve the selection for review/retry; controls are disabled while a request runs.

### Usage example

Open **Leads**, select two unwanted leads, and choose **Delete selected**. Cancel to keep them, or choose **Permanently delete selected** after reviewing the confirmation. Use **Clear selection** to start over, or **Select all shown** to select the current list. Converted clients and invoices remain after their source lead is deleted. Bulk requests support up to 10,000 selected records.
