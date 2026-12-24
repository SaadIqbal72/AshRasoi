/** Money and times, the same on the server and in the browser. */
export const rs = (n) => `Rs ${Math.round(Number(n) || 0).toLocaleString('en-PK')}`;
export const at = (t) => (t ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Karachi' }) : '');
