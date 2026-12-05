const escapeMarkup = value => String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

function row(label, value) {
    return `<tr><td style="padding:4px 16px 4px 0;color:#4d6359;font-size:14px">${label}</td><td style="padding:4px 0;font-size:15px;font-weight:600;overflow-wrap:anywhere">${escapeMarkup(value)}</td></tr>`;
}

function contactEmail({ name, email, service, message, attachmentCount, receipt }) {
    const heading = receipt ? 'Thanks for reaching out.' : 'New portfolio enquiry';
    const introduction = receipt
        ? `Hi ${name.trim()}, I received your message. You can reply to this email if you’d like to add anything.`
        : 'A visitor sent a message through your portfolio. Reply to this email to reach them.';
    const details = [
        ...(!receipt ? [['From', name], ['Email', email]] : []),
        ['Topic', service],
        ...(attachmentCount ? [['Attachments', String(attachmentCount)]] : []),
    ];
    const label = receipt ? 'Your message' : 'Message';
    const text = [
        heading, introduction, details.map(([key, value]) => `${key}: ${value}`).join('\n'),
        `${label}\n${message}`, 'Yusuf Gundarwala · Portfolio',
    ].join('\n\n');

    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f2f1eb;color:#21372e;font:16px/1.6 Arial,sans-serif">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f2f1eb"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #d6ded4;border-radius:14px;border-collapse:separate;text-align:left">
<tr><td style="padding:18px 22px;background:#254a3e;color:#fff;border-radius:13px 13px 0 0;font-size:15px;font-weight:700">Yusuf Gundarwala <span style="font-weight:400;color:#dfebe3"> · Portfolio</span></td></tr>
<tr><td style="padding:24px 22px">
<h1 style="margin:0 0 9px;font-size:27px;line-height:1.18;letter-spacing:-.4px">${heading}</h1>
<p style="margin:0 0 18px;color:#43584e;overflow-wrap:anywhere">${escapeMarkup(introduction)}</p>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="table-layout:fixed"><colgroup><col width="95"><col></colgroup>${details.map(([key, value]) => row(key, value)).join('')}</table>
<div style="margin-top:18px;padding:14px 16px;border-left:3px solid #658575;border-radius:0 8px 8px 0;background:#edf2ed">
<strong style="display:block;margin-bottom:7px;font-size:14px">${label}</strong>
<div style="overflow-wrap:anywhere;word-wrap:break-word">${escapeMarkup(message).replace(/\r\n?|\n/g, '<br>')}</div></div>
</td></tr></table></td></tr></table></body></html>`;
    return { text, html };
}

module.exports = { contactEmail };
