# Clients Management

The Clients module serves as your centralized customer relationship hub, storing all essential information about your customers and enabling personalized, efficient service delivery. Manage all client interactions and data from a single, comprehensive profile.

## Client Meaning In ClientWave

- `Client` means won business / active customer.
- Prospects should remain `Leads` until the deal is accepted.
- If a lead signs a proposal and you complete that proposal or convert it into a contract, ClientWave automatically creates or reuses the client record and links downstream invoicing to that client.
- Converted leads are preserved instead of deleted so reporting can still show where the customer came from.

On the desktop client list, select the client name to open the profile or use **Edit** on the row. Workspace owners can open **More actions** for client portal access and deletion.

## Client Profiles

### Essential Information
Every client profile includes:
- **Contact Details**: Names, addresses, phone numbers, email addresses
- **Company Information**: Business name, industry, size, structure
- **Relationship History**: All past projects and interactions
- **Preferences**: Communication styles, service preferences
- **Financial Data**: Payment history, credit status, preferred payment methods

### Profile Organization
- **Primary Contacts**: Key decision makers and influencers
- **Secondary Contacts**: Additional stakeholders and users
- **Emergency Contacts**: After-hours and urgent communication
- **Reference Contacts**: For testimonials and recommendations

## Creating New Clients

### Manual Entry Process
1. Navigate to **Clients > New Client**
2. Enter basic contact information
3. Add company details and industry
4. Upload relevant documents
5. Assign tags and categories
6. Set communication preferences

### Import Process
- Bulk upload from CSV files
- Import from other CRM systems
- Integration with marketing tools
- Website form submissions

## Contact Management

### Individual Contact Records
- **Personal Information**: Name, title, department, contact preferences
- **Communication History**: All interactions, calls, emails, meetings
- **Relationship Mapping**: How contacts relate to each other
- **Engagement Level**: Hot, warm, cold, dormant classifications

### Communication Preferences
- **Preferred Channels**: Email, phone, text, in-person
- **Timing Preferences**: Best times to contact
- **Frequency Limits**: Desired contact frequency
- **Opt-Out Options**: Communication restrictions

## Project History

### Complete Project Records
- **Past Projects**: All completed work with details
- **Current Projects**: Active engagements and status
- **Pending Proposals**: Outstanding estimates and quotes
- **Future Plans**: Anticipated upcoming work

### Performance Tracking
- **Quality Ratings**: Client satisfaction scores
- **Timeline Adherence**: On-time delivery statistics
- **Budget Management**: Actual vs. estimated costs
- **Issue Tracking**: Problems encountered and resolutions

## Communication Tools

### Interaction Logging
- **Call Logging**: Automatic integration with phone systems
- **Email Tracking**: Monitor all email correspondence
- **Meeting Notes**: Detailed records of in-person meetings
- **Task Assignment**: Follow-up items and responsibilities

### Automated Communication
- **Welcome Sequences**: Onboarding new clients
- **Project Updates**: Automatic progress reports
- **Renewal Reminders**: Contract and service renewals
- **Holiday Greetings**: Personalized seasonal messages

## Segmentation and Tagging

### Client Categories
- **Industry**: Construction, HVAC, plumbing, landscaping, etc.
- **Size**: Small business, mid-market, enterprise
- **Geography**: Service area and location
- **Revenue Potential**: High, medium, low value prospects

### Custom Tags
- **Service Needs**: Specific services they require
- **Decision Process**: Who makes decisions, approval process
- **Communication Style**: Formal, casual, technical, big-picture
- **Relationship Status**: New, established, champion, detractor

## Integration Capabilities

### CRM Integration
- **Salesforce**: Bidirectional contact synchronization
- **HubSpot**: Marketing and sales alignment
- **Microsoft Dynamics**: Enterprise-level integration
- **Custom APIs**: Third-party system connections

### Financial Systems
- **QuickBooks**: Sync client information with accounting
- **Stripe**: Payment information and history
- **PayPal**: Alternative payment method tracking
- **Bank Feeds**: Automatic transaction updates

## Client Portals

### Self-Service Features
- **Project Status**: Real-time visibility into work progress
- **Document Access**: Secure sharing of files and reports
- **Invoice Review**: View and pay invoices online
- **Communication Hub**: Direct messaging with your team

### Portal Customization
- **Branding**: Match your company identity
- **Feature Sets**: Enable appropriate functionality
- **Access Levels**: Control information visibility
- **Mobile Optimization**: Responsive design for all devices

## Communication Automation

### Follow-Up Sequences
- **New Project Acknowledgment**: Automatic confirmation
- **Milestone Notifications**: Progress updates
- **Completion Follow-Up**: Satisfaction surveys
- **Renewal Outreach**: Service continuation requests

### Behavioral Triggers
- **Low Engagement**: Re-engagement campaigns
- **High Value**: Increased attention protocols
- **Payment Issues**: Collections procedures
- **Complaints**: Escalation processes

## Data Privacy and Security

### Information Protection
- **GDPR Compliance**: European privacy regulation adherence
- **Data Encryption**: Secure storage and transmission
- **Access Controls**: Role-based permissions
- **Audit Trails**: Complete access and modification logs

### Consent Management
- **Marketing Permissions**: Opt-in/opt-out controls
- **Data Usage Rights**: Agreed-upon data usage
- **Retention Policies**: Automatic data deletion
- **Right to Deletion**: Customer request procedures

## Reporting and Analytics

### Client Metrics
- **Lifetime Value**: Total revenue from each client
- **Acquisition Cost**: Investment to acquire each client
- **Churn Rate**: Client loss percentage
- **Satisfaction Scores**: Service rating averages

### Relationship Health
- **Engagement Level**: Communication frequency and quality
- **Payment Behavior**: Payment timeliness and methods
- **Upsell Opportunities**: Expansion potential indicators
- **Referral Likelihood**: Net Promoter Score tracking

## Best Practices

- **Regular Updates**: Keep contact information current
- **Complete Documentation**: Record all interactions
- **Consistent Naming**: Standardize naming conventions
- **Permission Management**: Respect communication preferences
- **Data Hygiene**: Regular cleanup of outdated information
- **Security Awareness**: Protect sensitive information
- **Cross-Team Visibility**: Ensure relevant teams have access

## Troubleshooting

### Common Issues
- **Duplicate Records**: Merge procedures for duplicate entries
- **Import Errors**: Data format and validation issues
- **Integration Failures**: Connection and synchronization problems
- **Permission Issues**: Access control and security problems

## Support

For questions about client management, consult our [FAQ](./faq.md) or contact support at [support@clientwave.app](mailto:support@clientwave.app).

## Permanently Deleting a Client

The trash button remains available when a client has invoices, including clients converted from booking-form leads. Select it, review the confirmation, and choose **Permanently delete**.

The app deletes the client and their invoices, invoice lines, payment records, recurring schedules, portal account, and other client-owned records such as proposals and contracts. The operation is atomic: a failure rolls back the changes. The original converted lead is preserved and its link to the deleted client is cleared. The client's source does not change deletion behavior.

Deletion cannot be undone and removes the client's billing history from app reports. It does not refund external payment transactions. A network or server failure displays an error instead of silently doing nothing.

### Usage example

For a client created by converting a booking-form lead, open **Clients**, select the trash button next to that client, and confirm permanent deletion. You do not need to delete or void their invoices first. Their recurring schedules are removed along with their invoices; the original lead remains as a separate record.

## Bulk Client Selection and Deletion

The Clients list supports row checkboxes, **Select all shown**, a selected count, **Clear selection**, and **Delete selected**, following the Sitewide Users selection pattern. Selection is shared between desktop rows and mobile cards. Select all applies only to the current rendered list; changing between My Clients and All Clients or refreshing to a changed list clears selection.

Select the clients to remove, choose **Delete selected**, review the names/count and billing warning, then confirm **Permanently delete selected**. Each selected client and their invoices, payment records, recurring schedules, and other client-owned records are deleted. Original converted leads are retained and unlinked. External payments are not refunded.

Owners/admins may select clients in their company. Team members may delete only assigned clients in that same company. The server verifies every selected ID before changing records, and the entire batch rolls back on failure. An unavailable or reassigned record causes an error asking you to refresh; there is no partial batch deletion. Failed requests keep the selection so it can be reviewed or retried. Pending requests disable selection and repeated deletion.

### Usage example: delete imported test clients

Open **Clients**, choose My Clients or All Clients as needed, check the unwanted test clients (or **Select all shown**), and click **Delete selected**. Review the confirmation carefully because it also removes their billing records, then confirm. Unselected clients stay in the list. Bulk requests support up to 10,000 selected records.
