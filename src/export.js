// export.js — CSV export and clipboard utilities

export function exportCSV(leads) {
    const headers = [
        'Score',
        'Level',
        'Business Name',
        'Category',
        'Address',
        'Phone',
        'Website',
        'CMS',
        'Mobile Speed',
        'Desktop Speed',
        'SSL',
        'Issues',
    ];

    const rows = leads.map(lead => {
        const audit = lead.audit || {};
        return [
            lead.score || 0,
            lead.scoreLevel || 'unknown',
            lead.name,
            lead.category,
            `"${(lead.address || '').replace(/"/g, '""')}"`,
            lead.phone,
            lead.website || 'None',
            audit.isWordPress ? 'WordPress' : (lead.website ? 'Custom' : 'None'),
            audit.mobile?.score ?? '-',
            audit.desktop?.score ?? '-',
            audit.ssl ? 'Yes' : (lead.website ? 'No' : '-'),
            `"${(lead.reasons || []).join('; ').replace(/"/g, '""')}"`,
        ];
    });

    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `leads_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

export function copyToClipboard(text) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
}
