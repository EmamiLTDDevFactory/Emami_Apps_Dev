'use strict';

// Migration 7.16-intake: the acknowledgement e-mail before and after (only a body still equal to ACK_OLD is replaced).
const ACK_OLD = 'Dear {{ticket.requester.name}},<br><br>Thank you for writing in. Your request is logged as ticket {{ticket.id}}, and someone from the helpdesk team will reply to you, normally within one working day.<br><br>When you write about this issue again, please keep the ticket number in the subject line so your message reaches the same ticket.<br><br>Regards,<br>Emami Service Desk';

const row = (label, value) => `<tr><td style="padding:4px 12px 4px 0;color:#6b6478;white-space:nowrap">${label}</td><td style="padding:4px 0"><b>${value}</b></td></tr>`;

const ACK_NEW = [
    'Dear {{ticket.requester.name}},<br><br>',
    'Thank you for contacting the {{helpdesk_name}}. We have logged your {{ticket.type_lower}} and it is now with the right team.<br><br>',
    '<table style="border-collapse:collapse;font-size:14px">',
    row('Ticket number', '{{ticket.ref}}'),
    row('Subject', '{{ticket.subject}}'),
    row('Type', '{{ticket.type}}'),
    row('Service desk', '{{ticket.desk}}'),
    row('Category', '{{ticket.category}}'),
    row('Priority', '{{ticket.priority}}'),
    row('Assigned team', '{{ticket.group.name}}'),
    row('First response by', '{{ticket.first_response_due}}'),
    row('Target resolution by', '{{ticket.resolution_due}}'),
    '</table><br>',
    'To add information or a screenshot, simply reply to this e-mail and keep <b>[#{{ticket.id}}]</b> in the subject so it reaches the same ticket. ',
    'You can also check the status any time: {{ticket.portal_url}}<br><br>',
    'Regards,<br>{{helpdesk_name}}',
].join('');

/** Labels for the record types (the acknowledgement and the self-service screens). */
const RECORD_CLASS_LABEL = {
    INCIDENT: 'Incident', SERVICE_REQUEST: 'Service request', ACCESS_REQUEST: 'Access request', CHANGE: 'Change request', PROBLEM: 'Problem',
    QUERY: 'Query', ENHANCEMENT: 'Enhancement', DEFECT: 'Defect', TASK: 'Task', RISK: 'Risk',
};

module.exports = { ACK_NEW, ACK_OLD, RECORD_CLASS_LABEL };
